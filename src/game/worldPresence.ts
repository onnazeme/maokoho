import { characterScheduleDefinitions } from "../content/characters/scheduleRegistry";
import { characterIds } from "./characterCatalog";
import { locations } from "./locations";
import {
  resolveCharacterPlacement,
  type CharacterPlacement,
  type CharacterPresenceContext,
  type CharacterScheduleDefinition,
  type ScheduleLocationSlot,
} from "./schedule";
import type { GameState } from "./state";
import { getWorldClockFromState } from "./time";

function assertSlotLocation(
  characterId: string,
  slot: ScheduleLocationSlot | null | undefined,
) {
  if (slot && !locations[slot.locationId]) {
    throw new Error(`角色 ${characterId} 的日程指向不存在的地點 ${slot.locationId}。`);
  }
}

function assertScheduleDefinitions(
  definitions: Readonly<Record<string, CharacterScheduleDefinition>>,
) {
  for (const [characterId, definition] of Object.entries(definitions)) {
    if (definition.characterId !== characterId || !characterIds.includes(characterId)) {
      throw new Error(`角色日程 registry 的 ID ${characterId} 不合法。`);
    }
    Object.values(definition.base).forEach((slot) => assertSlotLocation(characterId, slot));
    definition.overrides?.forEach((override) =>
      Object.values(override.slots).forEach((slot) => assertSlotLocation(characterId, slot)),
    );
  }
}

assertScheduleDefinitions(characterScheduleDefinitions);

export class WorldPresence {
  private constructor(
    private readonly placements: ReadonlyMap<string, CharacterPlacement>,
    private readonly occupants: ReadonlyMap<string, readonly string[]>,
  ) {}

  static refreshAll(gameState: GameState, context: CharacterPresenceContext = {}) {
    const clock = getWorldClockFromState(gameState);
    const placements = new Map<string, CharacterPlacement>();
    const mutableOccupants = new Map<string, string[]>();

    for (const characterId of characterIds) {
      const placement = resolveCharacterPlacement(
        characterId,
        characterScheduleDefinitions[characterId],
        gameState,
        clock,
        context,
      );
      if (!placement) continue;
      placements.set(characterId, placement);
      if (placement.kind !== "location") continue;
      const atLocation = mutableOccupants.get(placement.locationId) ?? [];
      atLocation.push(characterId);
      mutableOccupants.set(placement.locationId, atLocation);
    }

    const occupants = new Map<string, readonly string[]>(
      [...mutableOccupants].map(([locationId, ids]) => [
        locationId,
        Object.freeze([...ids]),
      ]),
    );
    return new WorldPresence(placements, occupants);
  }

  getCharacterPlacement(characterId: string) {
    return this.placements.get(characterId) ?? null;
  }

  getCharactersAt(locationId: string) {
    return this.occupants.get(locationId) ?? [];
  }
}
