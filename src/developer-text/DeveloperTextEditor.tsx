import { useEffect, useMemo, useRef, useState } from "react";
import { characterCatalog, characterIds } from "../game/characterCatalog";
import { inspectCharacterEncounterCandidates } from "../game/encounters";
import {
  formatProtagonistPersonalityType,
  resolveProtagonistPersonalityType,
} from "../game/protagonistPersonality";
import { getActiveEventRuntime, type GameSession } from "../game/runtime";
import type { GameState } from "../game/state";
import { isCharacterSleeping } from "../game/sleeping";
import {
  applyDeveloperStateEdit,
  createDeveloperMonitorSnapshot,
  diffDeveloperMonitorSnapshots,
  formatDeveloperValue,
  formatDeveloperChangeSummary,
  formatDeveloperStateFieldLabel,
  getDeveloperStateFields,
  prependDeveloperChanges,
  type DeveloperChangeEntry,
  type DeveloperHistoryMode,
  type DeveloperChangeSource,
  type DeveloperStateField,
} from "./monitor";
import { isDeveloperPortraitEditorAvailable, useDeveloperTextRegistry } from "./registry";
import type { EditableTextEntry, EditableTextSaveChange } from "./types";
import { locations } from "../game/locations";
import BystanderCatalogEditor from "./BystanderCatalogEditor";
import { bystanderFlowContext } from "../game/bystanders";
import DestinationLayoutEditor from "./DestinationLayoutEditor";
import PortraitExpressionEditor from "./PortraitExpressionEditor";

interface DeveloperTextEditorProps {
  open: boolean;
  monitorEpoch: number;
  gameState: GameState;
  session: GameSession;
  onGameStateChange: (gameState: GameState) => void;
  onClose: () => void;
}

const developerCharacterIds = [...characterIds].sort(
  (left, right) => Number(left) - Number(right),
);

function encodeEditorText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\f/g, "\\f").replace(/\n/g, "\\n");
}

function decodeEditorText(value: string) {
  let decoded = "";
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] !== "\\" || index === value.length - 1) {
      decoded += value[index];
      continue;
    }
    const escaped = value[index + 1];
    if (escaped === "n") decoded += "\n";
    else if (escaped === "f") decoded += "\f";
    else if (escaped === "\\") decoded += "\\";
    else decoded += `\\${escaped}`;
    index += 1;
  }
  return decoded;
}

function isPagedDialogue(entry: EditableTextEntry) {
  return entry.descriptor.kind === "event"
    && entry.descriptor.field === "nodePages"
    && entry.value.includes("\f");
}

async function saveChanges(changes: EditableTextSaveChange[]) {
  const response = await fetch("/__developer-text/save", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ changes }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "保存に失敗しました。");
}

function StateFieldEditor({
  field,
  onApply,
}: {
  field: DeveloperStateField;
  onApply: (path: string, value: string | number | boolean) => string | null;
}) {
  const [draft, setDraft] = useState(String(field.value));
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft(String(field.value));
    setError("");
  }, [field.path, field.value]);

  const apply = () => {
    const value = field.control === "number"
      ? Number(draft)
      : field.control === "boolean"
        ? draft === "true"
        : draft;
    setError(onApply(field.path, value) ?? "");
  };

  return (
    <div className="developer-state-field">
      <code>{formatDeveloperStateFieldLabel(field)}</code>
      <div className="developer-state-field-controls">
        {field.control === "number" ? (
          <input
            type="number"
            step={field.integer ? 1 : "any"}
            min={field.minimum}
            max={field.maximum}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        ) : (
          <select value={draft} onChange={(event) => setDraft(event.target.value)}>
            {(field.control === "boolean" ? ["false", "true"] : field.options ?? []).map(
              (option) => <option value={option} key={option}>{option}</option>,
            )}
          </select>
        )}
        <button type="button" disabled={draft === String(field.value)} onClick={apply}>
          適用
        </button>
      </div>
      {error && <span className="developer-state-error" role="alert">{error}</span>}
    </div>
  );
}

function RawStateNode({ label, value }: { label: string; value: unknown }) {
  if (value === null || typeof value !== "object") {
    return (
      <div className="developer-raw-leaf">
        <code>{label}</code>
        <span>{formatDeveloperValue(value as string | number | boolean | null)}</span>
      </div>
    );
  }
  const entries = Array.isArray(value)
    ? value.map((entry, index) => [String(index), entry] as const)
    : Object.entries(value as Record<string, unknown>);
  return (
    <details className="developer-raw-node">
      <summary><code>{label}</code> <span>{Array.isArray(value) ? `[${entries.length}]` : `{${entries.length}}`}</span></summary>
      <div>
        {entries.map(([key, entry]) => <RawStateNode label={key} value={entry} key={key} />)}
      </div>
    </details>
  );
}

export default function DeveloperTextEditor({
  open,
  monitorEpoch,
  gameState,
  session,
  onGameStateChange,
  onClose,
}: DeveloperTextEditorProps) {
  const registry = useDeveloperTextRegistry();
  const showPortraitControls = isDeveloperPortraitEditorAvailable();
  const entries = registry?.entries ?? [];
  const entryById = useMemo(() => new Map(entries.map((entry) => [entry.id, entry])), [entries]);
  const interactionCharacterId = "interaction" in session
    ? session.interaction.primaryCharacterId
    : null;
  const [tab, setTab] = useState<"monitor" | "text" | "destination" | "bystander">("monitor");
  const [historyMode, setHistoryMode] = useState<DeveloperHistoryMode>("summary");
  const [selectedCharacterId, setSelectedCharacterId] = useState(interactionCharacterId ?? "03");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const [changes, setChanges] = useState<DeveloperChangeEntry[]>([]);
  const previousSnapshotRef = useRef<ReturnType<typeof createDeveloperMonitorSnapshot> | null>(null);
  const changeSourceRef = useRef<DeveloperChangeSource>("gameplay");
  const changeIdRef = useRef(0);

  useEffect(() => {
    if (interactionCharacterId) setSelectedCharacterId(interactionCharacterId);
  }, [interactionCharacterId]);

  useEffect(() => {
    setDrafts((current) => Object.fromEntries(
      Object.entries(current).filter(([id]) => entryById.has(id)),
    ));
  }, [entryById]);

  const dirtyEntries = entries.filter((entry) =>
    drafts[entry.id] !== undefined && decodeEditorText(drafts[entry.id]) !== entry.value,
  );
  const sourceLocationId = "interaction" in session
    ? session.interaction.sourceLocationId
    : gameState.world.locationId;
  const encounterDiagnostics = useMemo(
    () => inspectCharacterEncounterCandidates(selectedCharacterId, gameState, sourceLocationId),
    [gameState, selectedCharacterId, sourceLocationId],
  );
  const monitorCharacterId = interactionCharacterId ?? "03";
  const monitorEncounterDiagnostics = useMemo(
    () => inspectCharacterEncounterCandidates(monitorCharacterId, gameState, sourceLocationId),
    [gameState, monitorCharacterId, sourceLocationId],
  );
  const monitorSnapshot = useMemo(
    () => createDeveloperMonitorSnapshot(gameState, session, monitorEncounterDiagnostics),
    [gameState, monitorEncounterDiagnostics, session],
  );
  const editableFields = useMemo(
    () => getDeveloperStateFields(gameState, selectedCharacterId),
    [gameState, selectedCharacterId],
  );
  const protagonistPersonalityType = resolveProtagonistPersonalityType(gameState);
  const activeEvent = getActiveEventRuntime(session);
  const currentLocation = locations[gameState.world.locationId];
  const characterNames = useMemo(
    () => Object.fromEntries(characterIds.map((characterId) => [characterId, characterCatalog[characterId].name])),
    [],
  );
  const summaryChanges = changes.flatMap((change) => {
    const text = formatDeveloperChangeSummary(change, characterNames);
    return text ? [{ change, text }] : [];
  });

  useEffect(() => {
    previousSnapshotRef.current = null;
    changeSourceRef.current = "gameplay";
    changeIdRef.current = 0;
    setChanges([]);
  }, [monitorEpoch]);

  useEffect(() => {
    const previous = previousSnapshotRef.current;
    previousSnapshotRef.current = monitorSnapshot;
    if (!previous) {
      changeSourceRef.current = "gameplay";
      return;
    }
    const incoming = diffDeveloperMonitorSnapshots(
      previous,
      monitorSnapshot,
      changeSourceRef.current,
      gameState.world.totalTurns,
      () => {
        changeIdRef.current += 1;
        return changeIdRef.current;
      },
    );
    changeSourceRef.current = "gameplay";
    if (incoming.length > 0) {
      setChanges((current) => prependDeveloperChanges(current, incoming));
    }
  }, [gameState.world.totalTurns, monitorSnapshot]);

  const applyStateEdit = (path: string, value: string | number | boolean) => {
    const result = applyDeveloperStateEdit(gameState, path, value);
    if (!result.gameState) return result.errors[0] ?? "適用できませんでした。";
    changeSourceRef.current = "developer";
    onGameStateChange(result.gameState);
    return null;
  };

  const save = async () => {
    if (dirtyEntries.length === 0) return;
    setStatus("saving");
    setError("");
    try {
      await saveChanges(dirtyEntries.map((entry) => ({
        descriptor: entry.descriptor,
        expectedValue: entry.value,
        value: decodeEditorText(drafts[entry.id]),
      })));
      registry?.applySavedValues(Object.fromEntries(
        dirtyEntries.map((entry) => [entry.id, decodeEditorText(drafts[entry.id])]),
      ));
      setStatus("saved");
      setDrafts({});
    } catch (saveError) {
      setStatus("error");
      setError(saveError instanceof Error ? saveError.message : "保存に失敗しました。");
    }
  };

  if (!open) return null;

  return (
    <aside className="developer-text-editor" aria-label="開発用編集・監視">
      <header className="developer-text-editor-header">
        <div>
          <h2>開発用編集・監視</h2>
          <p>ゲーム状態の変更監視と、表示中／現在地のテキスト編集を行います。</p>
        </div>
        <button type="button" onClick={onClose} aria-label="閉じる">×</button>
      </header>

      <section className="developer-change-panel" aria-label="最新の変更">
        <div className="developer-change-panel-title">
          <h3>変更履歴（{historyMode === "summary" ? "簡略" : "詳細"}）</h3>
          <div className="developer-change-panel-actions">
            <button type="button" className={historyMode === "summary" ? "selected" : ""} onClick={() => setHistoryMode("summary")}>簡略</button>
            <button type="button" className={historyMode === "detail" ? "selected" : ""} onClick={() => setHistoryMode("detail")}>詳細</button>
            <button type="button" disabled={changes.length === 0} onClick={() => setChanges([])}>クリア</button>
          </div>
        </div>
        {(historyMode === "summary" ? summaryChanges.length === 0 : changes.length === 0) ? (
          <p className="developer-text-empty">まだ変更はありません。</p>
        ) : historyMode === "summary" ? (
          <ol className="developer-change-summary-list">
            {summaryChanges.map(({ change, text }) => <li key={change.id}>{text}</li>)}
          </ol>
        ) : (
          <ol>
            {changes.map((change) => (
              <li key={change.id}>
                <div>
                  <code>{change.path}</code>
                  <span className={`developer-change-source is-${change.source}`}>{change.source}</span>
                </div>
                <span>{formatDeveloperValue(change.previousValue)} → {formatDeveloperValue(change.nextValue)}</span>
                <small>turn {change.turn}</small>
              </li>
            ))}
          </ol>
        )}
      </section>

      <nav className="developer-editor-tabs" aria-label="開発パネル切替">
        <button type="button" className={tab === "monitor" ? "selected" : ""} onClick={() => setTab("monitor")}>監視</button>
        <button type="button" className={tab === "text" ? "selected" : ""} onClick={() => setTab("text")}>テキスト</button>
        <button type="button" className={tab === "destination" ? "selected" : ""} onClick={() => setTab("destination")}>移動ラベル</button>
        <button type="button" className={tab === "bystander" ? "selected" : ""} onClick={() => setTab("bystander")}>路人会話</button>
      </nav>

      {tab === "monitor" ? (
        <div className="developer-monitor-list">
          <section className="developer-monitor-section">
            <h3>対象キャラクター</h3>
            <select value={selectedCharacterId} onChange={(event) => setSelectedCharacterId(event.target.value)}>
              {developerCharacterIds.map((characterId) => (
                <option value={characterId} key={characterId}>
                  {characterId} {characterCatalog[characterId].name}
                </option>
              ))}
            </select>
          </section>

          {historyMode === "detail" && (
            <>
              <section className="developer-monitor-section">
                <h3>runtime</h3>
                <dl className="developer-runtime-values">
                  <dt>runtime.mode</dt><dd>{session.mode}</dd>
                  <dt>runtime.primaryCharacterId</dt><dd>{interactionCharacterId ?? "null"}</dd>
                  <dt>runtime.sourceLocationId</dt><dd>{sourceLocationId}</dd>
                  <dt>runtime.wokenDuringContact（起こした後）</dt><dd>{("interaction" in session && session.interaction.wokenDuringContact) ? "ON" : "OFF"}</dd>
                  <dt>runtime.activeEvent.eventId</dt><dd>{activeEvent?.eventId ?? "null"}</dd>
                  <dt>runtime.activeEvent.nodeId</dt><dd>{activeEvent?.nodeId ?? "null"}</dd>
                  <dt>runtime.activeEvent.pageIndex</dt><dd>{activeEvent?.lineIndex ?? "null"}</dd>
                </dl>
              </section>

              <section className="developer-monitor-section">
                <h3>encounter candidates</h3>
                {encounterDiagnostics.length === 0 ? (
                  <p className="developer-text-empty">このキャラクターの診断は未実装です。</p>
                ) : (
                  <ol className="developer-encounter-list">
                    {encounterDiagnostics.map((candidate) => (
                      <li
                        key={candidate.id}
                        className={`${candidate.eligible ? "is-eligible" : "is-ineligible"}${candidate.selected ? " is-selected" : ""}`}
                      >
                        <div><code>{candidate.id}</code><strong>{candidate.priority}</strong></div>
                        <span>{candidate.kind}{candidate.selected ? " / SELECTED" : ""}</span>
                        <small>{candidate.reason}</small>
                        <small>{candidate.source}</small>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </>
          )}

          <section className="developer-monitor-section">
            <h3>安全編集</h3>
            <p className="developer-derived-state">
              主角性格：{formatProtagonistPersonalityType(protagonistPersonalityType)}（動値／冷値から算出）
            </p>
            <details open>
              <summary>主角</summary>
              <div className="developer-state-fields">
                {editableFields.filter((field) => field.group === "protagonist").map((field) => (
                  <StateFieldEditor field={field} onApply={applyStateEdit} key={field.path} />
                ))}
              </div>
            </details>
            <details>
              <summary>{characterCatalog[selectedCharacterId].name}（characters.{selectedCharacterId}）</summary>
              <p className="developer-derived-state">実際の睡眠判定：{isCharacterSleeping(gameState, selectedCharacterId) ? "ON" : "OFF"}（日程・睡眠指定・シモベ喚醒から算出）</p>
              <div className="developer-state-fields">
                {editableFields.filter((field) => field.group === "character").map((field) => (
                  <StateFieldEditor field={field} onApply={applyStateEdit} key={field.path} />
                ))}
              </div>
            </details>
          </section>

          {historyMode === "detail" && (
            <section className="developer-monitor-section">
              <h3>GameState</h3>
              <RawStateNode label="gameState" value={gameState} />
            </section>
          )}
        </div>
      ) : tab === "text" ? (
        <div className="developer-text-editor-list">
          {entries.length === 0 ? (
            <p className="developer-text-empty">この画面に編集できるテキストはありません。</p>
          ) : entries.flatMap((entry: EditableTextEntry) => {
            const sourceValue = drafts[entry.id] !== undefined
              ? decodeEditorText(drafts[entry.id])
              : entry.value;
            const pages = isPagedDialogue(entry) ? sourceValue.split("\f") : [sourceValue];
            return pages.map((page, pageIndex) => (
              <div className="developer-text-entry" key={`${entry.id}:page:${pageIndex}`}>
                <label>
                  <span>{isPagedDialogue(entry) ? `${entry.label}（第 ${pageIndex + 1} 頁）` : entry.label}</span>
                  <textarea
                    rows={page.includes("\n") ? 6 : 2}
                    value={encodeEditorText(page)}
                    onChange={(event) => {
                      setStatus("idle");
                      setDrafts((current) => {
                        const nextPages = pages.slice();
                        nextPages[pageIndex] = decodeEditorText(event.target.value);
                        return { ...current, [entry.id]: encodeEditorText(nextPages.join("\f")) };
                      });
                    }}
                  />
                </label>
                {showPortraitControls && entry.portrait && registry ? (
                  <PortraitExpressionEditor portrait={entry.portrait} onSaved={registry.applySavedValues} />
                ) : showPortraitControls && (entry.kind === "conversationText" || entry.kind === "eventText") ? (
                  <small>{entry.descriptor.kind === "conversation" && entry.descriptor.source === "common"
                    ? "共通・システム文の表情は保存できません。"
                    : "この台詞の角色別表情の保存先がありません。"}</small>
                ) : null}
              </div>
            ));
          })}
        </div>
      ) : tab === "destination" && currentLocation ? (
        <DestinationLayoutEditor location={currentLocation} />
      ) : tab === "destination" ? (
        <p className="developer-text-empty">現在の場所を確認できません。</p>
      ) : currentLocation ? (
        <BystanderCatalogEditor location={currentLocation} gameState={gameState} flow={bystanderFlowContext(gameState, session)} />
      ) : (
        <p className="developer-text-empty">現在の場所を確認できません。</p>
      )}

      {tab === "text" && (
        <footer className="developer-text-editor-footer">
          <span role="status">
            {status === "saving" && "保存中…"}
            {status === "saved" && "保存しました。現在の画面にも反映しました。"}
            {status === "error" && error}
            {status === "idle" && dirtyEntries.length > 0 && `${dirtyEntries.length} 件の未保存変更`}
          </span>
          <button type="button" disabled={status === "saving" || dirtyEntries.length === 0} onClick={save}>
            保存
          </button>
        </footer>
      )}
    </aside>
  );
}
