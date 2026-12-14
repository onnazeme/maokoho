import type { EventDefinition } from "../../game/eventEngine";
import type { GameState } from "../../game/state";
import type { CharacterPresenceContext } from "../../game/schedule";

export type CharacterEncounterKind =
  | "barrier"
  | "otherDate"
  | "fixedEvent"
  | "miniEvent"
  | "sleeping"
  | "avoiding"
  | "busy"
  | "reversePickup"
  | "firstContact"
  | "conversationFallback";

export interface CharacterEncounterRule {
  id: string;
  priority: number;
  kind: CharacterEncounterKind;
  source: string;
  eligible: boolean;
  reason: string;
  event: EventDefinition | null;
}

export interface CharacterEventModule {
  CharacterId: string;
  /** Optional sourced voice-only event data; no character-local flow is required. */
  EventDialogue?: EventDefinition;
  resolveCharacterEncounterRules?(
    gameState: GameState,
    sourceLocationId: string,
    presenceContext?: CharacterPresenceContext,
  ): CharacterEncounterRule[];
  getCharacterEventDefinition?(eventId: string, gameState?: GameState): EventDefinition | null;
  getCharacterEventLayoutCheckEvents?(): EventDefinition[];
}
