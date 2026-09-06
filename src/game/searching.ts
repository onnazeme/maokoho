import { characterCatalog } from "./characterCatalog";
import { assetUrl } from "./assets";
import {
  locations,
  resolveLocationDisplayName,
  type CharacterPresence,
} from "./locations";
import type { GameState } from "./state";
import type { WorldPresence } from "./worldPresence";

export interface SearchCandidate {
  characterId: string;
  name: string;
  source: "recentSearch" | "recentEncounter";
}

export interface SearchResult {
  characterId: string;
  name: string;
  kind: "eliminated" | "playerHarem" | "rivalHarem" | "trainingRoom" | "dating" | "location";
  locationId: string | null;
  locationName?: string;
}

function moveToFront(values: readonly string[], characterId: string, limit: number) {
  return [characterId, ...values.filter((value) => value !== characterId)].slice(0, limit);
}

export function recordEncounteredCharacter(gameState: GameState, characterId: string) {
  return {
    ...gameState,
    world: {
      ...gameState.world,
      recentEncounteredCharacterIds: moveToFront(
        gameState.world.recentEncounteredCharacterIds,
        characterId,
        10,
      ),
    },
  };
}

export function recordSearchedCharacter(gameState: GameState, characterId: string) {
  return {
    ...gameState,
    world: {
      ...gameState.world,
      recentSearchedCharacterIds: moveToFront(
        gameState.world.recentSearchedCharacterIds,
        characterId,
        4,
      ),
    },
  };
}

export function resolveSearchCandidates(gameState: GameState): SearchCandidate[] {
  const orderedIds = [
    ...gameState.world.recentSearchedCharacterIds,
    ...gameState.world.recentEncounteredCharacterIds,
  ];
  const uniqueIds = [...new Set(orderedIds)].filter(
    (characterId) => gameState.characters[characterId]?.existence === "present",
  );
  return uniqueIds.slice(0, 5).map((characterId) => ({
    characterId,
    name: characterCatalog[characterId].name,
    source: gameState.world.recentSearchedCharacterIds.includes(characterId)
      ? "recentSearch"
      : "recentEncounter",
  }));
}

function formatSearchLocationName(name: string) {
  return name.trim().replace(/\s+/g, "の");
}

export function resolveCharacterSearch(
  characterId: string,
  gameState: GameState,
  worldPresence: WorldPresence,
): SearchResult | null {
  const definition = characterCatalog[characterId];
  const character = gameState.characters[characterId];
  if (!definition || !character) return null;
  if (character.existence === "eliminated") {
    return { characterId, name: definition.name, kind: "eliminated", locationId: null };
  }
  if (character.activity.datingProtagonist) {
    return { characterId, name: definition.name, kind: "dating", locationId: null };
  }

  const placement = worldPresence.getCharacterPlacement(characterId);
  if (!placement) return null;
  if (placement.kind !== "location") {
    return {
      characterId,
      name: definition.name,
      kind: placement.kind,
      locationId: null,
    };
  }

  const location = locations[placement.locationId];
  const label = location
    ? formatSearchLocationName(resolveLocationDisplayName(location.id, gameState))
    : placement.locationId;
  return {
    characterId,
    name: definition.name,
    kind: "location",
    locationId: placement.locationId,
    locationName: label,
  };
}

export function resolveCharacterIdByName(name: string) {
  const normalized = name.trim();
  return Object.values(characterCatalog).find((character) => character.name === normalized)
    ?.characterId ?? null;
}

export function resolveLocationCharacters(
  locationId: string,
  worldPresence: WorldPresence,
): CharacterPresence[] {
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
