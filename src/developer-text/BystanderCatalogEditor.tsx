import { useEffect, useMemo, useState } from "react";
import {
  getBystanderConversationsForLocation,
  meetsBystanderCondition,
  type BystanderFlowContext,
} from "../game/bystanders";
import type {
  BystanderCondition,
  BystanderConversation,
  BystanderEffect,
  BystanderTurn,
  LocationDefinition,
} from "../game/locations";
import type { GameState } from "../game/state";
import { getWorldClock } from "../game/time";
import { WorldPresence } from "../game/worldPresence";

interface Props {
  location: LocationDefinition;
  gameState: GameState;
  flow?: BystanderFlowContext;
}

interface DraftConversation {
  id: string;
  when: BystanderCondition;
  turns: BystanderTurn[];
  effects?: BystanderEffect[];
}

function cloneItems(items: readonly BystanderConversation[]): DraftConversation[] {
  return structuredClone(items) as DraftConversation[];
}

function conditionText(condition: BystanderCondition) {
  return JSON.stringify(condition, null, 2);
}

function isConditionShape(condition: unknown): condition is BystanderCondition {
  if (!condition || typeof condition !== "object" || !("kind" in condition)) return false;
  const value = condition as Record<string, unknown>;
  if (value.kind === "always" || value.kind === "never") return true;
  if (value.kind === "companion") return Array.isArray(value.characterIds) && value.characterIds.length > 0;
  if (value.kind === "bystanderLatch") return typeof value.sourceId === "string" && typeof value.active === "boolean";
  if (value.kind === "all" || value.kind === "any") {
    return Array.isArray(value.conditions) && value.conditions.every(isConditionShape);
  }
  if (value.kind === "not") return isConditionShape(value.condition);
  if (value.kind === "timeBand") return ["in", "notIn"].includes(String(value.operator)) && Array.isArray(value.timeBands);
  return [
    "weekday",
    "dailyRandomModulo",
    "locationVisitRandomModulo",
    "worldEventProgress",
    "characterEventProgress",
    "characterRelationship",
    "characterActivity",
    "characterExistence",
    "characterLocation",
    "characterLocationSlot",
    "stateValue",
  ].includes(String(value.kind));
}

function newInternalId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

async function saveLocationItems(
  locationId: string,
  expectedItems: readonly BystanderConversation[],
  items: readonly BystanderConversation[],
) {
  const response = await fetch("/__developer-bystanders/save", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ locationId, expectedItems, items }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || "保存に失敗しました。");
}

export default function BystanderCatalogEditor({ location, gameState, flow = {} }: Props) {
  const sourceItems = useMemo(
    () => getBystanderConversationsForLocation(location.id),
    [location.id],
  );
  const [expectedItems, setExpectedItems] = useState(() => cloneItems(sourceItems));
  const [items, setItems] = useState(() => cloneItems(sourceItems));
  const [conditionTexts, setConditionTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(sourceItems.map((item) => [item.id, conditionText(item.when)])),
  );
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const clock = getWorldClock(gameState.world.totalTurns);
  const clockLabel = `${String(clock.hour).padStart(2, "0")}:${String(clock.minute).padStart(2, "0")}`;
  const presence = useMemo(() => WorldPresence.refreshAll(gameState), [gameState]);

  useEffect(() => {
    const next = cloneItems(sourceItems);
    setExpectedItems(next);
    setItems(cloneItems(sourceItems));
    setConditionTexts(Object.fromEntries(sourceItems.map((item) => [item.id, conditionText(item.when)])));
    setStatus("idle");
    setError("");
  }, [location.id, sourceItems]);

  const parseCondition = (item: DraftConversation) => {
    try {
      const parsed: unknown = JSON.parse(conditionTexts[item.id] ?? conditionText(item.when));
      return isConditionShape(parsed) ? parsed : null;
    } catch {
      return null;
    }
  };
  const materializedItems = () => items.map((item) => {
    const when = parseCondition(item);
    if (!when) throw new Error("条件 JSON を確認してください。");
    return { ...item, when };
  });
  const dirty = JSON.stringify(items.map((item) => ({
    ...item,
    when: parseCondition(item) ?? conditionTexts[item.id],
  }))) !== JSON.stringify(expectedItems);

  const updateItem = (index: number, updater: (item: DraftConversation) => DraftConversation) => {
    setStatus("idle");
    setItems((current) => current.map((item, itemIndex) => itemIndex === index ? updater(item) : item));
  };
  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setStatus("idle");
    setItems((current) => {
      const next = current.slice();
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };
  const mergeNext = (index: number) => {
    const current = items[index];
    const next = items[index + 1];
    if (!current || !next) return;
    const currentCondition = parseCondition(current);
    const nextCondition = parseCondition(next);
    if (!currentCondition || !nextCondition) {
      setError("先に両方の条件 JSON を修正してください。");
      setStatus("error");
      return;
    }
    if (JSON.stringify(currentCondition) !== JSON.stringify(nextCondition)) {
      setError("条件が異なる項目は結合できません。");
      setStatus("error");
      return;
    }
    setItems((all) => all.flatMap((item, itemIndex) => {
      if (itemIndex === index) {
        return [{
          ...item,
          turns: [...item.turns, ...next.turns],
          effects: [...(item.effects ?? []), ...(next.effects ?? [])],
        }];
      }
      return itemIndex === index + 1 ? [] : [item];
    }));
    setConditionTexts((all) => {
      const copy = { ...all };
      delete copy[next.id];
      return copy;
    });
    setStatus("idle");
    setError("");
  };
  const splitBeforeTurn = (itemIndex: number, turnIndex: number) => {
    const item = items[itemIndex];
    if (!item || turnIndex <= 0 || turnIndex >= item.turns.length) return;
    if ((item.effects?.length ?? 0) > 0) {
      setStatus("error");
      setError("効果付きの項目は、効果の所属を自動判断できないため分割できません。");
      return;
    }
    const splitId = newInternalId("bystander");
    const when = parseCondition(item) ?? item.when;
    const first = { ...item, turns: item.turns.slice(0, turnIndex) };
    const second = { ...item, id: splitId, turns: item.turns.slice(turnIndex) };
    setItems((all) => all.flatMap((entry, index) => index === itemIndex ? [first, second] : [entry]));
    setConditionTexts((all) => ({ ...all, [splitId]: conditionText(when) }));
    setStatus("idle");
    setError("");
  };
  const addItem = () => {
    const id = newInternalId("bystander");
    const turnId = newInternalId("turn");
    const when: BystanderCondition = { kind: "timeBand", operator: "in", timeBands: [clock.timeBand] };
    setItems((current) => [...current, {
      id,
      when,
      turns: [{
        speaker: "",
        text: "",
        speakerKey: `bystander.${id}.${turnId}.speaker`,
        textKey: `bystander.${id}.${turnId}.text`,
      }],
    }]);
    setConditionTexts((current) => ({ ...current, [id]: conditionText(when) }));
    setStatus("idle");
  };
  const addTurn = (itemIndex: number) => {
    const item = items[itemIndex];
    if (!item) return;
    const turnId = newInternalId("turn");
    updateItem(itemIndex, (current) => ({
      ...current,
      turns: [...current.turns, {
        speaker: "",
        text: "",
        speakerKey: `bystander.${current.id}.${turnId}.speaker`,
        textKey: `bystander.${current.id}.${turnId}.text`,
      }],
    }));
  };
  const moveTurn = (itemIndex: number, turnIndex: number, direction: -1 | 1) => {
    updateItem(itemIndex, (current) => {
      const target = turnIndex + direction;
      if (target < 0 || target >= current.turns.length) return current;
      const turns = current.turns.slice();
      [turns[turnIndex], turns[target]] = [turns[target], turns[turnIndex]];
      return { ...current, turns };
    });
  };
  const removeTurn = (itemIndex: number, turnIndex: number) => {
    const item = items[itemIndex];
    if (!item || item.turns.length <= 1) return;
    if (!window.confirm("この話者回合を削除しますか？")) return;
    updateItem(itemIndex, (current) => ({
      ...current,
      turns: current.turns.filter((_, index) => index !== turnIndex),
    }));
  };
  const removeItem = (index: number) => {
    if (!window.confirm("この対話項目全体を削除しますか？")) return;
    const id = items[index]?.id;
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
    if (id) setConditionTexts((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setStatus("idle");
  };
  const save = async () => {
    setStatus("saving");
    setError("");
    try {
      const next = materializedItems();
      await saveLocationItems(location.id, expectedItems, next);
      setExpectedItems(cloneItems(next));
      setItems(cloneItems(next));
      setStatus("saved");
    } catch (saveError) {
      setStatus("error");
      setError(saveError instanceof Error ? saveError.message : "保存に失敗しました。");
    }
  };

  return (
    <div className="developer-bystander-editor">
      <header className="developer-bystander-location">
        <div>
          <h3>{location.name}</h3>
          <p>全項目 {items.length} 件／現在の時刻 {clockLabel}</p>
        </div>
        <button type="button" onClick={addItem}>項目を追加</button>
      </header>
      <p className="developer-derived-state">
        一つの項目が一回の抽選単位です。条件には時間を含む全条件を JSON で記述します。
      </p>
      <details className="developer-bystander-condition-help">
        <summary>共通条件の書き方</summary>
        <pre>{`all / any: { "kind": "all", "conditions": [...] }
not: { "kind": "not", "condition": {...} }
time: { "kind": "timeBand", "operator": "in", "timeBands": ["18-21"] }
state: { "kind": "stateValue", "path": ["storyProgress", "worldEvents", "flagName"], "operator": "equals", "value": true }`}</pre>
      </details>
      {items.length === 0 ? <p className="developer-text-empty">この場所には路人会話がありません。</p> : (
        <div className="developer-bystander-items">
          {items.map((item, itemIndex) => {
            const parsed = parseCondition(item);
            const eligible = parsed
              ? meetsBystanderCondition(parsed, gameState, clock, presence, undefined, flow)
              : false;
            return (
              <section className={`developer-bystander-item ${eligible ? "is-eligible" : "is-ineligible"}`} key={item.id}>
                <header>
                  <strong>{item.turns.map((turn) => turn.speaker || "未設定").join(" → ")}</strong>
                  <span>{parsed ? (eligible ? "現在の候補" : "現在は対象外") : "条件エラー"}</span>
                </header>
                <div className="developer-bystander-item-actions">
                  <button type="button" disabled={itemIndex === 0} onClick={() => moveItem(itemIndex, -1)}>上へ</button>
                  <button type="button" disabled={itemIndex === items.length - 1} onClick={() => moveItem(itemIndex, 1)}>下へ</button>
                  <button type="button" disabled={itemIndex === items.length - 1} onClick={() => mergeNext(itemIndex)}>次と結合</button>
                  <button type="button" onClick={() => removeItem(itemIndex)}>削除</button>
                </div>
                <label className="developer-text-entry">
                  <span>適用条件</span>
                  <textarea
                    rows={8}
                    spellCheck={false}
                    value={conditionTexts[item.id] ?? conditionText(item.when)}
                    onChange={(event) => {
                      setStatus("idle");
                      setConditionTexts((current) => ({ ...current, [item.id]: event.target.value }));
                    }}
                  />
                </label>
                <div className="developer-bystander-turns">
                  {item.turns.map((turn, turnIndex) => (
                    <div className="developer-bystander-turn" key={turn.textKey}>
                      {turnIndex > 0 && (
                        <button type="button" className="developer-bystander-split" onClick={() => splitBeforeTurn(itemIndex, turnIndex)}>
                          ここから別項目に分割
                        </button>
                      )}
                      <div className="developer-bystander-turn-actions">
                        <button type="button" disabled={turnIndex === 0} onClick={() => moveTurn(itemIndex, turnIndex, -1)}>回合を上へ</button>
                        <button type="button" disabled={turnIndex === item.turns.length - 1} onClick={() => moveTurn(itemIndex, turnIndex, 1)}>回合を下へ</button>
                        <button type="button" disabled={item.turns.length === 1} onClick={() => removeTurn(itemIndex, turnIndex)}>回合を削除</button>
                      </div>
                      <label className="developer-text-entry">
                        <span>話者</span>
                        <input
                          value={turn.speaker}
                          onChange={(event) => updateItem(itemIndex, (current) => ({
                            ...current,
                            turns: current.turns.map((entry, index) => index === turnIndex ? { ...entry, speaker: event.target.value } : entry),
                          }))}
                        />
                      </label>
                      <label className="developer-text-entry">
                        <span>台詞</span>
                        <textarea
                          rows={3}
                          value={turn.text}
                          onChange={(event) => updateItem(itemIndex, (current) => ({
                            ...current,
                            turns: current.turns.map((entry, index) => index === turnIndex ? { ...entry, text: event.target.value } : entry),
                          }))}
                        />
                      </label>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => addTurn(itemIndex)}>話者回合を追加</button>
              </section>
            );
          })}
        </div>
      )}
      <footer className="developer-text-editor-footer">
        <span role={status === "error" ? "alert" : "status"}>
          {status === "saving" && "保存中…"}
          {status === "saved" && "保存しました。ゲーム画面にも再読込されます。"}
          {status === "error" && error}
          {status === "idle" && dirty && "未保存の変更があります。"}
        </span>
        <button type="button" disabled={status === "saving" || !dirty} onClick={save}>保存</button>
      </footer>
    </div>
  );
}
