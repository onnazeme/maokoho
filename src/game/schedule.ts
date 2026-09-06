import type {
  CharacterAllegiance,
  GameState,
  ProgressValue,
} from "./state";
import type { TimeBandId, WorldClock } from "./time";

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
  return slots.some((slot) => slot?.locationId === locationId && slot.isHome === true);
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
  | { kind: "trainingRoom"; characterId: string };

const allAllegiances: readonly CharacterAllegiance[] = [
  "independent",
  "player",
  "rival",
];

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
): CharacterPlacement | null {
  const character = gameState.characters[characterId];
  if (!character || character.existence === "eliminated") return null;
  if (character.activity.datingProtagonist || character.activity.inPrivateInteraction) {
    return null;
  }
  if (character.activity.inTrainingRoom) {
    return { kind: "trainingRoom", characterId };
  }

  const allegiance = resolveEffectiveAllegiance(gameState, characterId);
  if (!definition) return haremPlacement(characterId, allegiance);

  const slot = resolveScheduleSlot(definition, gameState, clock);
  if (!slot) return haremPlacement(characterId, allegiance);
  if (slot.hiddenWhenAvoiding && character.relationship.avoidsProtagonist) return null;

  const allowedAllegiances = slot.allowedAllegiances ?? ["independent"];
  if (!allowedAllegiances.includes(allegiance)) {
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
