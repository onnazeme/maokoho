import type { CharacterFolders } from "../content/characters/characterProfileManifest.generated";
import type { GameState } from "./state";
import { getWorldClockFromState, type TimeBandId, type WorldClock } from "./time";

export type DateTimeReason = "available" | "tooEarly" | "tooLate"
  | "workSoon" | "working" | "schoolSoon" | "atSchool" | "trainingSoon" | "training";

type AvailabilityVariant = {
  deadline: TimeBandId;
  reasons: Partial<Record<TimeBandId, DateTimeReason>>;
};
type DateAvailabilityRule = {
  /** Inclusive, zero-based CE121 command range; [0,31] means generic rules only. */
  source: readonly [number, number];
  /** CE122 is recomputed, never stored as a character flag. */
  holidays: readonly WorldClock["weekdayId"][];
  ordinary: AvailabilityVariant;
  holiday?: AvailabilityVariant;
  progressOverride?: { flag: string; variant: AvailabilityVariant };
};

// CE121 starts with generic time restrictions, then applies the character's
// overrides. These declarations are common system data, not schedule/onDuty
// inference. All 44 branches were audited in phase7-date-core-source-audit.md.
const generic: AvailabilityVariant = { deadline: "21-24", reasons: {} };
const evening: AvailabilityVariant = { deadline: "00-06", reasons: { "18-21": "available" } };
const school: AvailabilityVariant = {
  deadline: "21-24",
  reasons: { "00-06": "schoolSoon", "06-09": "schoolSoon", "09-12": "atSchool", "12-15": "atSchool" },
};
const lateWork: AvailabilityVariant = {
  deadline: "00-06",
  reasons: { "00-06": "workSoon", "06-09": "workSoon", "09-12": "working", "12-15": "working", "15-18": "working", "18-21": "available" },
};
const night: AvailabilityVariant = {
  deadline: "06-09",
  reasons: { "00-06": "tooLate", "06-09": "tooEarly", "09-12": "tooEarly", "18-21": "available", "21-24": "available" },
};

export const dateAvailabilityRules = {
  "03": { source: [0, 31], holidays: [], ordinary: generic },
  "04": { source: [32, 61], holidays: ["wed", "fri"], holiday: generic, ordinary: {
    deadline: "21-24", reasons: { "00-06": "workSoon", "06-09": "workSoon", "09-12": "working", "12-15": "working", "15-18": "working", "18-21": "working" },
  } },
  "05": { source: [62, 69], holidays: [], ordinary: { deadline: "00-06", reasons: { "06-09": "tooEarly" } } },
  "06": { source: [70, 88], holidays: [], ordinary: {
    deadline: "21-24", reasons: { "00-06": "workSoon", "06-09": "working", "09-12": "working", "12-15": "working" },
  } },
  "07": { source: [89, 125], holidays: ["sun"], holiday: evening, ordinary: {
    deadline: "00-06", reasons: { "00-06": "workSoon", "06-09": "workSoon", "09-12": "working", "12-15": "working", "15-18": "working", "18-21": "working" },
  } },
  "08": { source: [126, 158], holidays: ["mon"], holiday: evening, ordinary: {
    deadline: "00-06", reasons: { "00-06": "workSoon", "06-09": "workSoon", "09-12": "working", "12-15": "working", "15-18": "working" },
  } },
  "09": { source: [159, 177], holidays: [], ordinary: {
    deadline: "21-24", reasons: { "00-06": "workSoon", "06-09": "working", "09-12": "working", "12-15": "working" },
  } },
  "10": { source: [178, 184], holidays: [], ordinary: { deadline: "21-24", reasons: { "06-09": "tooEarly" } } },
  "11": { source: [0, 31], holidays: [], ordinary: generic },
  "12": { source: [0, 31], holidays: [], ordinary: generic },
  "13": { source: [0, 31], holidays: [], ordinary: generic },
  "14": { source: [185, 206], holidays: [], ordinary: {
    deadline: "18-21", reasons: { "06-09": "tooEarly", "15-18": "workSoon" },
  }, progressOverride: { flag: "idolDebut", variant: {
    deadline: "15-18", reasons: { "06-09": "tooEarly", "12-15": "workSoon" },
  } } },
  "15": { source: [207, 230], holidays: [], ordinary: night },
  "16": { source: [231, 238], holidays: [], ordinary: { deadline: "18-21", reasons: { "15-18": "tooLate" } } },
  "17": { source: [239, 280], holidays: ["sun"], ordinary: {
    deadline: "00-06", reasons: { "00-06": "workSoon", "06-09": "workSoon", "09-12": "workSoon", "12-15": "working", "15-18": "working", "18-21": "available", "21-24": "tooLate" },
  }, holiday: { deadline: "15-18", reasons: { "06-09": "tooEarly", "18-21": "available", "21-24": "tooLate" } } },
  "18": { source: [281, 288], holidays: [], ordinary: evening },
  "19": { source: [289, 314], holidays: ["sat", "sun"], holiday: evening, ordinary: {
    deadline: "00-06", reasons: { "00-06": "workSoon", "06-09": "working", "09-12": "working", "12-15": "working", "15-18": "working", "18-21": "available", "21-24": "tooLate" },
  } },
  "20": { source: [315, 336], holidays: ["sat", "sun"], ordinary: school, holiday: generic },
  "21": { source: [337, 367], holidays: ["tue", "thu"], ordinary: lateWork, holiday: evening },
  "22": { source: [368, 398], holidays: ["wed", "sun"], ordinary: lateWork, holiday: evening },
  "23": { source: [0, 31], holidays: [], ordinary: generic },
  "24": { source: [399, 420], holidays: ["sat", "sun"], ordinary: school, holiday: generic },
  "25": { source: [421, 456], holidays: ["tue", "thu", "sat", "sun"], holiday: evening, ordinary: {
    deadline: "15-18", reasons: { "12-15": "workSoon", "15-18": "working", "18-21": "working" },
  } },
  "26": { source: [457, 489], holidays: ["mon"], holiday: generic, ordinary: {
    deadline: "15-18", reasons: { "09-12": "workSoon", "12-15": "workSoon", "15-18": "working", "18-21": "working" },
  } },
  "27": { source: [490, 497], holidays: [], ordinary: evening },
  "28": { source: [498, 509], holidays: [], ordinary: { deadline: "00-06", reasons: { "06-09": "tooEarly", "18-21": "available" } } },
  "29": { source: [510, 540], holidays: ["sat", "sun"], ordinary: lateWork, holiday: evening },
  "30": { source: [541, 571], holidays: ["wed"], holiday: evening, ordinary: {
    deadline: "00-06", reasons: { "00-06": "workSoon", "06-09": "working", "09-12": "working", "12-15": "working", "15-18": "working", "18-21": "available" },
  } },
  "31": { source: [572, 593], holidays: ["sat", "sun"], ordinary: school, holiday: generic },
  "32": { source: [594, 616], holidays: ["thu"], holiday: evening, ordinary: {
    deadline: "00-06", reasons: { "09-12": "workSoon", "12-15": "working", "15-18": "working", "18-21": "available" },
  } },
  "33": { source: [617, 624], holidays: [], ordinary: evening },
  "34": { source: [625, 655], holidays: ["sun"], ordinary: lateWork, holiday: evening },
  "35": { source: [656, 663], holidays: [], ordinary: { deadline: "18-21", reasons: { "15-18": "tooLate" } } },
  "36": { source: [664, 686], holidays: ["sat", "sun"], holiday: evening, ordinary: {
    deadline: "00-06", reasons: { "00-06": "workSoon", "06-09": "working", "09-12": "working", "18-21": "available" },
  } },
  "37": { source: [687, 709], holidays: ["sat", "sun"], holiday: evening, ordinary: {
    deadline: "00-06", reasons: { "00-06": "workSoon", "06-09": "workSoon", "09-12": "working", "18-21": "available" },
  } },
  "38": { source: [710, 731], holidays: ["sat", "sun"], ordinary: school, holiday: generic },
  "39": { source: [732, 755], holidays: [], ordinary: night },
  "40": { source: [756, 779], holidays: [], ordinary: night },
  "41": { source: [780, 803], holidays: [], ordinary: night },
  "42": { source: [804, 823], holidays: [], ordinary: {
    deadline: "18-21", reasons: { "00-06": "workSoon", "06-09": "working", "09-12": "working", "15-18": "tooLate" },
  } },
  "43": { source: [0, 31], holidays: [], ordinary: generic },
  "44": { source: [0, 31], holidays: [], ordinary: generic },
  // CE122 gives holidays, but CE121 deliberately has no S55 guard here.
  "45": { source: [824, 847], holidays: ["tue", "thu", "sat"], ordinary: {
    deadline: "00-06", reasons: { "00-06": "trainingSoon", "06-09": "trainingSoon", "09-12": "training", "12-15": "training", "18-21": "available" },
  } },
  "46": { source: [848, 880], holidays: ["sun"], ordinary: {
    deadline: "00-06", reasons: { "00-06": "workSoon", "06-09": "workSoon", "09-12": "working", "12-15": "working", "18-21": "available" },
  }, holiday: { deadline: "00-06", reasons: { "06-09": "tooEarly", "18-21": "available" } } },
} as const satisfies Record<keyof typeof CharacterFolders, DateAvailabilityRule>;

/** CE121 result captured at the caller's turn, before CE59 advances time. */
export interface DateAvailabilitySnapshot {
  readonly characterId: string;
  readonly evaluatedAtTurn: number;
  readonly reason: DateTimeReason;
  readonly deadlineTimeBand: TimeBandId;
  readonly isHoliday: boolean;
}

function ruleFor(characterId: string): DateAvailabilityRule {
  const rule = (dateAvailabilityRules as Readonly<Record<string, DateAvailabilityRule>>)[characterId];
  if (!rule) throw new Error(`Missing CE121/122 date availability for ${characterId}`);
  return rule;
}

export function isCharacterHoliday(characterId: string, weekdayId: WorldClock["weekdayId"]): boolean {
  return ruleFor(characterId).holidays.includes(weekdayId);
}

/** Time eligibility only: no affection, Charm, duty, singing-venue or RNG layer. */
export function resolveDateAvailability(gameState: GameState, characterId: string): DateAvailabilitySnapshot {
  const character = gameState.characters[characterId];
  if (!character) throw new Error(`Unknown date character ${characterId}`);
  const rule = ruleFor(characterId);
  const clock = getWorldClockFromState(gameState);
  const isHoliday = isCharacterHoliday(characterId, clock.weekdayId);
  const variant = rule.progressOverride && character.eventProgress[rule.progressOverride.flag] === true
    ? rule.progressOverride.variant
    : isHoliday && rule.holiday ? rule.holiday : rule.ordinary;
  const genericReason: DateTimeReason = clock.timeBand === "00-06"
    ? clock.hour >= 4 ? "tooEarly" : "tooLate"
    : clock.timeBand === "18-21" || clock.timeBand === "21-24" ? "tooLate" : "available";
  return {
    characterId,
    evaluatedAtTurn: gameState.world.totalTurns,
    reason: variant.reasons[clock.timeBand] ?? genericReason,
    deadlineTimeBand: variant.deadline,
    isHoliday,
  };
}
