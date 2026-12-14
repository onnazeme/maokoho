import { applyRelationshipDelta, type GameState } from "./state";
import { isCharacterSleeping } from "./sleeping";

export type WitnessKind = "conversation" | "intimacy" | "date";
export interface WitnessContext {
  ignoreWitnesses?: boolean;
  privateSpace?: boolean;
  privateInteraction?: boolean;
  sleeping?: Readonly<Record<string, boolean>>;
}

/** CE124: consume one sourced branch, in first→second→third order.
 * CE125 always clears S79, so neither special witness flag is produced here. */
export function applyWitnesses(state: GameState, kind: WitnessKind, targetId: string, witnessSlots: readonly (string | null)[], context: WitnessContext = {}): GameState {
  if (context.ignoreWitnesses || (kind !== "date" && (context.privateSpace || context.privateInteraction))) return state;
  let current = state;
  const memoryKey = kind === "conversation" ? "conversationWitnessMemory" : kind === "intimacy" ? "intimacyWitnessMemory" : "dateWitnessMemory";
  for (const id of witnessSlots) {
    if (!id || id === targetId) continue;
    const character = current.characters[id];
    if (!character || !character.relationship.acquainted || (context.sleeping?.[id] ?? isCharacterSleeping(current, id))) continue;
    const first = character.eventProgress[memoryKey] !== true;
    const desire = applyRelationshipDelta(character.parameters.desire, kind === "intimacy" && first ? 2 : 0);
    const { affection, submission } = character.parameters;
    // Intimacy compares against desire AFTER its +2. Other kinds compare
    // unchanged parameters; their first-witness thresholds are independent.
    const penalized = first && affection >= (kind === "intimacy" ? 40 : 60) && affection >= desire && affection >= submission;
    current = { ...current, characters: { ...current.characters, [id]: { ...character,
      parameters: { ...character.parameters, desire, affection: applyRelationshipDelta(affection, penalized ? (kind === "conversation" ? -1 : -2) : 0) },
      mood: kind !== "intimacy" && ["fluttered", "erotic"].includes(character.mood) ? "normal" : character.mood,
      eventProgress: { ...character.eventProgress, [memoryKey]: true },
    } } };
  }
  return current;
}

/** Existing theater return caller, using the same complete CE124 resolver. */
export function applyDateWitnesses(state: GameState, companionId: string, witnessSlots: readonly (string | null)[]): GameState {
  return applyWitnesses(state, "date", companionId, witnessSlots);
}
