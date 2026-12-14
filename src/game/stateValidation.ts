import { characterIds } from "./characterCatalog";
import {
  GAME_STATE_SCHEMA_VERSION,
  RELATIONSHIP_VALUE_MAX,
  RELATIONSHIP_VALUE_MIN,
  type CharacterRuntimeState,
  type GameState,
} from "./state";
import { isTeleportTargetId } from "./teleportTargets";

type UnknownRecord = Record<string, unknown>;

const KINK_TYPES = new Set(["N", "B", "A", "M", "S"]);
const PREFERRED_TYPES = new Set(["dom", "bright", "cool", "gentle"]);
const MOODS = new Set([
  "normal",
  "happy",
  "sad",
  "fear",
  "displeased",
  "fluttered",
  "erotic",
]);
const ALLEGIANCES = new Set(["independent", "player", "rival"]);
const EXISTENCE_VALUES = new Set(["present", "eliminated"]);
const RIVAL_AGE_PREFERENCES = new Set(["mature", "young", "neutral"]);
const ENDING_STATES = new Set(["ongoing", "playerVictory", "rivalVictory"]);
const HAIR_COLORS = new Set([
  "black",
  "brown",
  "blonde",
  "silver",
  "purple",
  "blue",
  "red",
  "green",
  "pink",
]);
const HAIR_LENGTHS = new Set(["long", "medium", "short"]);
const SKIN_TONES = new Set(["light", "medium", "dark"]);

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isFiniteNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value);
}

function isInteger(value: unknown) {
  return Number.isInteger(value);
}

function validateBooleanFields(
  value: unknown,
  path: string,
  fieldNames: readonly string[],
  errors: string[],
) {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  for (const fieldName of fieldNames) {
    if (typeof value[fieldName] !== "boolean") {
      errors.push(`${path}.${fieldName} must be boolean`);
    }
  }
}

function validateProgressRecord(
  value: unknown,
  path: string,
  errors: string[],
) {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  for (const [key, entry] of Object.entries(value)) {
    if (
      !["boolean", "number", "string"].includes(typeof entry) ||
      (typeof entry === "number" && !Number.isFinite(entry))
    ) {
      errors.push(`${path}.${key} has an unsupported value`);
    }
  }
}

function validateCharacter(
  value: unknown,
  characterId: string,
  errors: string[],
): value is CharacterRuntimeState {
  const path = `characters.${characterId}`;
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return false;
  }
  if (value.characterId !== characterId) {
    errors.push(`${path}.characterId must match its record key`);
  }
  if (typeof value.protagonistAddress !== "string" || !value.protagonistAddress.trim()) {
    errors.push(`${path}.protagonistAddress must be a non-empty string`);
  }
  if (!EXISTENCE_VALUES.has(String(value.existence))) {
    errors.push(`${path}.existence is invalid`);
  }
  if (!KINK_TYPES.has(String(value.kinkType))) {
    errors.push(`${path}.kinkType is invalid`);
  }
  if (!PREFERRED_TYPES.has(String(value.preferredProtagonistType))) {
    errors.push(`${path}.preferredProtagonistType is invalid`);
  }
  if (!MOODS.has(String(value.mood))) errors.push(`${path}.mood is invalid`);
  if (typeof value.outfitId !== "string") {
    errors.push(`${path}.outfitId must be a string`);
  }
  if (!isInteger(value.expressionId) || Number(value.expressionId) < 0 || Number(value.expressionId) > 7) {
    errors.push(`${path}.expressionId must be an integer from 0 to 7`);
  }

  if (!isRecord(value.parameters)) {
    errors.push(`${path}.parameters must be an object`);
  } else {
    for (const fieldName of ["affection", "desire", "submission", "initiative"] as const) {
      if (!isFiniteNumber(value.parameters[fieldName])) {
        errors.push(`${path}.parameters.${fieldName} must be finite`);
      }
    }
    for (const fieldName of ["affection", "desire", "submission"] as const) {
      const fieldValue = Number(value.parameters[fieldName]);
      if (
        fieldValue < RELATIONSHIP_VALUE_MIN ||
        fieldValue > RELATIONSHIP_VALUE_MAX
      ) {
        errors.push(
          `${path}.parameters.${fieldName} must be from ${RELATIONSHIP_VALUE_MIN} to ${RELATIONSHIP_VALUE_MAX}`,
        );
      }
    }
    if (!isRecord(value.parameters.development)) {
      errors.push(`${path}.parameters.development must be an object`);
    } else {
      for (const fieldName of ["b", "p", "a", "m"] as const) {
        if (!isFiniteNumber(value.parameters.development[fieldName])) {
          errors.push(`${path}.parameters.development.${fieldName} must be finite`);
        }
        if (Number(value.parameters.development[fieldName]) < 0 || Number(value.parameters.development[fieldName]) > 100) errors.push(`${path}.parameters.development.${fieldName} must be from 0 to 100`);
      }
    }
    if (Number(value.parameters.initiative) < 0 || Number(value.parameters.initiative) > 100) errors.push(`${path}.parameters.initiative must be from 0 to 100`);
    const gauges = value.parameters.trainingGauges;
    if (gauges !== undefined && (!isRecord(gauges) || (["a", "m"] as const).some(key =>
      !isFiniteNumber(gauges[key]) || Number(gauges[key]) < 0 || Number(gauges[key]) > 100))) {
      errors.push(`${path}.parameters.trainingGauges must contain A/M values from 0 to 100`);
    }
  }

  if (!isRecord(value.relationship)) {
    errors.push(`${path}.relationship must be an object`);
  } else {
    if (!ALLEGIANCES.has(String(value.relationship.allegiance))) {
      errors.push(`${path}.relationship.allegiance is invalid`);
    }
    validateBooleanFields(
      value.relationship,
      `${path}.relationship`,
      [
        "acquainted",
        "charmed",
        "charmPowerReduced",
        "playerBarrier",
        "rivalBarrier",
        "avoidsProtagonist",
        "awkwardWithProtagonist",
        "refusedApproach",
        "ignoredReversePickup",
        "resentsProtagonist",
        "hasBeenPlayerServant",
        "hasBeenRivalServant",
        "hasKissedProtagonist",
        "hasBeenIntimateWithProtagonist",
        "hasBeenAnallyIntimateWithProtagonist",
      ],
      errors,
    );
  }
  validateBooleanFields(
    value.activity,
    `${path}.activity`,
    ["sleeping", "awakeUntilScheduleRefresh", "inTrainingRoom"],
    errors,
  );
  validateBooleanFields(
    value.knowledge,
    `${path}.knowledge`,
    ["knowsTrial", "knowsProtagonistMagic", "knowsFavoritePlace"],
    errors,
  );
  validateBooleanFields(
    value.history,
    `${path}.history`,
    ["initiallyExperienced", "hasReachedPeakWithProtagonist", "privateItemAvailable"],
    errors,
  );

  if (!isRecord(value.daily)) {
    errors.push(`${path}.daily must be an object`);
  } else {
    validateBooleanFields(
      value.daily,
      `${path}.daily`,
      [
        "trained",
        "talked",
        "talkedInCurrentTimeBand",
        "busyRefusedSinceMapEntry",
        "dated",
        "discussedServantStatus",
        "ignoredApproach",
      ],
      errors,
    );
    if (!isRecord(value.daily.commandCounts)) {
      errors.push(`${path}.daily.commandCounts must be an object`);
    } else if (
      Object.values(value.daily.commandCounts).some(
        (count) => !isInteger(count) || Number(count) < 0,
      )
    ) {
      errors.push(`${path}.daily.commandCounts must contain non-negative integers`);
    }
  }
  validateProgressRecord(value.eventProgress, `${path}.eventProgress`, errors);
  return true;
}

export function validateGameState(value: unknown): string[] {
  const errors: string[] = [];
  if (!isRecord(value)) return ["gameState must be an object"];
  if (value.schemaVersion !== GAME_STATE_SCHEMA_VERSION) {
    errors.push(`schemaVersion must be ${GAME_STATE_SCHEMA_VERSION}`);
  }
  if (typeof value.playthroughId !== "string" || !value.playthroughId) {
    errors.push("playthroughId must be a non-empty string");
  }
  if (typeof value.createdAt !== "string" || Number.isNaN(Date.parse(value.createdAt))) {
    errors.push("createdAt must be an ISO date string");
  }

  if (!isRecord(value.protagonist)) {
    errors.push("protagonist must be an object");
  } else {
    if (typeof value.protagonist.name !== "string") errors.push("protagonist.name must be a string");
    if (value.protagonist.gender !== "female") errors.push("protagonist.gender must be female");
    if (!isInteger(value.protagonist.hotSpringTickets) || Number(value.protagonist.hotSpringTickets) < 0) errors.push("protagonist.hotSpringTickets must be a non-negative integer");
    for (const fieldName of ["currentMp", "maxMp", "totalMpSpent", "activityAxis", "coldAxis", "peakCount"] as const) {
      if (!isFiniteNumber(value.protagonist[fieldName])) {
        errors.push(`protagonist.${fieldName} must be finite`);
      }
    }
    if (!isInteger(value.protagonist.totalMpSpent) || Number(value.protagonist.totalMpSpent) < 0) {
      errors.push("protagonist.totalMpSpent must be a non-negative integer");
    }
    if (!isRecord(value.protagonist.appearance)) {
      errors.push("protagonist.appearance must be an object");
    } else {
      const appearance = value.protagonist.appearance;
      if (
        appearance.hairColor !== null &&
        !HAIR_COLORS.has(String(appearance.hairColor))
      ) errors.push("protagonist.appearance.hairColor is invalid");
      if (
        appearance.hairLength !== null &&
        !HAIR_LENGTHS.has(String(appearance.hairLength))
      ) errors.push("protagonist.appearance.hairLength is invalid");
      if (
        appearance.skinTone !== null &&
        !SKIN_TONES.has(String(appearance.skinTone))
      ) errors.push("protagonist.appearance.skinTone is invalid");
      const glasses = value.protagonist.appearance.wearsGlasses;
      if (glasses !== null && typeof glasses !== "boolean") {
        errors.push("protagonist.appearance.wearsGlasses must be boolean or null");
      }
    }
    if (!isRecord(value.protagonist.technique)) {
      errors.push("protagonist.technique must be an object");
    } else {
      for (const fieldName of ["p", "b", "a"] as const) {
        if (!isFiniteNumber(value.protagonist.technique[fieldName])) {
          errors.push(`protagonist.technique.${fieldName} must be finite`);
        }
      }
    }
  }

  if (!isRecord(value.world)) {
    errors.push("world must be an object");
  } else {
    if (typeof value.world.locationId !== "string") errors.push("world.locationId must be a string");
    if (value.world.locationPrivacy !== "public" && value.world.locationPrivacy !== "secluded") {
      errors.push("world.locationPrivacy must be public or secluded");
    }
    if (!["normal", "happy", "romantic", "desire", "sad", "awkward", "fear"].includes(String(value.world.atmosphere))) {
      errors.push("world.atmosphere must be a valid scene atmosphere");
    }
    for (const fieldName of ["totalTurns", "dailyRandom", "lastDailyRefreshDay", "singingVenueTurnsRemaining"] as const) {
      if (!isInteger(value.world[fieldName]) || Number(value.world[fieldName]) < 0) {
        errors.push(`world.${fieldName} must be a non-negative integer`);
      }
    }
    if (Number(value.world.dailyRandom) < 1 || Number(value.world.dailyRandom) > 100) {
      errors.push("world.dailyRandom must be from 1 to 100");
    }
    const roomCharacterId = value.world.trainingRoomCharacterId;
    if (typeof value.world.stayingAtInn !== "boolean") errors.push("world.stayingAtInn must be boolean");
    if (roomCharacterId !== null && !characterIds.includes(String(roomCharacterId))) {
      errors.push("world.trainingRoomCharacterId is invalid");
    }
    const searchCandidates = value.world.searchCandidateCharacterIds;
    if (
      !Array.isArray(searchCandidates) ||
      searchCandidates.length !== 4 ||
      searchCandidates.some((id) => id !== null && !characterIds.includes(String(id))) ||
      new Set(searchCandidates.filter((id) => id !== null).map(String)).size !==
        searchCandidates.filter((id) => id !== null).length
    ) {
      errors.push("world.searchCandidateCharacterIds is invalid");
    }
    const unlockedTeleportTargetIds = value.world.unlockedTeleportTargetIds;
    if (
      !Array.isArray(unlockedTeleportTargetIds) ||
      unlockedTeleportTargetIds.some((id) => !isTeleportTargetId(id)) ||
      new Set(unlockedTeleportTargetIds).size !== unlockedTeleportTargetIds.length
    ) {
      errors.push("world.unlockedTeleportTargetIds is invalid");
    }
  }

  if (!isRecord(value.characters)) {
    errors.push("characters must be an object");
  } else {
    const stateCharacterIds = Object.keys(value.characters).sort();
    if (stateCharacterIds.join(",") !== [...characterIds].sort().join(",")) {
      errors.push("characters must contain exactly Actor 03 through 46");
    }
    for (const characterId of characterIds) {
      validateCharacter(value.characters[characterId], characterId, errors);
    }
  }

  if (!isRecord(value.harem) || !Array.isArray(value.harem.rooms) || value.harem.rooms.length !== 9) {
    errors.push("harem.rooms must contain exactly 9 rooms");
  } else {
    value.harem.rooms.forEach((room, index) => {
      const path = `harem.rooms.${index}`;
      if (!isRecord(room)) {
        errors.push(`${path} must be an object`);
        return;
      }
      if (room.roomNumber !== index + 1) errors.push(`${path}.roomNumber is invalid`);
      if (room.characterId !== null && !characterIds.includes(String(room.characterId))) {
        errors.push(`${path}.characterId is invalid`);
      }
      if (!isFiniteNumber(room.heartbreak)) errors.push(`${path}.heartbreak must be finite`);
      if (typeof room.privateItemAvailable !== "boolean") errors.push(`${path}.privateItemAvailable must be boolean`);
    });
    const pending = value.harem.pendingDepartureCharacterId;
    if (pending !== null && !characterIds.includes(String(pending))) {
      errors.push("harem.pendingDepartureCharacterId is invalid");
    }
  }

  if (!isRecord(value.rival)) {
    errors.push("rival must be an object");
  } else {
    if (!PREFERRED_TYPES.has(String(value.rival.preferredProtagonistType))) errors.push("rival.preferredProtagonistType is invalid");
    if (!RIVAL_AGE_PREFERENCES.has(String(value.rival.agePreference))) errors.push("rival.agePreference is invalid");
    if (value.rival.targetCharacterId !== null && !characterIds.includes(String(value.rival.targetCharacterId))) errors.push("rival.targetCharacterId is invalid");
    if (!isFiniteNumber(value.rival.infatuation)) errors.push("rival.infatuation must be finite");
    if (!isFiniteNumber(value.rival.commitment)) errors.push("rival.commitment must be finite");
    if (!Array.isArray(value.rival.servantCharacterIds) || value.rival.servantCharacterIds.some((id) => !characterIds.includes(String(id)))) errors.push("rival.servantCharacterIds is invalid");
    if (!Array.isArray(value.rival.pendingReports)) {
      errors.push("rival.pendingReports must be an array");
    } else {
      value.rival.pendingReports.forEach((report, index) => {
        if (
          !isRecord(report) ||
          typeof report.id !== "string" ||
          typeof report.kind !== "string" ||
          typeof report.messageKey !== "string" ||
          (report.characterId !== null &&
            !characterIds.includes(String(report.characterId)))
        ) {
          errors.push(`rival.pendingReports.${index} is invalid`);
        }
      });
    }
    if (
      !Array.isArray(value.rival.pendingActionDue) ||
      value.rival.pendingActionDue.some(
        (due) =>
          !isRecord(due) ||
          (due.window !== "morning" && due.window !== "evening") ||
          !isInteger(due.turn) ||
          Number(due.turn) < 0,
      )
    ) {
      errors.push("rival.pendingActionDue is invalid");
    }
  }

  if (!isRecord(value.runRules) || value.runRules.servantGoal !== 9 || !isInteger(value.runRules.maximumEliminations) || Number(value.runRules.maximumEliminations) < 0) {
    errors.push("runRules is invalid");
  }
  if (!isRecord(value.storyProgress)) {
    errors.push("storyProgress must be an object");
  } else {
    validateProgressRecord(value.storyProgress.main, "storyProgress.main", errors);
    validateProgressRecord(value.storyProgress.worldEvents, "storyProgress.worldEvents", errors);
    if (!ENDING_STATES.has(String(value.storyProgress.ending))) errors.push("storyProgress.ending is invalid");
    if (value.storyProgress.endingTriggeredAtTurn !== null && (!isInteger(value.storyProgress.endingTriggeredAtTurn) || Number(value.storyProgress.endingTriggeredAtTurn) < 0)) errors.push("storyProgress.endingTriggeredAtTurn is invalid");
  }
  validateBooleanFields(value.dailyFlags, "dailyFlags", Object.keys(isRecord(value.dailyFlags) ? value.dailyFlags : {}), errors);
  return errors;
}

export function isGameState(value: unknown): value is GameState {
  return validateGameState(value).length === 0;
}

export function assertGameState(value: unknown): asserts value is GameState {
  const errors = validateGameState(value);
  if (errors.length > 0) {
    throw new Error(`対応していないセーブデータです：${errors[0]}`);
  }
}
