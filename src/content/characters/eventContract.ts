import type { EventDefinition } from "../../game/eventEngine";
import type { GameState } from "../../game/state";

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
  resolveCharacterEncounterRules(gameState: GameState, sourceLocationId: string): CharacterEncounterRule[];
  getCharacterEventDefinition(eventId: string, gameState?: GameState): EventDefinition | null;
  getCharacterEventLayoutCheckEvents(): EventDefinition[];
}
