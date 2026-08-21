import { resolveLocationDisplayName, type LocationDefinition } from "../game/locations";
import type { GameState } from "../game/state";
import { getWorldClockFromState } from "../game/time";
import LocationBanner from "./LocationBanner";
import { useI18n } from "../i18n";

interface GameHudProps {
  location: LocationDefinition;
  gameState: GameState;
  day: number;
  time: string;
  mp: number;
}

export default function GameHud({ location, gameState, day, time, mp }: GameHudProps) {
  const { t } = useI18n();
  const weekdayId = getWorldClockFromState(gameState).weekdayId;
  const weekday = t(`weekday.${weekdayId}.short`, {
    mon: "月",
    tue: "火",
    wed: "水",
    thu: "木",
    fri: "金",
    sat: "土",
    sun: "日",
  }[weekdayId]);
  return (
    <div className="sticky-stack">
      <LocationBanner location={location} titleFallback={resolveLocationDisplayName(location.id, gameState)} />

      <div className="status-bar">
        <div>
          <span className="status-label">{t("status.day", "DAY")}</span>
          <strong>{t("status.dayValue", "{day}日目({weekday})", { day, weekday })}</strong>
        </div>
        <div>
          <span className="status-label">{t("status.time", "TIME")}</span>
          <strong>{time}</strong>
        </div>
        <div>
          <span className="status-label">{t("status.mp", "MP")}</span>
          <strong>{mp}</strong>
        </div>
      </div>
    </div>
  );
}
