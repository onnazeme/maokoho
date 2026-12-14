import type { GameState } from "./state";
import { spendMagicMp } from "./explorationRules";
import { resolveEffectiveAllegiance } from "./schedule";

export const CHARACTER_MAGIC_COST = { charm: 50, barrier: 20, absorb: 10, eraseExistence: 5, eraseMemory: 30, breakRivalBarrier: 30 } as const;
export type CharacterMagicId = keyof typeof CHARACTER_MAGIC_COST;
export type CharmEntry = "menu" | "firstContact" | "busy" | "sleep" | "departure" | "angryDeparture" | "deferred";
export interface CharacterMagicRequest {
  magicId: CharacterMagicId;
  characterId: string;
  charmEntry?: CharmEntry;
  memoryReason?: "harassment" | "resentment";
}

export function magicRequestForCommand(commandId: string, characterId: string): CharacterMagicRequest | null {
  if (commandId === "departure-charm" || commandId === "angry-departure-charm") return {
    magicId: "charm", characterId, charmEntry: commandId === "departure-charm" ? "departure" : "angryDeparture",
  };
  const commands: Record<string, CharacterMagicId> = {
    "magic-charm": "charm", "magic-barrier": "barrier", "magic-absorb": "absorb", "magic-eraseExistence": "eraseExistence",
  };
  return commands[commandId] ? { magicId: commands[commandId], characterId, charmEntry: "menu" } : null;
}

/** CE24/35, CE57 and CE115. Rechecked at execution, never trust a displayed choice. */
export function characterMagicUnavailableReason(state: GameState, request: CharacterMagicRequest): string | null {
  const character = state.characters[request.characterId];
  if (!character || character.existence === "eliminated") return "missingTarget";
  if (state.protagonist.currentMp < CHARACTER_MAGIC_COST[request.magicId]) return "insufficientMp";
  const relation = character.relationship;
  switch (request.magicId) {
    case "charm":
      return ["menu", "departure"].includes(request.charmEntry ?? "menu") && relation.charmed ? "alreadyCharmed" : null;
    case "barrier": return relation.playerBarrier ? "alreadyProtected" : null;
    case "breakRivalBarrier": return relation.rivalBarrier ? null : "noRivalBarrier";
    case "absorb":
    case "eraseExistence":
      if (state.world.singingVenueTurnsRemaining !== 0) return "singingVenue";
      return Object.values(state.characters).filter((entry) => entry.existence === "eliminated").length >= state.runRules.maximumEliminations
        ? "eliminationLimit" : null;
    case "eraseMemory":
      if (!relation.avoidsProtagonist || relation.awkwardWithProtagonist) return "noMemoryBranch";
      return request.memoryReason === (relation.resentsProtagonist ? "resentment" : "harassment") ? null : "wrongMemoryBranch";
  }
}

/** Atomic, zero-turn transaction. Each entry supplies only its documented extra effects. */
export function castCharacterMagic(state: GameState, request: CharacterMagicRequest): GameState {
  const unavailable = characterMagicUnavailableReason(state, request);
  if (unavailable) throw new Error(`Character magic unavailable: ${unavailable}`);
  const { characterId, magicId } = request;
  const eliminatedAllegiance = magicId === "absorb" || magicId === "eraseExistence"
    ? resolveEffectiveAllegiance(state, characterId) : null;
  const paid = spendMagicMp(state, magicId, CHARACTER_MAGIC_COST[magicId]).gameState;
  const character = state.characters[characterId];
  let updated = { ...character, relationship: { ...character.relationship } };
  switch (magicId) {
    case "charm": {
      updated.relationship.charmed = true;
      // State32 is not removed by casting. Its existing time lifecycle remains authoritative.
      const entry = request.charmEntry ?? "menu";
      if (entry === "firstContact") updated.relationship.acquainted = true;
      if (["menu", "angryDeparture"].includes(entry) && ["sad", "fear", "displeased"].includes(updated.mood)) updated.mood = "normal";
      break;
    }
    case "barrier": updated.relationship.playerBarrier = true; break;
    case "breakRivalBarrier": updated.relationship.rivalBarrier = false; break;
    case "eraseMemory":
      updated = { ...updated, mood: "normal", parameters: { ...updated.parameters, affection: Math.max(-20, updated.parameters.affection) } };
      updated.relationship.avoidsProtagonist = false;
      if (request.memoryReason === "resentment") updated.relationship.resentsProtagonist = false;
      break;
    case "absorb":
    case "eraseExistence": updated.existence = "eliminated"; break;
  }
  const next: GameState = { ...paid, characters: { ...paid.characters, [characterId]: updated } };
  if (magicId === "eraseMemory") next.world = { ...next.world, atmosphere: "normal" };
  if (magicId === "absorb" || magicId === "eraseExistence") {
    next.harem = {
      ...state.harem,
      rooms: state.harem.rooms.map((room) => room.characterId === characterId
        ? { ...room, characterId: null, heartbreak: 0, privateItemAvailable: false } : room),
      pendingDepartureCharacterId: state.harem.pendingDepartureCharacterId === characterId ? null : state.harem.pendingDepartureCharacterId,
    };
    next.rival = {
      ...state.rival,
      servantCharacterIds: state.rival.servantCharacterIds.filter((id) => id !== characterId),
      commitment: state.rival.commitment + (eliminatedAllegiance === "rival" ? 2 : 0),
    };
    // Preserve the legacy allegiance flags; existence excludes the character from all world flows.
    if (magicId === "absorb") next.protagonist = { ...next.protagonist, maxMp: next.protagonist.maxMp + 10 };
  }
  return next;
}
