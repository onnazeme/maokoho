import { useState } from "react";
import { useI18n, type Locale } from "../i18n";
import type { Atmosphere } from "../game/locations";

interface OptionPanelProps {
  onClose: () => void;
  showReturnToTitle: boolean;
  onReturnToTitle: () => void;
  showDeveloperTextEditor: boolean;
  onOpenDeveloperTextEditor: () => void;
  showDebugControls: boolean;
  debugAtmosphere: Atmosphere | null;
  onDebugAtmosphereChange: (atmosphere: Atmosphere) => void;
}

const locales: Locale[] = ["ja", "zh-TW"];
const atmospheres: Atmosphere[] = [
  "normal",
  "happy",
  "romantic",
  "desire",
  "sad",
  "awkward",
  "fear",
];
const atmosphereLabels: Record<Atmosphere, string> = {
  normal: "普通",
  happy: "楽しい",
  romantic: "恋愛",
  desire: "えっち",
  sad: "悲しい",
  awkward: "気まずい",
  fear: "恐怖",
};

export default function OptionPanel({
  onClose,
  showReturnToTitle,
  onReturnToTitle,
  showDeveloperTextEditor,
  onOpenDeveloperTextEditor,
  showDebugControls,
  debugAtmosphere,
  onDebugAtmosphereChange,
}: OptionPanelProps) {
  const { locale, setLocale, t } = useI18n();
  const [view, setView] = useState<"main" | "debug" | "atmosphere">("main");

  const title = view === "debug"
    ? t("option.debug.title", "デバッグ")
    : view === "atmosphere"
      ? t("option.debug.atmosphere.title", "雰囲気設定")
      : t("option.title", "オプション");

  return (
    <div className="option-panel-backdrop" role="presentation">
      <section
        className="option-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="option-panel-title"
      >
        <div className="option-panel-header">
          <h2 id="option-panel-title">{title}</h2>
          <div className="option-panel-header-actions">
            {view !== "main" && (
              <button
                type="button"
                onClick={() => setView("main")}
                aria-label={t("common.back", "戻る")}
              >
                ←
              </button>
            )}
            <button onClick={onClose} aria-label={t("common.close", "閉じる")}>
            ×
            </button>
          </div>
        </div>
        {view === "main" && (
          <>
            <fieldset className="language-options">
              <legend>{t("option.language", "言語")}</legend>
              {locales.map((candidate) => (
                <button
                  type="button"
                  key={candidate}
                  className={locale === candidate ? "selected" : ""}
                  aria-pressed={locale === candidate}
                  onClick={() => setLocale(candidate)}
                >
                  {t(`language.${candidate}`, candidate === "ja" ? "日本語" : "繁體中文")}
                </button>
              ))}
            </fieldset>
            {showDebugControls && (
              <button
                className="return-title-action"
                type="button"
                onClick={() => setView("debug")}
              >
                {t("option.debug.open", "DEBUG")}
              </button>
            )}
            {showDeveloperTextEditor && (
              <button
                className="return-title-action"
                type="button"
                onClick={onOpenDeveloperTextEditor}
              >
                {t("developerText.open", "開発用編集・監視")}
              </button>
            )}
            {showReturnToTitle && (
              <button
                className="return-title-action"
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      t(
                        "option.returnToTitle.confirm",
                        "セーブしていない進行は失われます。タイトルに戻りますか？",
                      ),
                    )
                  ) {
                    onReturnToTitle();
                  }
                }}
              >
                {t("option.returnToTitle", "タイトルに戻る")}
              </button>
            )}
          </>
        )}
        {view === "debug" && (
          <div className="debug-options">
            <button
              className="return-title-action"
              type="button"
              onClick={() => setView("atmosphere")}
            >
              {t("option.debug.atmosphere.open", "雰囲気設定")}
            </button>
          </div>
        )}
        {view === "atmosphere" && (
          <fieldset className="language-options atmosphere-options">
            <legend>{t("option.debug.atmosphere.legend", "雰囲気")}</legend>
            {atmospheres.map((candidate) => (
              <button
                type="button"
                key={candidate}
                className={debugAtmosphere === candidate ? "selected" : ""}
                aria-pressed={debugAtmosphere === candidate}
                onClick={() => onDebugAtmosphereChange(candidate)}
              >
                {t(`atmosphere.${candidate}`, atmosphereLabels[candidate])}
              </button>
            ))}
          </fieldset>
        )}
      </section>
    </div>
  );
}
