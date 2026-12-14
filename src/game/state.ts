import { characterCatalog, characterIds } from "./characterCatalog";
import { getWorldClock } from "./time";
import { DEFAULT_PROTAGONIST_NAME } from "../config/gameDefaults";
import { defaultProtagonistAddress } from "./protagonistAddress";
import type { Atmosphere } from "./locations";
import type { TeleportTargetId } from "./teleportTargets";

export const GAME_STATE_SCHEMA_VERSION = 21;
export const MINUTES_PER_TURN = 15;
export const RELATIONSHIP_VALUE_MIN = -100;
export const RELATIONSHIP_VALUE_MAX = 100;
export const LEGACY_RELATIONSHIP_ZERO = 101;

/** Author-approved web bound (2026-09-06), intentionally stricter than MV's engine maxima. */
export function clampDevelopmentValue(value: number) {
  return Math.max(0, Math.min(100, value));
}

export function normalizeDevelopmentParameters(parameters: CharacterParameters): CharacterParameters {
  return {
    ...parameters,
    initiative: clampDevelopmentValue(parameters.initiative),
    development: {
      a: clampDevelopmentValue(parameters.development.a),
      m: clampDevelopmentValue(parameters.development.m),
      p: clampDevelopmentValue(parameters.development.p),
      b: clampDevelopmentValue(parameters.development.b),
    },
  };
}

export type KinkType = "N" | "B" | "A" | "M" | "S";
export type PreferredProtagonistType =
  | "dom"
  | "bright"
  | "cool"
  | "gentle";
export type CharacterMood =
  | "normal"
  | "happy"
  | "sad"
  | "fear"
  | "displeased"
  | "fluttered"
  | "erotic";
export type ExpressionId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type CharacterAllegiance = "independent" | "player" | "rival";
export type CharacterExistence = "present" | "eliminated";
export type EndingState = "ongoing" | "playerVictory" | "rivalVictory";
export type RivalAgePreference = "mature" | "young" | "neutral";
export type ProgressValue = boolean | number | string;

export interface CharacterParameters {
  affection: number;
  desire: number;
  submission: number;
  initiative: number;
  development: {
    b: number;
    p: number;
    a: number;
    m: number;
  };
  /** Current A/M development gauges, normalized from RPG Maker HP/MP. Older saves use their development values. */
  trainingGauges?: { a: number; m: number };
}

export interface CharacterRelationshipState {
  allegiance: CharacterAllegiance;
  acquainted: boolean;
  charmed: boolean;
  charmPowerReduced: boolean;
  playerBarrier: boolean;
  rivalBarrier: boolean;
  avoidsProtagonist: boolean;
  /** CE115 / Actor State 43: contact remains awkward after the triggering event. */
  awkwardWithProtagonist: boolean;
  refusedApproach: boolean;
  /** CE 11 / Actor State 9: the protagonist ignored this character's reverse pickup. */
  ignoredReversePickup: boolean;
  resentsProtagonist: boolean;
  hasBeenPlayerServant: boolean;
  hasBeenRivalServant: boolean;
  hasKissedProtagonist: boolean;
  hasBeenIntimateWithProtagonist: boolean;
  hasBeenAnallyIntimateWithProtagonist: boolean;
}

export interface CharacterActivityState {
  sleeping: boolean;
  /** CE2 State31 removal for servants; reset by a map/schedule refresh. */
  awakeUntilScheduleRefresh: boolean;
  inTrainingRoom: boolean;
}

export interface CharacterDailyState {
  trained: boolean;
  talked: boolean;
  talkedInCurrentTimeBand: boolean;
  /** CE15 busy-refusal latch; cleared whenever the protagonist enters a map. */
  busyRefusedSinceMapEntry: boolean;
  dated: boolean;
  discussedServantStatus: boolean;
  ignoredApproach: boolean;
  commandCounts: Record<string, number>;
}

export interface CharacterKnowledgeState {
  knowsTrial: boolean;
  knowsProtagonistMagic: boolean;
  knowsFavoritePlace: boolean;
}

export interface CharacterHistoryState {
  initiallyExperienced: boolean;
  hasReachedPeakWithProtagonist: boolean;
  privateItemAvailable: boolean;
}

export interface CharacterRuntimeState {
  characterId: string;
  protagonistAddress: string;
  existence: CharacterExistence;
  parameters: CharacterParameters;
  kinkType: KinkType;
  preferredProtagonistType: PreferredProtagonistType;
  mood: CharacterMood;
  relationship: CharacterRelationshipState;
  activity: CharacterActivityState;
  daily: CharacterDailyState;
  knowledge: CharacterKnowledgeState;
  history: CharacterHistoryState;
  eventProgress: Record<string, ProgressValue>;
  outfitId: string;
  expressionId: ExpressionId;
}

export type HairColorId =
  | "black"
  | "brown"
  | "blonde"
  | "silver"
  | "purple"
  | "blue"
  | "red"
  | "green"
  | "pink";
export type HairLengthId = "long" | "medium" | "short";
export type SkinToneId = "light" | "medium" | "dark";

export interface ProtagonistAppearance {
  hairColor: HairColorId | null;
  hairLength: HairLengthId | null;
  skinTone: SkinToneId | null;
  wearsGlasses: boolean | null;
}

export interface ProtagonistState {
  name: string;
  gender: "female";
  appearance: ProtagonistAppearance;
  currentMp: number;
  maxMp: number;
  /** Legacy V84: permanent cumulative MP expenditure for this playthrough. */
  totalMpSpent: number;
  /** Item20, a shared admission resource; purchase/award entrances are migrated separately. */
  hotSpringTickets: number;
  activityAxis: number;
  coldAxis: number;
  peakCount: number;
  technique: {
    p: number;
    b: number;
    a: number;
  };
}

export interface WorldState {
  /** Last committed CE22 scene atmosphere; participates in the next transition. */
  atmosphere: Atmosphere;
  locationId: string;
  /** A secluded use shares the stable location ID rather than creating a new map. */
  locationPrivacy: "public" | "secluded";
  totalTurns: number;
  dailyRandom: number;
  /** Legacy S53, shared by inn facilities; not inferred from being inside an inn. */
  stayingAtInn: boolean;
  lastDailyRefreshDay: number;
  singingVenueTurnsRemaining: number;
  trainingRoomCharacterId: string | null;
  /** CE139: the one shared, most-recent-first four-slot search queue. */
  searchCandidateCharacterIds: Array<string | null>;
  /** CE133 S84-S105 expressed as stable destination IDs. */
  unlockedTeleportTargetIds: TeleportTargetId[];
}

export interface HaremRoomState {
  roomNumber: number;
  characterId: string | null;
  heartbreak: number;
  privateItemAvailable: boolean;
}

export interface HaremState {
  rooms: HaremRoomState[];
  pendingDepartureCharacterId: string | null;
}

export interface RivalReport {
  id: string;
  kind: string;
  characterId: string | null;
  messageKey: string;
}

export type RivalActionWindow = "morning" | "evening";

export interface RivalActionDue {
  window: RivalActionWindow;
  turn: number;
}

export interface RivalState {
  preferredProtagonistType: PreferredProtagonistType;
  agePreference: RivalAgePreference;
  targetCharacterId: string | null;
  infatuation: number;
  commitment: number;
  servantCharacterIds: string[];
  pendingReports: RivalReport[];
  /** Phase 4 records CE 67 trigger points; Phase 9 resolves their outcomes. */
  pendingActionDue: RivalActionDue[];
}

export interface StoryProgressState {
  main: Record<string, ProgressValue>;
  worldEvents: Record<string, ProgressValue>;
  ending: EndingState;
  endingTriggeredAtTurn: number | null;
}

export interface RunRulesState {
  maximumEliminations: number;
  servantGoal: 9;
}

export interface GameState {
  schemaVersion: typeof GAME_STATE_SCHEMA_VERSION;
  playthroughId: string;
  createdAt: string;
  protagonist: ProtagonistState;
  world: WorldState;
  characters: Record<string, CharacterRuntimeState>;
  harem: HaremState;
  rival: RivalState;
  runRules: RunRulesState;
  storyProgress: StoryProgressState;
  dailyFlags: Record<string, boolean>;
}

export interface RandomSource {
  nextIntInclusive(minimum: number, maximum: number): number;
}

export interface NewGameOptions {
  protagonistName?: string;
  appearance?: Partial<ProtagonistAppearance>;
  now?: Date;
  playthroughId?: string;
  random?: RandomSource;
}

export const systemRandom: RandomSource = {
  nextIntInclusive(minimum, maximum) {
    const range = maximum - minimum + 1;
    if (!Number.isInteger(minimum) || !Number.isInteger(maximum) || range <= 0) {
      throw new Error("Invalid random integer range.");
    }

    if (globalThis.crypto?.getRandomValues) {
      const maximumAccepted = Math.floor(0x1_0000_0000 / range) * range;
      const buffer = new Uint32Array(1);
      do {
        globalThis.crypto.getRandomValues(buffer);
      } while (buffer[0] >= maximumAccepted);
      return minimum + (buffer[0] % range);
    }

    return minimum + Math.floor(Math.random() * range);
  },
};

function createPlaythroughId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}-${systemRandom
    .nextIntInclusive(0, 0xffff_ffff)
    .toString(36)}`;
}

function resolveKink(roll: number): {
  kinkType: KinkType;
  development: CharacterParameters["development"];
  initiative: number;
} {
  if (roll <= 25) {
    return {
      kinkType: "N",
      development: { p: 60, b: 30, a: 10, m: 0 },
      initiative: 40,
    };
  }
  if (roll <= 45) {
    return {
      kinkType: "B",
      development: { p: 50, b: 50, a: 20, m: 20 },
      initiative: 30,
    };
  }
  if (roll <= 65) {
    return {
      kinkType: "A",
      development: { p: 40, b: 20, a: 50, m: 30 },
      initiative: 25,
    };
  }
  if (roll <= 80) {
    return {
      kinkType: "M",
      development: { p: 30, b: 30, a: 40, m: 60 },
      initiative: 20,
    };
  }
  return {
    kinkType: "S",
    development: {
      p: 60,
      b: roll % 2 === 0 ? 30 : 0,
      a: roll % 2 === 0 ? 0 : 30,
      m: 0,
    },
    initiative: 50,
  };
}

function resolvePreferredType(roll: number): PreferredProtagonistType {
  if (roll <= 25) return "dom";
  if (roll <= 50) return "cool";
  if (roll <= 75) return "bright";
  return "gentle";
}

function resolveRivalAgePreference(roll: number): RivalAgePreference {
  if (roll <= 3) return "mature";
  if (roll <= 6) return "young";
  return "neutral";
}

function createCharacterState(
  characterId: string,
  protagonistName: string,
  random: RandomSource,
): CharacterRuntimeState {
  const definition = characterCatalog[characterId];
  const kink = resolveKink(random.nextIntInclusive(1, 100));

  return {
    characterId,
    protagonistAddress: defaultProtagonistAddress(characterId, protagonistName),
    existence: "present",
    parameters: {
      affection: 0,
      desire: 0,
      submission: 0,
      initiative: kink.initiative,
      development: kink.development,
    },
    kinkType: kink.kinkType,
    preferredProtagonistType: resolvePreferredType(
      random.nextIntInclusive(1, 100),
    ),
    mood: "normal",
    relationship: {
      allegiance: "independent",
      acquainted: false,
      charmed: false,
      charmPowerReduced: false,
      playerBarrier: false,
      rivalBarrier: false,
      avoidsProtagonist: false,
      awkwardWithProtagonist: false,
      refusedApproach: false,
      ignoredReversePickup: false,
      resentsProtagonist: false,
      hasBeenPlayerServant: false,
      hasBeenRivalServant: false,
      hasKissedProtagonist: false,
      hasBeenIntimateWithProtagonist: false,
      hasBeenAnallyIntimateWithProtagonist: false,
    },
    activity: {
      sleeping: false,
      awakeUntilScheduleRefresh: false,
      inTrainingRoom: false,
    },
    daily: {
      trained: false,
      talked: false,
      talkedInCurrentTimeBand: false,
      busyRefusedSinceMapEntry: false,
      dated: false,
      discussedServantStatus: false,
      ignoredApproach: false,
      commandCounts: {},
    },
    knowledge: {
      knowsTrial: false,
      knowsProtagonistMagic: definition.initiallyKnowsProtagonistMagic,
      knowsFavoritePlace: false,
    },
    history: {
      initiallyExperienced: definition.initiallyExperienced,
      hasReachedPeakWithProtagonist: false,
      privateItemAvailable: false,
    },
    eventProgress: {},
    outfitId: "0",
    expressionId: 0,
  };
}

export function createInitialGameState(options: NewGameOptions = {}): GameState {
  const random = options.random ?? systemRandom;
  const now = options.now ?? new Date();
  const protagonistName = options.protagonistName?.trim() || DEFAULT_PROTAGONIST_NAME;
  const characters = Object.fromEntries(
    characterIds.map((characterId) => [
      characterId,
      createCharacterState(characterId, protagonistName, random),
    ]),
  );

  return {
    schemaVersion: GAME_STATE_SCHEMA_VERSION,
    playthroughId: options.playthroughId ?? createPlaythroughId(),
    createdAt: now.toISOString(),
    protagonist: {
      name: protagonistName,
      gender: "female",
      hotSpringTickets: 0,
      appearance: {
        hairColor: options.appearance?.hairColor ?? null,
        hairLength: options.appearance?.hairLength ?? null,
        skinTone: options.appearance?.skinTone ?? null,
        wearsGlasses: options.appearance?.wearsGlasses ?? null,
      },
      currentMp: 100,
      maxMp: 100,
      totalMpSpent: 0,
      activityAxis: 0,
      coldAxis: 0,
      peakCount: 0,
      technique: { p: 100, b: 100, a: 100 },
    },
    world: {
      atmosphere: "normal",
      locationId: "castleFront",
      locationPrivacy: "public",
      totalTurns: 48,
      dailyRandom: random.nextIntInclusive(1, 100),
      stayingAtInn: false,
      lastDailyRefreshDay: 1,
      singingVenueTurnsRemaining: 0,
      trainingRoomCharacterId: null,
      searchCandidateCharacterIds: [null, null, null, null],
      unlockedTeleportTargetIds: [],
    },
    characters,
    harem: {
      rooms: Array.from({ length: 9 }, (_, index) => ({
        roomNumber: index + 1,
        characterId: null,
        heartbreak: 0,
        privateItemAvailable: false,
      })),
      pendingDepartureCharacterId: null,
    },
    rival: {
      preferredProtagonistType: resolvePreferredType(
        random.nextIntInclusive(1, 4) * 25,
      ),
      agePreference: resolveRivalAgePreference(random.nextIntInclusive(1, 10)),
      targetCharacterId: null,
      infatuation: 0,
      commitment: 0,
      servantCharacterIds: [],
      pendingReports: [],
      pendingActionDue: [],
    },
    runRules: {
      maximumEliminations: 30,
      servantGoal: 9,
    },
    storyProgress: {
      main: {},
      worldEvents: {},
      ending: "ongoing",
      endingTriggeredAtTurn: null,
    },
    dailyFlags: {},
  };
}

export function getTotalMinutes(gameState: GameState) {
  return gameState.world.totalTurns * MINUTES_PER_TURN;
}

export function clampRelationshipValue(value: number) {
  return Math.max(
    RELATIONSHIP_VALUE_MIN,
    Math.min(RELATIONSHIP_VALUE_MAX, value),
  );
}

export function fromLegacyRelationshipValue(legacyValue: number) {
  return clampRelationshipValue(legacyValue - LEGACY_RELATIONSHIP_ZERO);
}

export function toLegacyRelationshipValue(value: number) {
  return clampRelationshipValue(value) + LEGACY_RELATIONSHIP_ZERO;
}

export function applyRelationshipDelta(currentValue: number, delta: number) {
  return clampRelationshipValue(currentValue + delta);
}

function applyTimeBandEffects(
  gameState: GameState,
  timeBand: ReturnType<typeof getWorldClock>["timeBand"],
  boundaryTurn: number,
  random: RandomSource,
  activeCharacterIds: ReadonlySet<string>,
) {
  const characters = Object.fromEntries(
    Object.entries(gameState.characters).map(([characterId, character]) => {
      const protectedFromMorningReset = activeCharacterIds.has(characterId);
      let nextCharacter = {
        ...character,
        activity: { ...character.activity, awakeUntilScheduleRefresh: false },
        daily: {
          ...character.daily,
          talkedInCurrentTimeBand: false,
          commandCounts: {},
        },
      };

      if (timeBand === "06-09") {
        nextCharacter = {
          ...nextCharacter,
          // CE23 commands 41–51: V9/V33 keep moods; fear is never cleared here.
          mood: protectedFromMorningReset || character.mood === "fear" ? character.mood : "normal",
          relationship: {
            ...nextCharacter.relationship,
            charmed: false,
            charmPowerReduced: false,
          },
        };
      } else if (
        timeBand === "09-12" ||
        timeBand === "12-15" ||
        timeBand === "15-18"
      ) {
        const { charmed, charmPowerReduced } = nextCharacter.relationship;
        if (charmed && !charmPowerReduced) {
          nextCharacter = {
            ...nextCharacter,
            relationship: { ...nextCharacter.relationship, charmPowerReduced: true },
          };
        } else if (charmed && charmPowerReduced) {
          nextCharacter = {
            ...nextCharacter,
            relationship: {
              ...nextCharacter.relationship,
              charmed: false,
              charmPowerReduced: false,
            },
          };
        }
      }

      return [characterId, nextCharacter];
    }),
  );
  const rivalWindow: RivalActionWindow | null =
    timeBand === "06-09"
      ? "morning"
      : timeBand === "18-21"
        ? "evening"
        : null;
  const pendingActionDue =
    rivalWindow && !gameState.rival.pendingActionDue.some((due) => due.turn === boundaryTurn)
      ? [...gameState.rival.pendingActionDue, { window: rivalWindow, turn: boundaryTurn }]
      : gameState.rival.pendingActionDue;
  const pendingDepartureCharacterId =
    timeBand === "06-09" && !gameState.harem.pendingDepartureCharacterId
      ? gameState.harem.rooms.find(
          (room) =>
            room.characterId !== null &&
            room.heartbreak >= 7 &&
            random.nextIntInclusive(1, 50) <= room.heartbreak,
        )?.characterId ?? null
      : gameState.harem.pendingDepartureCharacterId;

  return {
    ...gameState,
    characters,
    harem: {
      ...gameState.harem,
      pendingDepartureCharacterId,
    },
    rival: {
      ...gameState.rival,
      pendingActionDue,
    },
  };
}

function applyDailyReset(
  gameState: GameState,
  nextTurns: number,
  random: RandomSource,
): GameState {
  const nextClock = getWorldClock(nextTurns);
  const characters = Object.fromEntries(
    Object.entries(gameState.characters).map(([characterId, character]) => [
      characterId,
      {
        ...character,
        parameters: {
          ...character.parameters,
          affection:
            character.existence !== "eliminated" &&
            !character.daily.talked &&
            character.relationship.acquainted &&
            character.parameters.affection >= 50
            ? applyRelationshipDelta(character.parameters.affection, -3)
            : character.parameters.affection,
          desire:
            character.existence !== "eliminated" &&
            !character.daily.talked &&
            character.relationship.acquainted &&
            character.parameters.affection >= 50
            ? Math.max(0, character.parameters.desire - 3)
            : character.parameters.desire,
          submission:
            character.existence !== "eliminated" &&
            !character.daily.talked &&
            character.relationship.acquainted &&
            character.parameters.affection >= 50
            ? Math.max(0, character.parameters.submission - 3)
            : character.parameters.submission,
        },
        daily: {
          ...character.daily,
          trained: false,
          talked: false,
          talkedInCurrentTimeBand: false,
          busyRefusedSinceMapEntry: false,
          dated: false,
          discussedServantStatus: false,
          ignoredApproach: false,
          commandCounts: {},
        },
      },
    ]),
  );
  const rooms = gameState.harem.rooms.map((room) => {
    if (!room.characterId) return room;
    const member = gameState.characters[room.characterId];
    if (!member || member.daily.talked) return room;
    return { ...room, heartbreak: room.heartbreak + 1 };
  });
  return {
    ...gameState,
    characters,
    harem: { ...gameState.harem, rooms },
    dailyFlags: {},
    world: {
      ...gameState.world,
      lastDailyRefreshDay: nextClock.day,
      dailyRandom: random.nextIntInclusive(1, 100),
    },
  };
}

/** CE15: the repeated busy-refusal latch is local to the current map entry. */
export function clearCharacterMapEntryFlags(gameState: GameState): GameState {
  return {
    ...gameState,
    characters: Object.fromEntries(
      Object.entries(gameState.characters).map(([characterId, character]) => [
        characterId,
        {
          ...character,
          activity: { ...character.activity, awakeUntilScheduleRefresh: false },
          daily: {
            ...character.daily,
            busyRefusedSinceMapEntry: false,
          },
        },
      ]),
    ),
  };
}

function applyTimeSideEffects(
  gameState: GameState,
  previousTurns: number,
  nextTurns: number,
  random: RandomSource,
  activeCharacterIds: ReadonlySet<string>,
) {
  let next = gameState;
  const firstNextTurn = previousTurns + 1;
  for (let turn = firstNextTurn; turn <= nextTurns; turn += 1) {
    const previousClock = getWorldClock(turn - 1);
    const nextClock = getWorldClock(turn);
    if (previousClock.day !== nextClock.day) {
      next = applyDailyReset(next, turn, random);
    }
    if (previousClock.timeBand !== nextClock.timeBand) {
      next = applyTimeBandEffects(next, nextClock.timeBand, turn, random, activeCharacterIds);
    }
  }
  return next;
}

export function advanceWorldTurns(
  gameState: GameState,
  turns: number,
  random: RandomSource = systemRandom,
  activeCharacterIds: string | readonly string[] = [],
): GameState {
  if (!Number.isInteger(turns) || turns < 0) {
    throw new Error("進行ターン数は0以上の整数で指定してください。");
  }
  const nextTurns = gameState.world.totalTurns + turns;
  const advanced = {
    ...gameState,
    world: {
      ...gameState.world,
      totalTurns: nextTurns,
    },
  };
  const protectedCharacterIds = new Set(
    typeof activeCharacterIds === "string" ? [activeCharacterIds] : activeCharacterIds,
  );
  return applyTimeSideEffects(
    advanced,
    gameState.world.totalTurns,
    nextTurns,
    random,
    protectedCharacterIds,
  );
}

/** Phase 5 uses this when the player contacts a pending-departure servant. */
export function cancelPendingHaremDepartureForCharacter(
  gameState: GameState,
  characterId: string,
): GameState {
  if (gameState.harem.pendingDepartureCharacterId !== characterId) return gameState;
  return {
    ...gameState,
    harem: { ...gameState.harem, pendingDepartureCharacterId: null },
  };
}
