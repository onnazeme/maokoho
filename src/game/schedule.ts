import type {
  CharacterAllegiance,
  GameState,
  ProgressValue,
} from "./state";
import type { TimeBandId, WorldClock } from "./time";
import { residenceHomeId } from "./residenceRooms";

export const scheduleTimeBands: readonly TimeBandId[] = [
  "06-09",
  "09-12",
  "12-15",
  "15-18",
  "18-21",
  "21-24",
  "00-06",
];

export interface LegacyPresenceSource {
  mapId: number;
  eventId: number;
  note?: string;
}

export interface PresenceStatusDefinition {
  key: string;
  japanese: string;
  sourceNote: string;
}

export interface ScheduleLocationSlot {
  locationId: string;
  source: LegacyPresenceSource;
  status: PresenceStatusDefinition;
  /** Character portrait/outfit variant while this schedule slot is active. */
  outfitId?: string;
  /** True only while the character is actually on duty; this is independent of their outfit. */
  onDuty?: boolean;
  /** Legacy State 31: a schedule fact, never inferred from the display text. */
  sleeping?: boolean;
  /** Common CE60 departure branch used when this slot starts. */
  arrivalReason?: "otherDestination" | "returnHome" | "goOut" | "work" | "sleep" | "school";
  /** Marks the character's own home without comparing character IDs in dialogue flow. */
  isHome?: boolean;
  /** Defaults to independent only, matching legacy State 2/3 checks. */
  allowedAllegiances?: readonly CharacterAllegiance[];
  /** Legacy State 15 removed the character from this map when true. */
  hiddenWhenAvoiding?: boolean;
}

export type ScheduleSlots = Readonly<Record<TimeBandId, ScheduleLocationSlot | null>>;

export type ScheduleCondition =
  | { kind: "weekday"; weekdays: readonly WorldClock["weekdayId"][] }
  | { kind: "allegiance"; values: readonly CharacterAllegiance[] }
  | {
      kind: "characterProgress";
      key: string;
      equals: ProgressValue;
    }
  | { kind: "worldProgress"; key: string; equals: ProgressValue }
  | { kind: "all"; conditions: readonly ScheduleCondition[] };

export interface ScheduleOverride {
  id: string;
  priority: number;
  when: ScheduleCondition;
  slots: Partial<ScheduleSlots>;
  sourceNote: string;
}

export interface CharacterScheduleDefinition {
  characterId: string;
  sourceNote: string;
  /** Legacy map IDs treated as familiar in CE132 place talk. */
  familiarSourceMapIds?: readonly number[];
  base: ScheduleSlots;
  overrides?: readonly ScheduleOverride[];
}

export function isScheduleHomeLocation(
  definition: CharacterScheduleDefinition | undefined,
  locationId: string | undefined,
) {
  if (!definition || !locationId) return false;
  const slots = [
    ...Object.values(definition.base),
    ...(definition.overrides ?? []).flatMap((override) => Object.values(override.slots)),
  ];
  const homeId = residenceHomeId(locationId);
  return slots.some((slot) => slot?.isHome === true && residenceHomeId(slot.locationId) === homeId);
}

export function isScheduleFamiliarMap(
  definition: CharacterScheduleDefinition | undefined,
  sourceMapId: number | undefined,
) {
  return sourceMapId !== undefined && definition?.familiarSourceMapIds?.includes(sourceMapId) === true;
}

export type CharacterPlacement =
  | {
      kind: "location";
      characterId: string;
      locationId: string;
      status: PresenceStatusDefinition;
      source: LegacyPresenceSource;
      outfitId: string;
      onDuty: boolean;
      sleeping: boolean;
    }
  | { kind: "playerHarem"; characterId: string }
  | { kind: "rivalHarem"; characterId: string }
  | { kind: "trainingRoom"; characterId: string }
  | { kind: "dating"; characterId: string }
  | { kind: "privateInteraction"; characterId: string };

export interface CharacterPresenceContext {
  dateCompanionCharacterId?: string | null;
  /** CE57 via S68: the active date companion is the current contact target. */
  dateConversationCharacterId?: string | null;
  privateInteractionCharacterId?: string | null;
}

const allAllegiances: readonly CharacterAllegiance[] = [
  "independent",
  "player",
  "rival",
];

const everyWeekday: readonly WorldClock["weekdayId"][] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const workWeek: readonly WorldClock["weekdayId"][] = ["mon", "tue", "wed", "thu", "fri"];
const mondayToSaturday: readonly WorldClock["weekdayId"][] = ["mon", "tue", "wed", "thu", "fri", "sat"];

function haremRuleMatches(clock: WorldClock, weekdays: readonly WorldClock["weekdayId"][], bands: readonly TimeBandId[]) {
  return weekdays.includes(clock.weekdayId) && bands.includes(clock.timeBand);
}

/** CE141 audited differences from inferring harem-room presence from schedule slots. */
export function resolveHaremRoomOverride(characterId: string, clock: WorldClock): boolean | null {
  const on = (days: readonly WorldClock["weekdayId"][], bands: readonly TimeBandId[]) => haremRuleMatches(clock, days, bands);
  switch (characterId) {
    case "05": return on(everyWeekday, ["12-15", "15-18", "18-21"]) ? true : null;
    case "08": return on(["mon"], ["18-21"]) ? true : null;
    case "12": return on(["tue", "wed", "thu", "fri", "sat", "sun"], ["15-18"]) ? false : null;
    case "16": return on(everyWeekday, ["12-15", "15-18"]) ? false : null;
    case "17":
      if (on(["sun"], ["21-24"])) return true;
      return on(mondayToSaturday, ["18-21"]) || on(["sun"], ["12-15", "15-18", "18-21"]) ? false : null;
    case "18": return on(everyWeekday, ["18-21"]) ? false : null;
    case "19": return on(["sat", "sun"], ["18-21"]) ? false : null;
    case "20": return on(workWeek, ["06-09", "15-18"]) || on(["sat", "sun"], ["06-09", "09-12", "12-15", "15-18"]) ? false : null;
    case "22": return on(["mon", "tue", "thu", "fri", "sat"], ["18-21"]) ? false : null;
    case "23": return on(["mon"], ["06-09", "00-06"]) || on(["sun"], ["18-21", "21-24"]) ? false : null;
    case "25": return on(["tue", "thu", "sat", "sun"], ["18-21", "21-24"]) ? false : null;
    case "30": return on(["mon", "tue", "thu", "fri", "sat", "sun"], ["06-09"]) || on(["wed"], ["06-09", "18-21"]) ? true : null;
    case "31": return on(everyWeekday, ["09-12", "12-15", "15-18"]) ? false : null;
    case "32": return on(["thu"], ["15-18"]) ? false : null;
    case "33": return on(everyWeekday, ["09-12", "12-15", "15-18", "18-21"]) ? false : null;
    case "34":
      if (on(["sun"], ["06-09"])) return true;
      return on(mondayToSaturday, ["06-09", "15-18", "21-24"]) || on(["sun"], ["09-12", "21-24"]) ? false : null;
    case "35": return on(everyWeekday, ["09-12", "12-15", "15-18"]) ? false : null;
    case "36": return on(workWeek, ["12-15", "15-18"]) || on(["sat", "sun"], ["06-09", "09-12", "12-15", "15-18"]) ? false : null;
    case "37": return on(workWeek, ["09-12", "12-15", "15-18", "18-21"]) || on(["sat", "sun"], ["12-15", "15-18", "18-21"]) ? false : null;
    case "38": return on(everyWeekday, ["06-09", "18-21"]) ? false : null;
    case "39": return on(everyWeekday, ["15-18", "18-21", "21-24", "00-06"]) ? false : null;
    case "40": return on(everyWeekday, ["12-15", "15-18", "18-21", "21-24", "00-06"]) ? false : null;
    case "41": return on(everyWeekday, ["12-15", "15-18", "18-21"]) ? false : null;
    case "42": return on(everyWeekday, ["06-09", "09-12", "12-15", "15-18", "18-21"]) ? false : null;
    case "43": return on(everyWeekday, ["09-12", "12-15", "15-18", "18-21"]) ? false : null;
    case "44": return on(everyWeekday, ["12-15", "15-18", "18-21", "21-24", "00-06"]) ? false : null;
    case "45": return on(["mon", "wed", "fri", "sun"], ["06-09", "09-12", "12-15", "15-18"]) || on(["tue", "thu", "sat"], ["09-12", "12-15", "15-18", "18-21", "21-24"]) ? false : null;
    case "46": return on(["sun"], ["15-18", "18-21"]) ? false : null;
    default: return null;
  }
}

export function isCharacterInHaremRoom(
  gameState: GameState,
  characterId: string,
  clock: WorldClock,
  slot: ScheduleLocationSlot | null,
) {
  const allegiance = resolveEffectiveAllegiance(gameState, characterId);
  if (allegiance === "independent") return false;
  const override = resolveHaremRoomOverride(characterId, clock);
  if (override !== null) return override;
  return !slot || !(slot.allowedAllegiances ?? ["independent"]).includes(allegiance);
}

export function locationSlot(
  locationId: string,
  mapId: number,
  eventId: number,
  options: Omit<ScheduleLocationSlot, "locationId" | "source"> & {
    sourceNote?: string;
  },
): ScheduleLocationSlot {
  const { sourceNote, ...slotOptions } = options;
  return {
    locationId,
    source: { mapId, eventId, note: sourceNote },
    ...slotOptions,
  };
}

export function status(
  key: string,
  japanese: string,
  sourceNote: string,
): PresenceStatusDefinition {
  return { key, japanese, sourceNote };
}

export function allowAllAllegiances() {
  return allAllegiances;
}

export function defineSchedule(
  definition: CharacterScheduleDefinition,
): CharacterScheduleDefinition {
  return definition;
}

function matchesCondition(
  condition: ScheduleCondition,
  gameState: GameState,
  characterId: string,
  clock: WorldClock,
): boolean {
  switch (condition.kind) {
    case "weekday":
      return condition.weekdays.includes(clock.weekdayId);
    case "allegiance":
      return condition.values.includes(resolveEffectiveAllegiance(gameState, characterId));
    case "characterProgress":
      return (
        gameState.characters[characterId].eventProgress[condition.key] ===
        condition.equals
      );
    case "worldProgress":
      return gameState.storyProgress.worldEvents[condition.key] === condition.equals;
    case "all":
      return condition.conditions.every((entry) =>
        matchesCondition(entry, gameState, characterId, clock),
      );
  }
}

export function resolveScheduleSlot(
  definition: CharacterScheduleDefinition,
  gameState: GameState,
  clock: WorldClock,
) {
  let slot = definition.base[clock.timeBand];
  const overrides = [...(definition.overrides ?? [])].sort(
    (left, right) => left.priority - right.priority,
  );
  for (const override of overrides) {
    if (
      matchesCondition(override.when, gameState, definition.characterId, clock) &&
      Object.prototype.hasOwnProperty.call(override.slots, clock.timeBand)
    ) {
      slot = override.slots[clock.timeBand] ?? null;
    }
  }
  return slot;
}

function haremPlacement(
  characterId: string,
  allegiance: CharacterAllegiance,
): CharacterPlacement | null {
  if (allegiance === "player") return { kind: "playerHarem", characterId };
  if (allegiance === "rival") return { kind: "rivalHarem", characterId };
  return null;
}

export function resolveEffectiveAllegiance(
  gameState: GameState,
  characterId: string,
): CharacterAllegiance {
  const declared = gameState.characters[characterId]?.relationship.allegiance ?? "independent";
  const inPlayerHarem = gameState.harem.rooms.some((room) => room.characterId === characterId);
  const inRivalHarem = gameState.rival.servantCharacterIds.includes(characterId);
  if (inPlayerHarem && inRivalHarem) {
    throw new Error(`角色 ${characterId} 同時存在於主角與ルイヴァ的ハーレム。`);
  }
  const indexed = inPlayerHarem ? "player" : inRivalHarem ? "rival" : "independent";
  if (declared !== "independent" && indexed !== "independent" && declared !== indexed) {
    throw new Error(`角色 ${characterId} 的 allegiance 與ハーレム索引不一致。`);
  }
  return declared === "independent" ? indexed : declared;
}

export function resolveCharacterPlacement(
  characterId: string,
  definition: CharacterScheduleDefinition | undefined,
  gameState: GameState,
  clock: WorldClock,
  context: CharacterPresenceContext = {},
): CharacterPlacement | null {
  const character = gameState.characters[characterId];
  if (!character || character.existence === "eliminated") return null;
  if (context.dateCompanionCharacterId === characterId) return { kind: "dating", characterId };
  if (context.privateInteractionCharacterId === characterId) return { kind: "privateInteraction", characterId };
  if (character.activity.inTrainingRoom) {
    return { kind: "trainingRoom", characterId };
  }

  const allegiance = resolveEffectiveAllegiance(gameState, characterId);
  if (!definition) return haremPlacement(characterId, allegiance);

  const slot = resolveScheduleSlot(definition, gameState, clock);
  if (isCharacterInHaremRoom(gameState, characterId, clock, slot)) {
    return haremPlacement(characterId, allegiance);
  }
  if (!slot) return null;
  if (slot.hiddenWhenAvoiding && character.relationship.avoidsProtagonist) return null;

  const allowedAllegiances = slot.allowedAllegiances ?? ["independent"];
  if (allegiance === "independent" && !allowedAllegiances.includes(allegiance)) {
    return haremPlacement(characterId, allegiance);
  }
  return {
    kind: "location",
    characterId,
    locationId: slot.locationId,
    status: slot.status,
    source: slot.source,
    outfitId: slot.outfitId ?? character.outfitId,
    onDuty: slot.onDuty ?? false,
    sleeping: slot.sleeping ?? false,
  };
}
