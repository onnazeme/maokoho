import { resolveLocationDisplayName, type LocationDefinition } from "../game/locations";
import type { GameState } from "../game/state";
import { getWorldClockFromState } from "../game/time";
import LocationBanner from "./LocationBanner";
import { useI18n } from "../i18n";
import { useMemo } from "react";
import { CommonConversationDialogue } from "../content/commonDialogue";
import { commonDialogueSource, withDeveloperTextSources } from "../game/dialogue";
import { narrationPage } from "../content/characters/page";
import { conversationTextEntries } from "../developer-text/entries";
import { useDeveloperTextOverrides, useEditableTextEntries } from "../developer-text/registry";
import { liveValue } from "../developer-text/live";
import { interactionLocationName, type InteractionPosition } from "../game/interactionPositions";

interface GameHudProps {
  location: LocationDefinition;
  gameState: GameState;
  day: number;
  time: string;
  mp: number;
  position?: InteractionPosition;
}

export default function GameHud({ location, gameState, day, time, mp, position }: GameHudProps) {
  const { t } = useI18n();
  const room = position?.locationId === location.id && position.roomOwnerCharacterId
    && gameState.characters[position.roomOwnerCharacterId]?.relationship.acquainted;
  const isolation = position?.locationId === location.id ? position.isolation : undefined;
  const label = room ? "roomName" : isolation === "secluded" ? "secludedName" : null;
  const entries = useMemo(() => label ? conversationTextEntries([withDeveloperTextSources(
    narrationPage(CommonConversationDialogue.interactionLocation[label]),
    [commonDialogueSource(CommonConversationDialogue.developerTextOwner, CommonConversationDialogue,
      CommonConversationDialogue.interactionLocation[label], "会話中の地名")],
  )], "") : [], [label]);
  useEditableTextEntries("interaction-location-banner", entries);
  const overrides = useDeveloperTextOverrides();
  const roomTemplate = entries[0] ? liveValue(overrides, entries[0].id, entries[0].value) : undefined;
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
      <LocationBanner location={location}
        isolated={!!isolation}
        titleKey={label ? `location.interaction.${label}` : undefined}
        titleFallback={label ? interactionLocationName(gameState, location.id, position, roomTemplate) : resolveLocationDisplayName(location.id, gameState)} />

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
