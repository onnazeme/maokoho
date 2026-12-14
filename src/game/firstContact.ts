import type { EventDefinition, EventEffect, EventPage } from "./eventEngine";
import type { GameState, PreferredProtagonistType } from "./state";
import { resolveProtagonistPersonalityType } from "./protagonistPersonality";
import { isCharacterOnDuty } from "./working";
import { characterCatalog } from "./characterCatalog";
import { characterScheduleDefinitions } from "../content/characters/scheduleRegistry";
import { isScheduleHomeLocation } from "./schedule";
import { isCharacterSleeping } from "./sleeping";
import { charmContactChoice } from "./characterMagicEvents";
import {
  contactApproaches,
  contactApproachAxisEffects,
  busyContactChoices,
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
function hasGuardedContactProfile(characterId: string) {
  const speechProfileId = characterCatalog[characterId]?.speechProfileId;
  return speechProfileId?.startsWith("stern-") === true
    || speechProfileId?.startsWith("cool-") === true
    || speechProfileId?.startsWith("strong-") === true;
}
export function resolveStandardFirstContactRate(gameState: GameState, characterId: string, approachId: ContactApproachId, sourceLocationId: string | null = null) {
  const character = gameState.characters[characterId];
  if (isCharacterSleeping(gameState, characterId) || isScheduleHomeLocation(characterScheduleDefinitions[characterId], sourceLocationId ?? undefined)) return 0;
  const current = resolveProtagonistPersonalityType(gameState);
  let rate = current === character.preferredProtagonistType ? 120 : current === dislikedType[character.preferredProtagonistType] ? 70 : 100;
  if (isPreferredContactApproach(gameState, characterId, approachId)) rate += 30;
  else if (isDislikedContactApproach(gameState, characterId, approachId)) rate -= 30;
  const guarded = hasGuardedContactProfile(characterId);
  // CE12: rigid / cool / tsundere are −20; work penalties use the same current speech profile fact.
  if (guarded) rate -= 20;
  if (isCharacterOnDuty(gameState, characterId)) rate -= guarded ? 65 : 50;
  return Math.max(0, rate);
}
export function resolveStandardSecondContactRate(gameState: GameState, characterId: string, sourceLocationId: string | null = null) {
  const character = gameState.characters[characterId];
  if (isCharacterSleeping(gameState, characterId) || isScheduleHomeLocation(characterScheduleDefinitions[characterId], sourceLocationId ?? undefined)) return 0;
  const current = resolveProtagonistPersonalityType(gameState);
  let rate = current === character.preferredProtagonistType ? 140 : current === dislikedType[character.preferredProtagonistType] ? 70 : 110;
  const guarded = hasGuardedContactProfile(characterId);
  if (guarded) rate -= 20;
  if (isCharacterOnDuty(gameState, characterId)) rate -= guarded ? 95 : 80;
  return Math.max(0, rate);
}
export function resolveFirstContactImpression(
  gameState: GameState,
  characterId: string,
  approachId: ContactApproachId,
  source: "active" | "reverse" = "active",
) {
  const character = gameState.characters[characterId];
  const preferred = isPreferredContactApproach(gameState, characterId, approachId);
  const disliked = isDislikedContactApproach(gameState, characterId, approachId);
  const current = resolveProtagonistPersonalityType(gameState);
  if (preferred && source === "active" && character.relationship.ignoredReversePickup) return { kind: "ordinary" as const, affectionDelta: 0 };
  if (preferred && current === character.preferredProtagonistType) return { kind: "excellent" as const, affectionDelta: 8 };
  if (preferred) return { kind: "good" as const, affectionDelta: 4 };
  if (disliked && current === dislikedType[character.preferredProtagonistType]) return { kind: "terrible" as const, affectionDelta: -5 };
  if (disliked) return { kind: "bad" as const, affectionDelta: source === "active" ? -3 : -2 };
  return { kind: "ordinary" as const, affectionDelta: 2 };
}

export function resolveStandardFirstContactImpression(gameState: GameState, characterId: string, approachId: ContactApproachId) {
  return resolveFirstContactImpression(gameState, characterId, approachId, "active");
}

export function resolveReversePickupRate(gameState: GameState, characterId: string) {
  const character = gameState.characters[characterId];
  if (!character) return 0;
  const energeticBonus = characterCatalog[characterId]?.speechProfileId.startsWith("energetic-") ? 20 : 0;
  let rate = character.parameters.initiative + energeticBonus;
  const currentType = resolveProtagonistPersonalityType(gameState);
  if (currentType === character.preferredProtagonistType) rate += 20;
  else if (currentType === dislikedType[character.preferredProtagonistType]) rate -= 40;
  return rate + character.parameters.affection * 5;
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
  options: { sleeping?: boolean; promptPage?: EventPage } = {},
): EventDefinition {
  const { characterId } = definition;
  const homeOrSleep = options.sleeping || definition.isHomeOrSleep(gameState, sourceLocationId);
  const wasRefused = Boolean(gameState?.characters[characterId]?.relationship.refusedApproach);
  const nodes: EventDefinition["nodes"] = {
    prompt: {
      id: "prompt",
      pages: [options.promptPage ?? definition.unknown],
      choices: [
        ...contactApproaches.map((approach) => {
          const postChoiceState = gameState && stateAfterContactApproach(gameState, approach.id);
          const accepted = !options.sleeping && (!postChoiceState || Math.random() * 100 < definition.acceptanceRate(postChoiceState, approach.id, sourceLocationId));
          return {
            id: approach.id,
            label: options.sleeping ? approach.sleepLabel : approach.label,
            effects: [...contactApproachAxisEffects(approach.id), { type: "advanceTurns", turns: 1 } as const],
            nextNodeId: accepted ? `accepted-${approach.id}` : `${wasRefused ? "repeated-" : ""}rejected-${approach.id}`,
          };
        }),
        ...(!options.sleeping ? [{ id: "leave", label: "やめておく", endReason: "declined" as const }] : []),
      ],
    },
  };
  for (const approach of contactApproaches) {
    const postChoiceState = gameState && stateAfterContactApproach(gameState, approach.id);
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
    const secondAccepted = !options.sleeping && (!postChoiceState || Math.random() * 100 < definition.secondAcceptanceRate(postChoiceState, sourceLocationId));
    // Separate stable nodes: applying the refusal flag must not replace the
    // page being shown when the factory is rebuilt with the resulting state.
    for (const repeated of [false, true]) {
      const nodeId = `${repeated ? "repeated-" : ""}rejected-${approach.id}`;
      nodes[nodeId] = {
      id: nodeId,
      pages: [definition.rejected(repeated, homeOrSleep)],
      onEnterEffects: homeOrSleep
        ? [{ type: "adjustRelationship", characterId, stat: "affection", delta: repeated ? -1 : options.sleeping ? -10 : -3 }]
        : [{ type: "setCharacterRelationshipFlag", characterId, flag: "refusedApproach", value: true }],
      choices: [
        { ...contactFollowUpChoices.persist, effects: [{ type: "adjustProtagonistAxis", axis: "activityAxis", delta: 1 }], nextNodeId: secondAccepted ? `accepted-retry-${approach.id}` : `second-rejected-${approach.id}` },
        charmContactChoice(gameState, characterId, "firstContact", `accepted-charm-${approach.id}`),
        contactFollowUpChoices.force,
        { ...contactFollowUpChoices.leave, endReason: "declined" },
      ],
    };
    }
    nodes[`accepted-retry-${approach.id}`] = { id: `accepted-retry-${approach.id}`, pages: pages(true), onEnterEffects: acceptedEffects(true), endReason: "completed" };
    // CE12 joins CE18 and the ordinary introduction after adding State4/10.
    // Do not replay the initial approach's response bonus or another time cost.
    const charmAfterRefusal = homeOrSleep ? wasRefused : true;
    nodes[`accepted-charm-${approach.id}`] = { id: `accepted-charm-${approach.id}`, pages: pages(charmAfterRefusal),
      onEnterEffects: acceptedEffects(charmAfterRefusal).filter((effect) => effect.type !== "setCharacterRelationshipFlag" || effect.flag !== "refusedApproach"),
      endReason: "completed" };
    nodes[`second-rejected-${approach.id}`] = {
      id: `second-rejected-${approach.id}`, pages: [definition.secondRejected(homeOrSleep)],
      onEnterEffects: homeOrSleep ? [
        { type: "adjustRelationship", characterId, stat: "affection", delta: -10 },
        { type: "setCharacterRelationshipFlag", characterId, flag: "refusedApproach", value: false },
      ] : undefined,
      endReason: "declined",
    };
  }
  return { id: definition.id, priority: 100, presentation: "interaction", startNodeId: "prompt", developerTextSource: { kind: "characterDialogue", characterId, choiceSource: "contactApproaches" }, nodes };
}

/** CE15 shared busy-contact branch; character files provide only its verified lines. */
export function createBusyContactEvent(
  id: string,
  characterId: string,
  gameState: GameState,
  pages: { accepted: EventPage; refused: EventPage; repeatedRefused: EventPage },
): EventDefinition {
  const character = gameState.characters[characterId];
  const accepts = character.relationship.charmed
    || character.relationship.allegiance === "player"
    || character.daily.talkedInCurrentTimeBand;
  const startNodeId = accepts
    ? "accepted"
    : character.daily.busyRefusedSinceMapEntry
      ? "repeated-refusal"
      : "first-refusal";
  const refusalChoices = [
    { ...busyContactChoices.understood, endReason: "declined" as const },
    charmContactChoice(gameState, characterId, "busy", "accepted-charm"),
    busyContactChoices.force,
  ];
  return {
    id,
    priority: 500,
    presentation: "interaction",
    startNodeId,
    developerTextSource: { kind: "characterDialogue", characterId, choiceSource: "contactApproaches" },
    nodes: {
      "accepted-charm": {
        id: "accepted-charm", pages: [pages.accepted], startConversation: true,
        onEnterEffects: [
          { type: "setCharacterDailyFlag", characterId, flag: "talked", value: true },
          { type: "setCharacterDailyFlag", characterId, flag: "talkedInCurrentTimeBand", value: true },
        ],
      },
      accepted: {
        id: "accepted",
        pages: [pages.accepted],
        onEnterEffects: [
          { type: "setCharacterDailyFlag", characterId, flag: "talked", value: true },
          { type: "setCharacterDailyFlag", characterId, flag: "talkedInCurrentTimeBand", value: true },
        ],
        endReason: "completed",
      },
      "first-refusal": {
        id: "first-refusal",
        pages: [pages.refused],
        onEnterEffects: [{ type: "setCharacterDailyFlag", characterId, flag: "busyRefusedSinceMapEntry", value: true }],
        // CE2 returns to CE15 after Charm, which accepts without another turn.
        choices: refusalChoices,
        endReason: "declined",
      },
      "repeated-refusal": {
        id: "repeated-refusal",
        pages: [pages.repeatedRefused],
        choices: refusalChoices,
        endReason: "declined",
      },
    },
  };
}
