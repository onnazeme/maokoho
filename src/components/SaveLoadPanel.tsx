import { useRef, useState, type ChangeEvent } from "react";
import {
  exportSaveArchive,
  importSaveArchive,
  canSave,
  createEmptySaveArchive,
  readSaveArchive,
  saveGameToSlot,
  type SaveArchive,
  type SaveEligibilityContext,
  type SaveSummary,
} from "../game/saveStore";
import type { GameState } from "../game/state";
import { useI18n } from "../i18n";

export type SavePanelMode = "save" | "load";

interface SaveLoadPanelProps {
  mode: SavePanelMode;
  gameState: GameState;
  summary: SaveSummary;
  saveContext: SaveEligibilityContext;
  onClose: () => void;
  onLoad: (gameState: GameState) => void;
}

function formatSavedAt(savedAt: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(savedAt));
}

export default function SaveLoadPanel({
  mode,
  gameState,
  summary,
  saveContext,
  onClose,
  onLoad,
}: SaveLoadPanelProps) {
  const { locale, t } = useI18n();
  const [initialRead] = useState(() => {
    try {
      return { archive: readSaveArchive(), message: "" };
    } catch (error) {
      console.error("[save] failed to read save archive", error);
      return {
        archive: createEmptySaveArchive(),
        message: t("save.error.read", "セーブデータを読み込めません。"),
      };
    }
  });
  const [archive, setArchive] = useState<SaveArchive>(initialRead.archive);
  const [message, setMessage] = useState(initialRead.message);
  const importInputRef = useRef<HTMLInputElement>(null);
  const saveEligibility = canSave(saveContext);

  const chooseSlot = (slotIndex: number) => {
    const slot = archive.slots[slotIndex];

    if (mode === "save") {
      if (!saveEligibility.allowed) {
        setMessage(t(saveEligibility.reasonKey ?? "save.reason.explorationOnly", "現在はセーブできません。"));
        return;
      }
      if (slot && !window.confirm(t("save.confirm.overwrite", "スロット{slot}に上書きしますか？", { slot: slotIndex + 1 }))) {
        return;
      }
      try {
        setArchive(saveGameToSlot(slotIndex, gameState, summary, saveContext));
        setMessage(t("save.notice.saved", "スロット{slot}にセーブしました。", { slot: slotIndex + 1 }));
      } catch {
        setMessage(
          t("save.error.save", "セーブに失敗しました。"),
        );
      }
      return;
    }

    if (!slot) return;
    if (!window.confirm(t("save.confirm.load", "スロット{slot}をロードしますか？", { slot: slotIndex + 1 }))) {
      return;
    }
    onLoad(structuredClone(slot.gameState));
  };

  const exportAllSlots = () => {
    const blob = new Blob([exportSaveArchive()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `onnanushiseme-saves-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage(t("save.notice.exported", "10個のセーブスロットを書き出しました。"));
  };

  const importAllSlots = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!window.confirm(t("save.confirm.import", "現在の10個のセーブスロットを置き換えますか？"))) {
      return;
    }

    try {
      const imported = importSaveArchive(await file.text());
      setArchive(imported);
      setMessage(t("save.notice.imported", "セーブデータを読み込みました。"));
    } catch (error) {
      console.error("[save] failed to save game", error);
      setMessage(
        t("save.error.import", "読み込みに失敗しました。"),
      );
    }
  };

  return (
    <div className="save-panel-backdrop" role="presentation">
      <section
        className="save-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-panel-title"
      >
        <div className="save-panel-header">
          <h2 id="save-panel-title">{mode === "save" ? t("save.title.save", "セーブ") : t("save.title.load", "ロード")}</h2>
          <button onClick={onClose} aria-label={t("common.close", "閉じる")}>
            ×
          </button>
        </div>

        <div className="save-slot-list">
          {archive.slots.map((slot, index) => (
            <button
              className="save-slot"
              key={index}
              disabled={
                (mode === "load" && !slot) ||
                (mode === "save" && !saveEligibility.allowed)
              }
              onClick={() => chooseSlot(index)}
            >
              <strong>{t("save.slot", "スロット {slot}", { slot: index + 1 })}</strong>
              {slot ? (
                <span>
                  {t("status.day", "DAY")} {slot.summary.day}　{slot.summary.time}
                  <small>{t(`location.${slot.summary.locationId}.name`, slot.summary.locationName)}</small>
                  <small>{formatSavedAt(slot.savedAt, locale)}</small>
                </span>
              ) : (
                <span className="empty-slot">{t("save.empty", "空き")}</span>
              )}
            </button>
          ))}
        </div>

        {mode === "save" && !saveEligibility.allowed && (
          <p className="save-panel-message" role="status">
            {t(saveEligibility.reasonKey ?? "save.reason.explorationOnly", "現在はセーブできません。")}
          </p>
        )}

        <div className="save-transfer-actions">
          {mode === "save" ? (
            <button onClick={exportAllSlots}>{t("save.export", "セーブデータを書き出す")}</button>
          ) : (
            <>
              <button onClick={() => importInputRef.current?.click()}>
                {t("save.import", "セーブデータを読み込む")}
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                onChange={importAllSlots}
                hidden
              />
            </>
          )}
        </div>

        {message && (
          <p className="save-panel-message" role="status">
            {message}
          </p>
        )}
      </section>
    </div>
  );
}
