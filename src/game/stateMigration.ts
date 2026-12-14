import { characterIds } from "./characterCatalog";
import { defaultProtagonistAddress } from "./protagonistAddress";
import {
  GAME_STATE_SCHEMA_VERSION,
  clampRelationshipValue,
  normalizeDevelopmentParameters,
  createInitialGameState,
  type GameState,
  type HairColorId,
  type HairLengthId,
  type KinkType,
  type PreferredProtagonistType,
  type RandomSource,
  type SkinToneId,
} from "./state";
import { assertGameState, isGameState } from "./stateValidation";
import { isTeleportTargetId } from "./teleportTargets";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function seededRandom(seedText: string): RandomSource {
  let seed = 2166136261;
  for (const character of seedText) {
    seed ^= character.charCodeAt(0);
    seed = Math.imul(seed, 16777619);
  }
  return {
    nextIntInclusive(minimum, maximum) {
      seed += 0x6d2b79f5;
      let value = seed;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      const unit = ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
      return minimum + Math.floor(unit * (maximum - minimum + 1));
    },
  };
}

function numberOr(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function stringOr(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

const PREFERRED_PROTAGONIST_TYPE_MIGRATION: Record<string, PreferredProtagonistType> = {
  cruel: "dom",
  cold: "cool",
  cheerful: "bright",
  gentle: "gentle",
  dom: "dom",
  bright: "bright",
  cool: "cool",
};

function migratePreferredProtagonistType(value: unknown): PreferredProtagonistType | null {
  return PREFERRED_PROTAGONIST_TYPE_MIGRATION[String(value)] ?? null;
}

function migrateVersionOne(value: UnknownRecord): GameState {
  const playthroughId = stringOr(value.playthroughId, "legacy-save");
  const createdAt = stringOr(value.createdAt, new Date(0).toISOString());
  const base = createInitialGameState({
    playthroughId,
    now: Number.isNaN(Date.parse(createdAt)) ? new Date(0) : new Date(createdAt),
    random: seededRandom(playthroughId),
  });

  const oldProtagonist = isRecord(value.protagonist) ? value.protagonist : {};
  const oldTechnique = isRecord(oldProtagonist.technique)
    ? oldProtagonist.technique
    : {};
  base.protagonist.currentMp = numberOr(
    oldProtagonist.currentMp,
    base.protagonist.currentMp,
  );
  base.protagonist.maxMp = numberOr(oldProtagonist.maxMp, base.protagonist.maxMp);
  base.protagonist.activityAxis = numberOr(
    oldProtagonist.activityAxis,
    base.protagonist.activityAxis,
  );
  base.protagonist.coldAxis = numberOr(
    oldProtagonist.coldAxis,
    numberOr(oldProtagonist.warmthAxis, base.protagonist.coldAxis),
  );
  base.protagonist.technique = {
    p: numberOr(oldTechnique.p, base.protagonist.technique.p),
    b: numberOr(oldTechnique.b, base.protagonist.technique.b),
    a: numberOr(oldTechnique.a, base.protagonist.technique.a),
  };

  const oldWorld = isRecord(value.world) ? value.world : {};
  base.world.locationId = stringOr(oldWorld.locationId, base.world.locationId);
  base.world.totalTurns = Math.max(
    0,
    Math.round(numberOr(oldWorld.totalMinutes, base.world.totalTurns * 15) / 15),
  );

  const oldCharacters = isRecord(value.characters) ? value.characters : {};
  for (const characterId of characterIds) {
    const oldCharacter = isRecord(oldCharacters[characterId])
      ? oldCharacters[characterId]
      : null;
    if (!oldCharacter) continue;
    const target = base.characters[characterId];
    const oldParameters = isRecord(oldCharacter.parameters)
      ? oldCharacter.parameters
      : {};
    const oldDevelopment = isRecord(oldParameters.development)
      ? oldParameters.development
      : {};
    target.parameters.affection = clampRelationshipValue(
      numberOr(oldParameters.affection, 0),
    );
    target.parameters.desire = clampRelationshipValue(
      numberOr(oldParameters.desire, 0),
    );
    target.parameters.submission = clampRelationshipValue(
      numberOr(oldParameters.submission, 0),
    );
    if (Object.values(oldDevelopment).some((entry) => numberOr(entry, 0) !== 0)) {
      target.parameters.development = {
        p: numberOr(oldDevelopment.p, target.parameters.development.p),
        b: numberOr(oldDevelopment.b, target.parameters.development.b),
        a: numberOr(oldDevelopment.a, target.parameters.development.a),
        m: numberOr(oldDevelopment.m, target.parameters.development.m),
      };
      target.parameters.initiative = numberOr(
        oldParameters.initiative,
        target.parameters.initiative,
      );
    }
    if (["N", "B", "A", "M", "S"].includes(String(oldCharacter.kinkType))) {
      target.kinkType = oldCharacter.kinkType as KinkType;
    }
    const preferredProtagonistType = migratePreferredProtagonistType(
      oldCharacter.preferredProtagonistType,
    );
    if (preferredProtagonistType) target.preferredProtagonistType = preferredProtagonistType;
    if (typeof oldCharacter.outfitId === "string") {
      target.outfitId = oldCharacter.outfitId;
    }
    if (
      Number.isInteger(oldCharacter.expressionId) &&
      Number(oldCharacter.expressionId) >= 0 &&
      Number(oldCharacter.expressionId) <= 7
    ) {
      target.expressionId = oldCharacter.expressionId as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
    }
  }
  // Each migration advances exactly one schema version. Do not use the latest
  // constant here: future migrations must not silently skip intermediate work.
  (base as unknown as UnknownRecord).schemaVersion = 2;
  return base;
}

const HAIR_COLOR_MIGRATION: Record<string, HairColorId> = {
  黒: "black",
  茶: "brown",
  金: "blonde",
  銀: "silver",
  紫: "purple",
  青: "blue",
  赤: "red",
  緑: "green",
  桃: "pink",
};
const HAIR_LENGTH_MIGRATION: Record<string, HairLengthId> = {
  ロング: "long",
  ミディアム: "medium",
  ショート: "short",
};
const SKIN_TONE_MIGRATION: Record<string, SkinToneId> = {
  明るい: "light",
  中間: "medium",
  濃い: "dark",
};

function migrateVersionTwo(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as unknown as GameState;
  const protagonist = isRecord(value.protagonist) ? value.protagonist : {};
  const appearance = isRecord(protagonist.appearance)
    ? protagonist.appearance
    : {};
  (migrated as unknown as UnknownRecord).schemaVersion = 3;
  migrated.protagonist.appearance = {
    hairColor:
      typeof appearance.hairColor === "string"
        ? HAIR_COLOR_MIGRATION[appearance.hairColor] ?? null
        : null,
    hairLength:
      typeof appearance.hairLength === "string"
        ? HAIR_LENGTH_MIGRATION[appearance.hairLength] ?? null
        : null,
    skinTone:
      typeof appearance.skinTone === "string"
        ? SKIN_TONE_MIGRATION[appearance.skinTone] ?? null
        : null,
    wearsGlasses:
      typeof appearance.wearsGlasses === "boolean"
        ? appearance.wearsGlasses
        : null,
  };
  return migrated;
}

function migrateVersionThree(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as UnknownRecord;
  const characters = isRecord(migrated.characters) ? migrated.characters : {};
  const eliminatedIds = new Set(
    Array.isArray(migrated.eliminatedCharacterIds)
      ? migrated.eliminatedCharacterIds.map(String)
      : [],
  );
  for (const characterId of characterIds) {
    const character = isRecord(characters[characterId])
      ? characters[characterId]
      : null;
    if (!character) continue;
    if (character.existence !== "present" && character.existence !== "eliminated") {
      character.existence = eliminatedIds.has(characterId)
        ? "eliminated"
        : "present";
    }
  }
  delete migrated.eliminatedCharacterIds;
  migrated.schemaVersion = 4;
  return migrated as unknown as GameState;
}

function migrateVersionFour(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as UnknownRecord;
  const world = isRecord(migrated.world) ? migrated.world : {};
  const validCharacterIds = new Set(characterIds);
  const normalizeHistory = (candidate: unknown, limit: number) =>
    Array.isArray(candidate)
      ? candidate.map(String).filter((id) => validCharacterIds.has(id)).slice(0, limit)
      : [];

  migrated.world = {
    ...world,
    recentSearchedCharacterIds: normalizeHistory(
      world.recentSearchedCharacterIds,
      4,
    ),
    recentEncounteredCharacterIds: normalizeHistory(
      world.recentEncounteredCharacterIds,
      10,
    ),
  };
  migrated.schemaVersion = 5;
  return migrated as unknown as GameState;
}

function migrateVersionFive(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as UnknownRecord;
  const rival = isRecord(migrated.rival) ? migrated.rival : {};
  const pendingActionDue = Array.isArray(rival.pendingActionDue)
    ? rival.pendingActionDue.filter(
        (entry) =>
          isRecord(entry) &&
          (entry.window === "morning" || entry.window === "evening") &&
          Number.isInteger(entry.turn) &&
          Number(entry.turn) >= 0,
      )
    : [];
  migrated.rival = { ...rival, pendingActionDue };
  migrated.schemaVersion = 6;
  return migrated as unknown as GameState;
}

function migrateVersionSix(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as UnknownRecord;
  const characters = isRecord(migrated.characters) ? migrated.characters : {};
  for (const characterId of characterIds) {
    const character = isRecord(characters[characterId])
      ? characters[characterId]
      : null;
    if (!character) continue;
    const daily = isRecord(character.daily) ? character.daily : {};
    const relationship = isRecord(character.relationship)
      ? character.relationship
      : {};
    character.relationship = {
      ...relationship,
      refusedApproach:
        typeof daily.refusedApproach === "boolean"
          ? daily.refusedApproach
          : false,
    };
    delete daily.refusedApproach;
    character.daily = daily;
  }
  migrated.schemaVersion = 7;
  return migrated as unknown as GameState;
}

function migrateVersionSeven(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as UnknownRecord;
  const characters = isRecord(migrated.characters) ? migrated.characters : {};
  for (const characterId of characterIds) {
    const character = isRecord(characters[characterId]) ? characters[characterId] : null;
    if (!character) continue;
    const preferredProtagonistType = migratePreferredProtagonistType(
      character.preferredProtagonistType,
    );
    if (preferredProtagonistType) character.preferredProtagonistType = preferredProtagonistType;
  }
  const rival = isRecord(migrated.rival) ? migrated.rival : null;
  if (rival) {
    const preferredProtagonistType = migratePreferredProtagonistType(
      rival.preferredProtagonistType,
    );
    if (preferredProtagonistType) rival.preferredProtagonistType = preferredProtagonistType;
  }
  migrated.schemaVersion = 8;
  return migrated as unknown as GameState;
}

function migrateVersionEight(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as UnknownRecord;
  const characters = isRecord(migrated.characters) ? migrated.characters : {};
  for (const characterId of characterIds) {
    const character = isRecord(characters[characterId]) ? characters[characterId] : null;
    if (!character) continue;
    const relationship = isRecord(character.relationship) ? character.relationship : {};
    character.relationship = {
      ...relationship,
      ignoredReversePickup:
        typeof relationship.ignoredReversePickup === "boolean"
          ? relationship.ignoredReversePickup
          : false,
    };
  }
  migrated.schemaVersion = 9;
  return migrated as unknown as GameState;
}

function migrateVersionNine(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as UnknownRecord;
  const world = isRecord(migrated.world) ? migrated.world : {};
  migrated.world = {
    ...world,
    locationPrivacy: world.locationPrivacy === "secluded" ? "secluded" : "public",
  };
  migrated.schemaVersion = 10;
  return migrated as unknown as GameState;
}

function migrateVersionTen(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as UnknownRecord;
  migrated.schemaVersion = 11;
  return migrated as unknown as GameState;
}

/**
 * Schema 11 incorrectly persisted legacy V41 on the protagonist. V41 is the
 * current target's temporary interaction arousal and belongs to runtime only.
 */
function migrateVersionEleven(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as UnknownRecord;
  const protagonist = isRecord(migrated.protagonist) ? migrated.protagonist : {};
  delete protagonist.arousal;
  migrated.protagonist = protagonist;
  migrated.schemaVersion = 12;
  return migrated as unknown as GameState;
}

/** CE15's refusal latch belongs to one map entry, not a three-hour time band. */
function migrateVersionTwelve(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as UnknownRecord;
  const characters = isRecord(migrated.characters) ? migrated.characters : {};
  for (const characterId of characterIds) {
    const character = isRecord(characters[characterId]) ? characters[characterId] : null;
    if (!character) continue;
    const daily = isRecord(character.daily) ? character.daily : {};
    daily.busyRefusedSinceMapEntry = typeof daily.busyRefusedInCurrentTimeBand === "boolean"
      ? daily.busyRefusedInCurrentTimeBand
      : false;
    delete daily.busyRefusedInCurrentTimeBand;
    character.daily = daily;
  }
  migrated.schemaVersion = 13;
  return migrated as unknown as GameState;
}

/**
 * Schema 13 confused the scene-only CE22 「気まずい」 atmosphere with a
 * character mood.  No legacy actor state represents that value, so old web
 * saves return it to the neutral character mood while retaining all other
 * character data.
 */
function migrateVersionThirteen(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as UnknownRecord;
  const characters = isRecord(migrated.characters) ? migrated.characters : {};
  for (const characterId of characterIds) {
    const character = isRecord(characters[characterId]) ? characters[characterId] : null;
    if (character?.mood === "awkward") character.mood = "normal";
  }
  migrated.schemaVersion = 14;
  return migrated as unknown as GameState;
}

/** The old Mait-only daily latch incorrectly made every subsequent contact awake. */
function migrateVersionFourteen(value: UnknownRecord): GameState {
  const migrated = structuredClone(value);
  const characters = isRecord(migrated.characters) ? migrated.characters : {};
  for (const character of Object.values(characters)) {
    if (isRecord(character) && isRecord(character.activity)) character.activity.awakeUntilScheduleRefresh = false;
  }
  if (isRecord(migrated.dailyFlags)) delete migrated.dailyFlags["mait.awakenedFromSleep"];
  migrated.schemaVersion = 15;
  return migrated as unknown as GameState;
}

/** CE115 State43 was previously folded into the generic avoidance flag. */
function migrateVersionFifteen(value: UnknownRecord): GameState {
  const migrated = structuredClone(value) as UnknownRecord;
  const characters = isRecord(migrated.characters) ? migrated.characters : {};
  for (const character of Object.values(characters)) {
    if (!isRecord(character)) continue;
    const relationship = isRecord(character.relationship) ? character.relationship : {};
    character.relationship = {
      ...relationship,
      awkwardWithProtagonist:
        typeof relationship.awkwardWithProtagonist === "boolean"
          ? relationship.awkwardWithProtagonist
          : false,
    };
  }
  migrated.schemaVersion = 16;
  return migrated as unknown as GameState;
}

export function migrateGameState(value: unknown): GameState {
  if (isGameState(value)) return structuredClone(value);
  if (!isRecord(value)) {
    throw new Error("対応していないセーブデータです：gameState is not an object");
  }
  const migrations: Readonly<Record<number, (candidate: UnknownRecord) => GameState>> = {
    1: migrateVersionOne,
    2: migrateVersionTwo,
    3: migrateVersionThree,
    4: migrateVersionFour,
    5: migrateVersionFive,
    6: migrateVersionSix,
    7: migrateVersionSeven,
    8: migrateVersionEight,
    9: migrateVersionNine,
    10: migrateVersionTen,
    11: migrateVersionEleven,
    12: migrateVersionTwelve,
    13: migrateVersionThirteen,
    14: migrateVersionFourteen,
    15: migrateVersionFifteen,
    16: (candidate) => {
      const migrated = structuredClone(candidate);
      const world = isRecord(migrated.world) ? migrated.world : {};
      // Earlier saves did not retain scene history. Start from the neutral baseline.
      migrated.world = { ...world, atmosphere: "normal" };
      const characters = isRecord(migrated.characters) ? migrated.characters : {};
      for (const character of Object.values(characters)) {
        if (isRecord(character) && isRecord(character.parameters) && isRecord(character.parameters.development)) {
          character.parameters = normalizeDevelopmentParameters(character.parameters as unknown as GameState["characters"][string]["parameters"]);
        }
      }
      migrated.schemaVersion = 17;
      return migrated as unknown as GameState;
    },
    17: (candidate) => {
      const migrated = structuredClone(candidate);
      const protagonist = isRecord(migrated.protagonist) ? migrated.protagonist : {};
      migrated.protagonist = { ...protagonist, totalMpSpent: 0 };
      const world = isRecord(migrated.world) ? migrated.world : {};
      const currentLocationId = world.locationId;
      migrated.world = {
        ...world,
        // Older web saves cannot reconstruct historical visits. Preserve the
        // current eligible destination and let later normal visits unlock more.
        unlockedTeleportTargetIds: isTeleportTargetId(currentLocationId)
          ? [currentLocationId]
          : [],
      };
      const characters = isRecord(migrated.characters) ? migrated.characters : {};
      for (const character of Object.values(characters)) {
        if (!isRecord(character) || !isRecord(character.activity)) continue;
        delete character.activity.datingProtagonist;
        delete character.activity.inPrivateInteraction;
      }
      migrated.schemaVersion = 18;
      return migrated as unknown as GameState;
    },
    18: (candidate) => {
      const migrated = structuredClone(candidate);
      const world = isRecord(migrated.world) ? migrated.world : {};
      const searched = Array.isArray(world.recentSearchedCharacterIds)
        ? world.recentSearchedCharacterIds
        : [];
      const encountered = Array.isArray(world.recentEncounteredCharacterIds)
        ? world.recentEncounteredCharacterIds
        : [];
      const searchCandidateCharacterIds: Array<string | null> = [...searched, ...encountered]
        .map(String)
        .filter((characterId, index, all) =>
          characterIds.includes(characterId) && all.indexOf(characterId) === index
        )
        .slice(0, 4);
      while (searchCandidateCharacterIds.length < 4) {
        searchCandidateCharacterIds.push(null);
      }
      delete world.recentSearchedCharacterIds;
      delete world.recentEncounteredCharacterIds;
      migrated.world = { ...world, searchCandidateCharacterIds };
      migrated.schemaVersion = 19;
      return migrated as unknown as GameState;
    },
    19: (candidate) => {
      const migrated = structuredClone(candidate);
      const protagonist = isRecord(migrated.protagonist) ? migrated.protagonist : {};
      const protagonistName = typeof protagonist.name === "string" ? protagonist.name : "";
      const characters = isRecord(migrated.characters) ? migrated.characters : {};
      for (const characterId of characterIds) {
        const character = characters[characterId];
        if (isRecord(character)) {
          character.protagonistAddress = defaultProtagonistAddress(characterId, protagonistName);
        }
      }
      migrated.schemaVersion = 20;
      return migrated as unknown as GameState;
    },
    20: (candidate) => {
      const migrated = structuredClone(candidate);
      const protagonist = isRecord(migrated.protagonist) ? migrated.protagonist : {};
      const world = isRecord(migrated.world) ? migrated.world : {};
      migrated.protagonist = { ...protagonist, hotSpringTickets: 0 };
      migrated.world = { ...world, stayingAtInn: false };
      migrated.schemaVersion = 21;
      return migrated as unknown as GameState;
    },
  };
  let migrated = structuredClone(value) as UnknownRecord;
  while (migrated.schemaVersion !== GAME_STATE_SCHEMA_VERSION) {
    const schemaVersion = migrated.schemaVersion;
    const migrate = typeof schemaVersion === "number" ? migrations[schemaVersion] : undefined;
    if (!migrate) {
      throw new Error(
        `対応していないセーブデータです：schemaVersion ${String(schemaVersion)} は読み込めません。`,
      );
    }
    migrated = migrate(migrated) as unknown as UnknownRecord;
  }
  const current = migrated as unknown as GameState;
  assertGameState(current);
  return current;
}

export function isCurrentGameState(value: unknown): value is GameState {
  return (
    isRecord(value) &&
    value.schemaVersion === GAME_STATE_SCHEMA_VERSION &&
    isGameState(value)
  );
}
