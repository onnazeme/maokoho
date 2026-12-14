import type {
  GameState,
  ProtagonistAppearance,
} from "./state";
import { characterIds } from "./characterCatalog";
import { defaultProtagonistAddress } from "./protagonistAddress";

export const OPENING_START_TURN = 48;
export const OPENING_EXPLORATION_LOCATION_ID = "castleEntrance";

export function setProtagonistAppearance(
  gameState: GameState,
  appearance: ProtagonistAppearance,
): GameState {
  return {
    ...gameState,
    protagonist: { ...gameState.protagonist, appearance: { ...appearance } },
  };
}

export function setProtagonistName(
  gameState: GameState,
  name: string,
): GameState {
  const nextName = name.trim();
  const characters = { ...gameState.characters };
  for (const characterId of characterIds) {
    const character = characters[characterId];
    if (character.protagonistAddress === defaultProtagonistAddress(characterId, gameState.protagonist.name)) {
      characters[characterId] = {
        ...character,
        protagonistAddress: defaultProtagonistAddress(characterId, nextName),
      };
    }
  }
  return {
    ...gameState,
    characters,
    protagonist: {
      ...gameState.protagonist,
      name: nextName,
    },
  };
}

export function completeOpeningFlow(
  gameState: GameState,
  prologueViewed: boolean,
): GameState {
  return {
    ...gameState,
    world: {
      ...gameState.world,
      locationId: OPENING_EXPLORATION_LOCATION_ID,
      totalTurns: OPENING_START_TURN,
    },
    storyProgress: {
      ...gameState.storyProgress,
      main: {
        ...gameState.storyProgress.main,
        openingComplete: true,
        prologueViewed,
      },
    },
  };
}
