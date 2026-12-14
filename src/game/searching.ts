import { characterScheduleDefinitions } from "../content/characters/scheduleRegistry";
import { assetUrl } from "./assets";
import { characterCatalog } from "./characterCatalog";
import { locations, resolveLocationDisplayName, type CharacterPresence } from "./locations";
import { isCharacterInHaremRoom, resolveEffectiveAllegiance, resolveScheduleSlot } from "./schedule";
import type { GameState } from "./state";
import { getWorldClockFromState, type TimeBandId, type WorldClock } from "./time";
import type { WorldPresence } from "./worldPresence";

export const SEARCH_MP_COST = 1;
export const SEARCH_NAME_MAX_LENGTH = 5;
export const SEARCH_CANDIDATE_SLOT_COUNT = 4;

export function canOpenCharacterSearch(mp: number): boolean {
  return mp >= SEARCH_MP_COST;
}

export interface SearchCandidate {
  characterId: string;
  name: string;
}

export interface SearchResult {
  characterId: string;
  name: string;
  kind: "eliminated" | "playerHarem" | "rivalHarem" | "trainingRoom" | "dating" | "location" | "status" | "failure";
  locationId: string | null;
  locationName?: string;
  statusKey?: string;
  statusJapanese?: string;
}

function padSearchQueue(values: Array<string | null>) {
  const next = values.slice(0, SEARCH_CANDIDATE_SLOT_COUNT);
  while (next.length < SEARCH_CANDIDATE_SLOT_COUNT) next.push(null);
  return next;
}

/** CE139: one shared queue. Re-registering a target moves it to slot 1. */
export function recordSearchCandidate(gameState: GameState, characterId: string) {
  if (!gameState.characters[characterId]) return gameState;
  if (gameState.world.searchCandidateCharacterIds[0] === characterId) return gameState;
  const remaining = gameState.world.searchCandidateCharacterIds.filter(
    (value): value is string => value !== null && value !== characterId,
  );
  return {
    ...gameState,
    world: {
      ...gameState.world,
      searchCandidateCharacterIds: padSearchQueue([characterId, ...remaining]),
    },
  };
}

export const recordEncounteredCharacter = recordSearchCandidate;
export const recordSearchedCharacter = recordSearchCandidate;

/** CE138 clears eliminated entries in place; it does not refill or compact them. */
export function clearEliminatedSearchCandidates(gameState: GameState) {
  const next = gameState.world.searchCandidateCharacterIds.map((characterId) =>
    characterId !== null && gameState.characters[characterId]?.existence === "eliminated" ? null : characterId,
  );
  return next.every((value, index) => value === gameState.world.searchCandidateCharacterIds[index])
    ? gameState
    : { ...gameState, world: { ...gameState.world, searchCandidateCharacterIds: next } };
}

export function resolveSearchCandidates(gameState: GameState): SearchCandidate[] {
  return gameState.world.searchCandidateCharacterIds.flatMap((characterId) => {
    if (!characterId || gameState.characters[characterId]?.existence === "eliminated") return [];
    const definition = characterCatalog[characterId];
    return definition ? [{ characterId, name: definition.name }] : [];
  });
}

function formatSearchLocationName(name: string) {
  return name.trim().replace(/\s+/g, "の");
}

function on(clock: WorldClock, weekdayIds: readonly WorldClock["weekdayId"][], bands: readonly TimeBandId[]) {
  return weekdayIds.includes(clock.weekdayId) && bands.includes(clock.timeBand);
}

const weekdays: readonly WorldClock["weekdayId"][] = ["mon", "tue", "wed", "thu", "fri"];

function isInOwnHaremRoom(characterId: string, gameState: GameState) {
  const allegiance = resolveEffectiveAllegiance(gameState, characterId);
  if (allegiance === "independent") return false;
  const clock = getWorldClockFromState(gameState);
  const definition = characterScheduleDefinitions[characterId];
  if (!definition) return true;
  const slot = resolveScheduleSlot(definition, gameState, clock);
  return isCharacterInHaremRoom(gameState, characterId, clock, slot);
}

function specialSearchStatus(characterId: string, gameState: GameState) {
  const clock = getWorldClockFromState(gameState);
  if (characterId === "13") return { key: "magic.search.status.singingHall", japanese: "唱館" };
  if ((characterId === "36" || characterId === "37") && on(clock, weekdays, ["12-15", "15-18"])) {
    return { key: "magic.search.status.workingOnShip", japanese: "船の上（仕事中）" };
  }
  if (characterId === "45") {
    const definition = characterScheduleDefinitions[characterId];
    if (definition && resolveScheduleSlot(definition, gameState, clock) === null) {
      return { key: "magic.search.status.otherShore", japanese: "海の向こう岸" };
    }
  }
  return null;
}

export function resolveCharacterSearch(characterId: string, gameState: GameState, worldPresence: WorldPresence): SearchResult | null {
  const definition = characterCatalog[characterId];
  const character = gameState.characters[characterId];
  if (!definition || !character) return null;
  const base = { characterId, name: definition.name };
  if (character.existence === "eliminated") return { ...base, kind: "eliminated", locationId: null };
  if (character.activity.inTrainingRoom || gameState.world.trainingRoomCharacterId === characterId) {
    return { ...base, kind: "trainingRoom", locationId: null };
  }
  if (worldPresence.getCharacterPlacement(characterId)?.kind === "dating") {
    return { ...base, kind: "dating", locationId: null };
  }

  const allegiance = resolveEffectiveAllegiance(gameState, characterId);
  if (allegiance !== "independent" && isInOwnHaremRoom(characterId, gameState)) {
    return { ...base, kind: allegiance === "player" ? "playerHarem" : "rivalHarem", locationId: null };
  }

  const special = specialSearchStatus(characterId, gameState);
  if (special) {
    return { ...base, kind: "status", locationId: null, statusKey: special.key, statusJapanese: special.japanese };
  }

  const clock = getWorldClockFromState(gameState);
  const schedule = characterScheduleDefinitions[characterId];
  const slot = schedule ? resolveScheduleSlot(schedule, gameState, clock) : null;
  if (characterId === "06" && character.eventProgress.transferredToMuofaChurch === true && !["09-12", "12-15", "15-18"].includes(clock.timeBand)) {
    return { ...base, kind: "failure", locationId: null };
  }
  // CE140 requires the rival-information item here; Phase 9 owns that state.
  if (characterId === "14" && character.eventProgress.idolDebut !== true && ["18-21", "21-24"].includes(clock.timeBand)) {
    return { ...base, kind: "failure", locationId: null };
  }
  if (!slot || (slot.hiddenWhenAvoiding && character.relationship.avoidsProtagonist)) {
    return { ...base, kind: "failure", locationId: null };
  }
  const location = locations[slot.locationId];
  const label = location ? formatSearchLocationName(resolveLocationDisplayName(location.id, gameState)) : slot.locationId;
  return { ...base, kind: "location", locationId: slot.locationId, locationName: label };
}

export function normalizeSearchName(name: string) {
  return name.trim().slice(0, SEARCH_NAME_MAX_LENGTH);
}

export function resolveCharacterIdByName(name: string) {
  const normalized = normalizeSearchName(name);
  return Object.values(characterCatalog).find((character) => character.name === normalized)?.characterId ?? null;
}

export function resolveLocationCharacters(locationId: string, worldPresence: WorldPresence): CharacterPresence[] {
  return worldPresence.getCharactersAt(locationId).map((characterId) => {
    const definition = characterCatalog[characterId];
    const placement = worldPresence.getCharacterPlacement(characterId);
    return {
      id: characterId,
      name: definition.name,
      portraitLabel: definition.name.slice(0, 1),
      portraitVariant: placement?.kind === "location" ? placement.outfitId : "0",
      portraitImage: assetUrl(`assets/characters/${characterId}/portraits/${placement?.kind === "location" ? placement.outfitId : "0"}/0_futuu.webp`),
      status: placement?.kind === "location" ? placement.status.japanese : undefined,
      statusKey: placement?.kind === "location" ? placement.status.key : undefined,
    };
  });
}
