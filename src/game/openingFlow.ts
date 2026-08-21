import type {
  GameState,
  ProtagonistAppearance,
} from "./state";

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
  return {
    ...gameState,
    protagonist: {
      ...gameState.protagonist,
      name: name.trim(),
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
