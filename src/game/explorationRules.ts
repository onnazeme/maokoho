import { advanceWorldTurns, clearCharacterMapEntryFlags, type GameState } from "./state";

export interface RuleResult {
  gameState: GameState;
  messageKey: string | null;
  japaneseMessage?: string;
}

export function travelToLocation(
  gameState: GameState,
  locationId: string,
): RuleResult {
  const advanced = clearCharacterMapEntryFlags(advanceWorldTurns(gameState, 1));
  return {
    gameState: {
      ...advanced,
      world: { ...advanced.world, locationId, locationPrivacy: "public" },
    },
    messageKey: null,
  };
}

/** A secluded use shares the current location's stable ID and is cleared by travel. */
export function setLocationPrivacy(
  gameState: GameState,
  locationPrivacy: GameState["world"]["locationPrivacy"],
): GameState {
  return { ...gameState, world: { ...gameState.world, locationPrivacy } };
}

export function spendMagicMp(
  gameState: GameState,
  magicId: string,
  cost: number,
): RuleResult {
  if (!Number.isFinite(cost) || cost < 0) {
    return {
      gameState,
      messageKey: "magic.error.invalidCost",
      japaneseMessage: "魔法の消費MPが不正です。",
    };
  }
  if (gameState.protagonist.currentMp < cost) {
    return {
      gameState,
      messageKey: "magic.error.insufficientMp",
      japaneseMessage: "MPが足りません。",
    };
  }
  return {
    gameState: {
      ...gameState,
      protagonist: {
        ...gameState.protagonist,
        currentMp: gameState.protagonist.currentMp - cost,
      },
    },
    messageKey: `magic.notice.used.${magicId}`,
    japaneseMessage: magicId === "search" ? "サーチングを使いました。" : "テレポートを使いました。",
  };
}
