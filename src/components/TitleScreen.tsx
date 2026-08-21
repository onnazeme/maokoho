import { useI18n } from "../i18n";
import { assetUrl } from "../game/assets";

interface TitleScreenProps {
  onNewGame: () => void;
  onContinue: () => void;
  onOption: () => void;
}

export default function TitleScreen({
  onNewGame,
  onContinue,
  onOption,
}: TitleScreenProps) {
  const { t } = useI18n();
  return (
    <section className="title-screen" aria-labelledby="game-title">
      <img
        className="title-art"
        src={assetUrl("assets/opening/title.png")}
        alt=""
        aria-hidden="true"
      />
      <h1 id="game-title" className="visually-hidden">
        {t("game.title", "女攻め魔王試験")}
      </h1>
      <nav className="title-menu" aria-label={t("menu.title", "タイトルメニュー")}>
        <button onClick={onNewGame}>{t("menu.newGame", "はじめから")}</button>
        <button onClick={onContinue}>{t("menu.continue", "つづきから")}</button>
        <button onClick={onOption}>{t("menu.option", "オプション")}</button>
      </nav>
    </section>
  );
}
