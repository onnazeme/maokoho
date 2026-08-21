import { useI18n } from "../i18n";

export type LoadingPhase = "entering" | "holding" | "leaving";

interface LoadingScreenProps {
  phase: LoadingPhase;
  onPhaseAnimationEnd: () => void;
}

export default function LoadingScreen({
  phase,
  onPhaseAnimationEnd,
}: LoadingScreenProps) {
  const { t } = useI18n();

  return (
    <div
      className={`loading-screen loading-${phase}`}
      role="status"
      aria-label={t("loading.label", "ロード中")}
      onAnimationEnd={onPhaseAnimationEnd}
    >
      <div className="loading-logo-placeholder" aria-hidden="true">
        {t("game.title", "女攻め魔王試験")}
      </div>
    </div>
  );
}
