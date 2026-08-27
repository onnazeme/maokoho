import { characterScheduleDefinitions } from "../content/characters/scheduleRegistry";
import { resolveCharacterPlacement } from "./schedule";
import type { GameState } from "./state";
import { getWorldClockFromState } from "./time";

/** Work outfits are assigned by legacy map settings; outfit 2 is the current migrated work marker. */
export function isCharacterWorking(gameState: GameState, characterId: string) {
  const placement = resolveCharacterPlacement(
    characterId,
    characterScheduleDefinitions[characterId],
    gameState,
    getWorldClockFromState(gameState),
  );
  return placement?.kind === "location" && placement.outfitId === "2";
}
