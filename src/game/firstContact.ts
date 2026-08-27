import type { EventDefinition, EventEffect, EventPage } from "./eventEngine";
import type { GameState, PreferredProtagonistType } from "./state";
import { resolveProtagonistPersonalityType } from "./protagonistPersonality";
import { isCharacterWorking } from "./working";
import {
  contactApproaches,
  contactApproachAxisEffects,
  contactFollowUpChoices,
  stateAfterContactApproach,
  type ContactApproachId,
} from "../content/contactApproaches";

/** CE12/14: the mapping is global; each character supplies only the saved per-round preference. */
const preferredApproach: Record<PreferredProtagonistType, ContactApproachId> = {
  dom: "assertive", cool: "cool", bright: "cheerful", gentle: "gentle",
};
const dislikedType: Record<PreferredProtagonistType, PreferredProtagonistType> = {
  dom: "gentle", cool: "bright", bright: "cool", gentle: "dom",
};
const dislikedApproach: Record<PreferredProtagonistType, ContactApproachId> = {
  dom: "gentle", cool: "cheerful", bright: "cool", gentle: "assertive",
};

export function isPreferredContactApproach(gameState: GameState, characterId: string, approachId: ContactApproachId) {
  return approachId === preferredApproach[gameState.characters[characterId].preferredProtagonistType];
}
export function isDislikedContactApproach(gameState: GameState, characterId: string, approachId: ContactApproachId) {
  return approachId === dislikedApproach[gameState.characters[characterId].preferredProtagonistType];
}
export function resolveStandardFirstContactRate(gameState: GameState, characterId: string, approachId: ContactApproachId) {
  const character = gameState.characters[characterId];
  const current = resolveProtagonistPersonalityType(gameState);
  let rate = current === character.preferredProtagonistType ? 120 : current === dislikedType[character.preferredProtagonistType] ? 70 : 100;
  if (isPreferredContactApproach(gameState, characterId, approachId)) rate += 30;
  else if (isDislikedContactApproach(gameState, characterId, approachId)) rate -= 30;
  // CE12: rigid / cool / tsundere are −20.  Only migrated validation actor 04 is rigid here.
  if (characterId === "04") rate -= 20;
  if (isCharacterWorking(gameState, characterId)) rate -= characterId === "04" ? 65 : 50;
  return Math.max(0, rate);
}
export function resolveStandardSecondContactRate(gameState: GameState, characterId: string) {
  const character = gameState.characters[characterId];
  const current = resolveProtagonistPersonalityType(gameState);
  let rate = current === character.preferredProtagonistType ? 140 : current === dislikedType[character.preferredProtagonistType] ? 70 : 110;
  if (characterId === "04") rate -= 20;
  if (isCharacterWorking(gameState, characterId)) rate -= characterId === "04" ? 95 : 80;
  return Math.max(0, rate);
}
export function resolveStandardFirstContactImpression(gameState: GameState, characterId: string, approachId: ContactApproachId) {
  const character = gameState.characters[characterId];
  const preferred = isPreferredContactApproach(gameState, characterId, approachId);
  const disliked = isDislikedContactApproach(gameState, characterId, approachId);
  const current = resolveProtagonistPersonalityType(gameState);
  if (preferred && current === character.preferredProtagonistType) return { kind: "excellent" as const, affectionDelta: 8 };
  if (preferred) return { kind: "good" as const, affectionDelta: 4 };
  if (disliked && current === dislikedType[character.preferredProtagonistType]) return { kind: "terrible" as const, affectionDelta: -5 };
  if (disliked) return { kind: "bad" as const, affectionDelta: -3 };
  return { kind: "ordinary" as const, affectionDelta: 2 };
}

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
  /** CE12 profile display; a character's legacy profile may require multiple shared narrator pages. */
  profile: readonly EventPage[];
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
      return [definition.response(postChoiceState, approach.id, afterRefusal), impression.page, definition.acquainted, ...definition.profile];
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
