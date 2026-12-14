import { advanceWorldTurns, clearCharacterMapEntryFlags, type GameState, type RandomSource } from "./state";
import { recordTeleportTargetVisit, type TeleportDestinationDefinition } from "./teleportTargets";
import { residenceDoorArrival } from "./residenceRooms";
import { TRAINING_ROOM_LOCATION_ID } from "./locations";

export const MAX_WAIT_HOURS = 99;
export const MAX_WAIT_TURNS = MAX_WAIT_HOURS * 4;

export interface RuleResult {
  gameState: GameState;
  messageKey: string | null;
  japaneseMessage?: string;
}

export function travelToLocation(
  gameState: GameState,
  locationId: string,
  activeCharacterIds: string | readonly string[] = [],
  random?: RandomSource,
): RuleResult {
  const origin = gameState.world.locationId;
  const trainingRoomDoor = origin === "haremGreatHall" && locationId === TRAINING_ROOM_LOCATION_ID
    || origin === TRAINING_ROOM_LOCATION_ID && locationId === "haremGreatHall";
  const advanced = trainingRoomDoor || residenceDoorArrival(origin, locationId) ? gameState
    : clearCharacterMapEntryFlags(advanceWorldTurns(gameState, 1, random, activeCharacterIds));
  return {
    gameState: recordTeleportTargetVisit({
      ...advanced,
      world: { ...advanced.world, locationId, locationPrivacy: "public" },
    }, locationId),
    messageKey: null,
  };
}

/** CE133 → CE151: relocation succeeds first, then arrival advances one turn. */
export function teleportToDestination(
  gameState: GameState,
  target: TeleportDestinationDefinition,
  activeCharacterIds: string | readonly string[] = [],
  random?: RandomSource,
): RuleResult {
  if (!target.implemented || !target.locationId) {
    return {
      gameState,
      messageKey: "magic.teleport.unavailable",
      japaneseMessage: "この転送先はまだ利用できません。",
    };
  }
  const spent = spendMagicMp(gameState, "teleport", 1);
  if (spent.messageKey === "magic.error.insufficientMp" || spent.messageKey === "magic.error.invalidCost") return spent;
  const relocated = recordTeleportTargetVisit({
    ...spent.gameState,
    world: {
      ...spent.gameState.world,
      locationId: target.locationId,
      locationPrivacy: "public",
    },
  }, target.locationId);
  return {
    gameState: clearCharacterMapEntryFlags(advanceWorldTurns(relocated, 1, random, activeCharacterIds)),
    messageKey: "magic.notice.used.teleport",
    japaneseMessage: "テレポートを使いました。",
  };
}

export function waitWorldTurns(
  gameState: GameState,
  turns: number,
  activeCharacterIds: string | readonly string[] = [],
  random?: RandomSource,
): RuleResult {
  if (!Number.isInteger(turns) || turns < 0 || turns > MAX_WAIT_TURNS) {
    return {
      gameState,
      messageKey: "exploration.wait.invalid",
      japaneseMessage: "待ち時間が不正です。",
    };
  }
  if (turns === 0) return { gameState, messageKey: null };
  return {
    gameState: advanceWorldTurns(gameState, turns, random, activeCharacterIds),
    messageKey: "exploration.wait.completed",
    japaneseMessage: "時間が経過しました。",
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
        totalMpSpent: gameState.protagonist.totalMpSpent + cost,
      },
    },
    messageKey: `magic.notice.used.${magicId}`,
    japaneseMessage: magicId === "search" ? "サーチングを使いました。" : "テレポートを使いました。",
  };
}
