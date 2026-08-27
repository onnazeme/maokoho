import type { EventDefinition, EventEffect, EventPage } from "./eventEngine";
import type { GameState } from "./state";
import {
  contactApproaches,
  contactApproachAxisEffects,
  contactFollowUpChoices,
  stateAfterContactApproach,
  type ContactApproachId,
} from "../content/contactApproaches";

/**
 * CE12's normal first-contact structure.  Character folders supply only
 * verified legacy dialogue and character-specific rate/condition data.
 */
export interface FirstContactDefinition {
  id: string;
  characterId: string;
  unknown: EventPage;
  response: (state: GameState | undefined, approachId: ContactApproachId, afterRefusal: boolean) => EventPage;
  impression: (state: GameState | undefined, approachId: ContactApproachId) => { page: EventPage; affectionDelta: number };
  acquainted: EventPage;
  profile: EventPage;
  rejected: (wasRefused: boolean, homeOrSleep: boolean) => EventPage;
  secondRejected: (homeOrSleep: boolean) => EventPage;
  isHomeOrSleep: (state: GameState | undefined, sourceLocationId: string | null) => boolean;
  acceptanceRate: (state: GameState, approachId: ContactApproachId, sourceLocationId: string | null) => number;
  secondAcceptanceRate: (state: GameState, sourceLocationId: string | null) => number;
  responseAffectionDelta?: (state: GameState | undefined, approachId: ContactApproachId, afterRefusal: boolean) => number;
}

export function createStandardFirstContactEvent(
  definition: FirstContactDefinition,
  gameState?: GameState,
  sourceLocationId: string | null = null,
): EventDefinition {
  const { characterId } = definition;
  const homeOrSleep = definition.isHomeOrSleep(gameState, sourceLocationId);
  const nodes: EventDefinition["nodes"] = {
    prompt: {
      id: "prompt",
      pages: [definition.unknown],
      choices: [
        ...contactApproaches.map((approach) => {
          const postChoiceState = gameState && stateAfterContactApproach(gameState, approach.id);
          const accepted = !postChoiceState || Math.random() * 100 < definition.acceptanceRate(postChoiceState, approach.id, sourceLocationId);
          return {
            id: approach.id,
            label: approach.label,
            effects: [...contactApproachAxisEffects(approach.id), { type: "advanceTurns", turns: 1 } as const],
            nextNodeId: accepted ? `accepted-${approach.id}` : `rejected-${approach.id}`,
          };
        }),
        { id: "leave", label: "やめておく", endReason: "declined" },
      ],
    },
  };
  for (const approach of contactApproaches) {
    const postChoiceState = gameState && stateAfterContactApproach(gameState, approach.id);
    const wasRefused = Boolean(gameState?.characters[characterId]?.relationship.refusedApproach);
    const acceptedEffects = (afterRefusal: boolean): EventEffect[] => {
      const impression = definition.impression(postChoiceState, approach.id);
      const responseDelta = definition.responseAffectionDelta?.(postChoiceState, approach.id, afterRefusal) ?? 0;
      return [
        { type: "setCharacterRelationshipFlag", characterId, flag: "acquainted", value: true },
        { type: "setCharacterRelationshipFlag", characterId, flag: "refusedApproach", value: false },
        ...(responseDelta ? [{ type: "adjustRelationship" as const, characterId, stat: "affection" as const, delta: responseDelta }] : []),
        ...(impression.affectionDelta ? [{ type: "adjustRelationship" as const, characterId, stat: "affection" as const, delta: impression.affectionDelta }] : []),
      ];
    };
    const pages = (afterRefusal: boolean) => {
      const impression = definition.impression(postChoiceState, approach.id);
      return [definition.response(postChoiceState, approach.id, afterRefusal), impression.page, definition.acquainted, definition.profile];
    };
    nodes[`accepted-${approach.id}`] = { id: `accepted-${approach.id}`, pages: pages(wasRefused), onEnterEffects: acceptedEffects(wasRefused), endReason: "completed" };
    const secondAccepted = !postChoiceState || Math.random() * 100 < definition.secondAcceptanceRate(postChoiceState, sourceLocationId);
    nodes[`rejected-${approach.id}`] = {
      id: `rejected-${approach.id}`,
      pages: [definition.rejected(wasRefused, homeOrSleep)],
      choices: [
        { ...contactFollowUpChoices.persist, effects: [{ type: "setCharacterRelationshipFlag", characterId, flag: "refusedApproach", value: true }], nextNodeId: secondAccepted ? `accepted-retry-${approach.id}` : `second-rejected-${approach.id}` },
        { ...contactFollowUpChoices.leave, effects: [{ type: "setCharacterRelationshipFlag", characterId, flag: "refusedApproach", value: true }], endReason: "declined" },
      ],
    };
    nodes[`accepted-retry-${approach.id}`] = { id: `accepted-retry-${approach.id}`, pages: pages(true), onEnterEffects: acceptedEffects(true), endReason: "completed" };
    nodes[`second-rejected-${approach.id}`] = { id: `second-rejected-${approach.id}`, pages: [definition.secondRejected(homeOrSleep)], endReason: "declined" };
  }
  return { id: definition.id, priority: 100, presentation: "interaction", startNodeId: "prompt", nodes };
}

/** CE15 shared busy-contact branch; character files provide only its verified lines. */
export function createBusyContactEvent(
  id: string,
  characterId: string,
  gameState: GameState,
  pages: { accepted: EventPage; refused: EventPage; repeatedRefused: EventPage },
): EventDefinition {
  const character = gameState.characters[characterId];
  const accepts = character.relationship.charmed || character.relationship.allegiance === "player" || character.daily.talked;
  const refusalPage = character.daily.busyRefusedInCurrentTimeBand ? pages.repeatedRefused : pages.refused;
  return {
    id,
    priority: 500,
    presentation: "interaction",
    startNodeId: "busy",
    nodes: {
      busy: {
        id: "busy",
        pages: [accepts ? pages.accepted : refusalPage],
        onEnterEffects: accepts ? [{ type: "setCharacterDailyFlag", characterId, flag: "talked", value: true }] : [{ type: "setCharacterDailyFlag", characterId, flag: "busyRefusedInCurrentTimeBand", value: true }],
        endReason: accepts ? "completed" : "declined",
      },
    },
  };
}
