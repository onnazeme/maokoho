import { useI18n, type Locale } from "../i18n";

interface OptionPanelProps {
  onClose: () => void;
  showReturnToTitle: boolean;
  onReturnToTitle: () => void;
  showDeveloperTextEditor: boolean;
  onOpenDeveloperTextEditor: () => void;
}

const locales: Locale[] = ["ja", "zh-TW"];

export default function OptionPanel({
  onClose,
  showReturnToTitle,
  onReturnToTitle,
  showDeveloperTextEditor,
  onOpenDeveloperTextEditor,
}: OptionPanelProps) {
  const { locale, setLocale, t } = useI18n();

  return (
    <div className="option-panel-backdrop" role="presentation">
      <section
        className="option-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="option-panel-title"
      >
        <div className="option-panel-header">
          <h2 id="option-panel-title">{t("option.title", "オプション")}</h2>
          <button onClick={onClose} aria-label={t("common.close", "閉じる")}>
            ×
          </button>
        </div>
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
        {showDeveloperTextEditor && (
          <button
            className="return-title-action"
            type="button"
            onClick={onOpenDeveloperTextEditor}
          >
            {t("developerText.open", "開発用テキスト編集")}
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
      </section>
    </div>
  );
}
