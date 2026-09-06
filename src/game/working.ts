import { characterScheduleDefinitions } from "../content/characters/scheduleRegistry";
import { resolveCharacterPlacement } from "./schedule";
import type { GameState } from "./state";
import { getWorldClockFromState } from "./time";

/**
 * Active duty is an explicit schedule fact.  It must never be inferred from a
 * work outfit because breaks can retain that outfit.
 */
export function isCharacterOnDuty(gameState: GameState, characterId: string) {
  const placement = resolveCharacterPlacement(
    characterId,
    characterScheduleDefinitions[characterId],
    gameState,
    getWorldClockFromState(gameState),
  );
  return placement?.kind === "location" && placement.onDuty;
}
