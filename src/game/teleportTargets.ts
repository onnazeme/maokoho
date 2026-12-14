import { locations, TRAINING_ROOM_LOCATION_ID } from "./locations";
import { residenceHomeId } from "./residenceRooms";
import type { CharacterPresenceContext } from "./schedule";
import type { GameState } from "./state";

/** CE133 S84-S105; castleFront is the separate always-available initial target. */
export const teleportUnlockableLocationIds = [
  "quingTown",
  "quingTownResidentialDistrict",
  "forestPark",
  "quingTownTavernFront",
  "quingTownBrothelFront",
  "quingCastleSecondFloorGarden",
  "modanCityHotelDistrict",
  "school",
  "hospital",
  "modanCityResidentialDistrict",
  "modanCityShoppingStreet",
  "modanCityFountainPark",
  "modanCityCultureDistrict",
  "demonfolkVillageSquare",
  "demonfolkVillageUndergroundDistrict",
  "arenaGate",
  "muofaVillage",
  "magicResearchInstitute",
  "beach",
  "portTown",
  "hotSpringVillage",
  "summitFront",
] as const;

export type TeleportTargetId = typeof teleportUnlockableLocationIds[number];
export type TeleportDestinationId = TeleportTargetId | "castleFront" | "haremMasterChamber" | "quickTraining";
export type TeleportCategoryId = "demonCastle" | "quingTown" | "modanCity" | "demonfolkVillage" | "muofaVillage" | "other";

export interface TeleportDestinationDefinition {
  id: TeleportDestinationId;
  categoryId: TeleportCategoryId;
  labelKey: string;
  japaneseLabel: string;
  locationId: string | null;
  excludedSourceMapIds: readonly number[];
  implemented: boolean;
}

export interface TeleportCategory {
  id: TeleportCategoryId;
  labelKey: string;
  japaneseLabel: string;
  destinations: TeleportDestinationDefinition[];
}

const destination = (
  id: TeleportDestinationId,
  categoryId: TeleportCategoryId,
  japaneseLabel: string,
  excludedSourceMapIds: readonly number[] = [],
  locationId: string | null = id,
): TeleportDestinationDefinition => ({
  id,
  categoryId,
  labelKey: `magic.teleport.destination.${id}`,
  japaneseLabel,
  locationId,
  excludedSourceMapIds,
  implemented: true,
});

export const teleportDestinationDefinitions: readonly TeleportDestinationDefinition[] = [
  destination("haremMasterChamber", "demonCastle", "ハーレム自室", [5, 28, 29, 30, 31]),
  destination("quickTraining", "demonCastle", "地下調教室", [31, 35], TRAINING_ROOM_LOCATION_ID),
  destination("castleFront", "demonCastle", "魔王城前", [5, 21]),
  destination("quingTown", "quingTown", "宿屋前", [1, 4, 16]),
  destination("quingTownResidentialDistrict", "quingTown", "住宅街", [1, 7, 9]),
  destination("forestPark", "quingTown", "森林公園", [7, 9]),
  destination("quingTownTavernFront", "quingTown", "酒場前", [1, 4, 9, 25]),
  destination("quingTownBrothelFront", "quingTown", "唱館前", [1, 25]),
  destination("quingCastleSecondFloorGarden", "quingTown", "城の庭", [46]),
  destination("modanCityHotelDistrict", "modanCity", "ホテル前", [10, 17]),
  destination("modanCityResidentialDistrict", "modanCity", "住宅街", [10, 17, 18, 22, 49]),
  destination("modanCityShoppingStreet", "modanCity", "ショッピング街", [17, 22]),
  destination("modanCityFountainPark", "modanCity", "噴水公園", [17, 49]),
  destination("modanCityCultureDistrict", "modanCity", "カルチャー街", [17, 18]),
  destination("school", "modanCity", "学校"),
  destination("hospital", "modanCity", "病院"),
  destination("demonfolkVillageSquare", "demonfolkVillage", "広場", [57, 71]),
  destination("demonfolkVillageUndergroundDistrict", "demonfolkVillage", "地下街", [55, 57]),
  destination("arenaGate", "demonfolkVillage", "闘技場前", [56, 71, 83]),
  destination("muofaVillage", "muofaVillage", "教会前", [50, 52, 55]),
  destination("magicResearchInstitute", "muofaVillage", "魔道研究所", [50, 52]),
  destination("beach", "muofaVillage", "海水浴場", [50, 55]),
  destination("portTown", "other", "港町"),
  destination("hotSpringVillage", "other", "温泉村"),
  destination("summitFront", "other", "山頂前"),
];

const teleportTargetIdSet = new Set<string>(teleportUnlockableLocationIds);

export function isTeleportTargetId(value: unknown): value is TeleportTargetId {
  return typeof value === "string" && teleportTargetIdSet.has(value);
}

function currentSourceMapIds(gameState: GameState) {
  return locations[residenceHomeId(gameState.world.locationId)]?.sourceMapIds ?? [];
}

function targetIsNotCurrent(gameState: GameState, target: TeleportDestinationDefinition) {
  if (target.locationId && target.locationId === gameState.world.locationId) return false;
  const sourceMaps = currentSourceMapIds(gameState);
  return sourceMaps.length === 0 || sourceMaps.some((mapId) => !target.excludedSourceMapIds.includes(mapId));
}

function isUnlocked(gameState: GameState, targetId: TeleportDestinationId) {
  return targetId === "castleFront" || targetId === "haremMasterChamber" || targetId === "quickTraining"
    || gameState.world.unlockedTeleportTargetIds.includes(targetId);
}

function categoryVisible(gameState: GameState, categoryId: TeleportCategoryId) {
  const unlocked = new Set(gameState.world.unlockedTeleportTargetIds);
  const maps = currentSourceMapIds(gameState);
  switch (categoryId) {
    case "demonCastle": return true;
    case "quingTown": return (!maps.includes(1) && unlocked.has("quingTown")) || unlocked.has("forestPark") || unlocked.has("quingCastleSecondFloorGarden");
    case "modanCity": return unlocked.has("modanCityHotelDistrict");
    case "demonfolkVillage": return unlocked.has("demonfolkVillageSquare") && gameState.world.locationId !== "demonfolkVillageSquare";
    case "muofaVillage": return unlocked.has("muofaVillage") && gameState.world.locationId !== "muofaVillage";
    case "other": return unlocked.has("portTown") || unlocked.has("hotSpringVillage") || unlocked.has("summitFront");
  }
}

export function resolveTeleportCategories(gameState: GameState, context: CharacterPresenceContext = {}): TeleportCategory[] {
  const definitions: ReadonlyArray<Omit<TeleportCategory, "destinations">> = [
    { id: "demonCastle", labelKey: "magic.teleport.category.demonCastle", japaneseLabel: "魔王城" },
    { id: "quingTown", labelKey: "magic.teleport.category.quingTown", japaneseLabel: "クイング町" },
    { id: "modanCity", labelKey: "magic.teleport.category.modanCity", japaneseLabel: "モダンシティ" },
    { id: "demonfolkVillage", labelKey: "magic.teleport.category.demonfolkVillage", japaneseLabel: "魔族村" },
    { id: "muofaVillage", labelKey: "magic.teleport.category.muofaVillage", japaneseLabel: "ムオファ村" },
    { id: "other", labelKey: "magic.teleport.category.other", japaneseLabel: "その他" },
  ];
  return definitions.flatMap((category) => {
    if (!categoryVisible(gameState, category.id)) return [];
    const destinations = teleportDestinationDefinitions.filter((target) =>
      target.categoryId === category.id && isUnlocked(gameState, target.id) && targetIsNotCurrent(gameState, target)
      && !(context.dateCompanionCharacterId && target.id === "quickTraining")
    );
    return destinations.length > 0 ? [{ ...category, destinations }] : [];
  });
}

export interface TeleportAvailability {
  allowed: boolean;
  reason: "available" | "companionDoesNotKnow";
}

export function resolveTeleportAvailability(
  gameState: GameState,
  context: CharacterPresenceContext = {},
): TeleportAvailability {
  const companionId = context.dateCompanionCharacterId ?? null;
  // Web exploration steps out of sight implicitly. CE138 cmd93–95 still
  // requires State46 for the companion, independently of the surroundings.
  if (companionId && !gameState.characters[companionId]?.knowledge.knowsProtagonistMagic) {
    return { allowed: false, reason: "companionDoesNotKnow" };
  }
  return { allowed: true, reason: "available" };
}

/** Permanent first-visit unlock shared by ordinary travel and teleport flow. */
export function recordTeleportTargetVisit(gameState: GameState, locationId: string): GameState {
  if (!isTeleportTargetId(locationId) || gameState.world.unlockedTeleportTargetIds.includes(locationId)) return gameState;
  return {
    ...gameState,
    world: {
      ...gameState.world,
      unlockedTeleportTargetIds: [...gameState.world.unlockedTeleportTargetIds, locationId],
    },
  };
}
