import type { EventDefinition } from "../../../game/eventEngine";
import { createBusyContactEvent, createStandardFirstContactEvent } from "../../../game/firstContact";
import { resolveProtagonistPersonalityType } from "../../../game/protagonistPersonality";
import type { GameState, PreferredProtagonistType } from "../../../game/state";
import { isCharacterWorking } from "../../../game/working";
import type { ContactApproachId } from "../../contactApproaches";
import { keithContactDialogue } from "./dialogue";

export const KEITH_EVENT_IDS = { firstContact: "keith-first-contact", busy: "keith-busy" } as const;
const characterId = "04";
const preferredApproach: Record<PreferredProtagonistType, ContactApproachId> = { dom: "assertive", cool: "cool", bright: "cheerful", gentle: "gentle" };
const dislikedType: Record<PreferredProtagonistType, PreferredProtagonistType> = { dom: "gentle", cool: "bright", bright: "cool", gentle: "dom" };
const dislikedApproach: Record<PreferredProtagonistType, ContactApproachId> = { dom: "gentle", cool: "cheerful", bright: "cool", gentle: "assertive" };

function impression(state: GameState | undefined, approachId: ContactApproachId) {
  if (!state) return { page: keithContactDialogue.ordinary, affectionDelta: 0 };
  const character = state.characters[characterId];
  const preferred = approachId === preferredApproach[character.preferredProtagonistType];
  const disliked = approachId === dislikedApproach[character.preferredProtagonistType];
  const current = resolveProtagonistPersonalityType(state);
  if (preferred && current === character.preferredProtagonistType) return { page: keithContactDialogue.excellent, affectionDelta: 8 };
  if (preferred) return { page: keithContactDialogue.good, affectionDelta: 4 };
  if (disliked && current === dislikedType[character.preferredProtagonistType]) return { page: keithContactDialogue.terrible, affectionDelta: -5 };
  if (disliked) return { page: keithContactDialogue.bad, affectionDelta: -3 };
  return { page: keithContactDialogue.ordinary, affectionDelta: 2 };
}

function acceptanceRate(state: GameState, approachId: ContactApproachId, _locationId: string | null) {
  const character = state.characters[characterId];
  const current = resolveProtagonistPersonalityType(state);
  let rate = current === character.preferredProtagonistType ? 120 : current === dislikedType[character.preferredProtagonistType] ? 70 : 100;
  if (approachId === preferredApproach[character.preferredProtagonistType]) rate += 30;
  else if (approachId === dislikedApproach[character.preferredProtagonistType]) rate -= 30;
  rate -= 20; // CE12 cmd111–114: 堅物
  if (isCharacterWorking(state, characterId)) rate -= 65; // CE12 cmd116–122: work −50, rigid −15
  return Math.max(0, rate);
}

function secondAcceptanceRate(state: GameState, _locationId: string | null) {
  const character = state.characters[characterId];
  const current = resolveProtagonistPersonalityType(state);
  let rate = current === character.preferredProtagonistType ? 140 : current === dislikedType[character.preferredProtagonistType] ? 70 : 110;
  rate -= 20;
  if (isCharacterWorking(state, characterId)) rate -= 95; // CE12 retry: work −80, rigid −15
  return Math.max(0, rate);
}

export function createKeithFirstContactEvent(gameState?: GameState, sourceLocationId: string | null = null): EventDefinition {
  return createStandardFirstContactEvent({
    id: KEITH_EVENT_IDS.firstContact,
    characterId,
    unknown: keithContactDialogue.unknown,
    response: (state, approachId, afterRefusal) => afterRefusal ? keithContactDialogue.acceptedAfterRefusal : approachId === preferredApproach[state?.characters[characterId].preferredProtagonistType ?? "dom"] ? keithContactDialogue.acceptedPreferred : keithContactDialogue.acceptedDisliked,
    impression,
    acquainted: keithContactDialogue.acquainted,
    profile: keithContactDialogue.profile,
    rejected: (wasRefused) => wasRefused ? keithContactDialogue.repeatedRejected : keithContactDialogue.rejected,
    secondRejected: () => keithContactDialogue.secondRejected,
    isHomeOrSleep: (state, locationId) => locationId === "keithHouse" || Boolean(state?.characters[characterId].activity.sleeping),
    acceptanceRate,
    secondAcceptanceRate,
    responseAffectionDelta: (state, approachId, afterRefusal) => afterRefusal || !state ? 0 : approachId === preferredApproach[state.characters[characterId].preferredProtagonistType] ? 3 : approachId === dislikedApproach[state.characters[characterId].preferredProtagonistType] ? 0 : 1,
  }, gameState, sourceLocationId);
}

export function createKeithBusyEvent(gameState: GameState): EventDefinition {
  return createBusyContactEvent(KEITH_EVENT_IDS.busy, characterId, gameState, {
    accepted: keithContactDialogue.busyAccepted,
    refused: keithContactDialogue.busyRefused,
    repeatedRefused: keithContactDialogue.busyRepeatedRefused,
  });
}
