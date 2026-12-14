import {
  withDeveloperTextSources,
  commonDialogueSource,
  type CharacterDialogueSourceOwner,
  type DialoguePageContent,
  type DialogueTextSource,
} from "./dialogue";
import type { Atmosphere } from "./locations";
import { applyRelationshipDelta, type GameState } from "./state";
import { characterScheduleDefinitions } from "../content/characters/scheduleRegistry";
import { resolveScheduleSlot } from "./schedule";
import { getWorldClockFromState } from "./time";
import { CommonConversationDialogue } from "../content/commonDialogue";
import { narrationPage } from "../content/characters/page";
import { characterCatalog } from "./characterCatalog";

/** CE45 preserves the preceding portrait while presenting its separate common narration. */
export function angryDeparturePage(characterId: string, portraitExpression?: number): DialoguePageContent {
  const source = commonDialogueSource(CommonConversationDialogue.developerTextOwner,
    CommonConversationDialogue, CommonConversationDialogue.angryDeparture, "怒りによる離場");
  const lines = CommonConversationDialogue.angryDeparture.map((line) => line.replaceAll("{{target}}", characterCatalog[characterId].name));
  return withDeveloperTextSources({ ...narrationPage(lines), speaker: "", portraitExpression }, source ? [source] : []);
}

/** CE45 cmd8–23: the only currently enabled branch; no turn cost or extra dialogue. */
export function completeAngryDeparture(gameState: GameState, characterId: string): GameState {
  const character = gameState.characters[characterId];
  if (!character) throw new Error(`Unknown characterId: ${characterId}`);
  return { ...gameState, characters: { ...gameState.characters, [characterId]: {
    ...character,
    relationship: { ...character.relationship, avoidsProtagonist: true },
  } } };
}

/** CE20 adds 12 quarter-hour turns to V48 after a successful retention. */
export const DEPARTURE_EXTENSION_TURNS = 12;

export function hasDepartureExtensionExpired(
  currentTurn: number,
  extensionEndsAtTurn: number | undefined,
) {
  return extensionEndsAtTurn !== undefined && currentTurn >= extensionEndsAtTurn;
}

/** CE60–63 character-only text. The flow and success calculation stay shared. */
export interface CharacterDepartureDialogue {
  readonly developerTextOwner: CharacterDialogueSourceOwner;
  readonly leaving: Partial<Record<DepartureReason, DialoguePageContent>> & {
    readonly otherDestination: DialoguePageContent;
  };
  readonly farewell: DialoguePageContent;
  readonly retainAccepted: DialoguePageContent;
  readonly retainRefused: DialoguePageContent;
  readonly extensionEnded: DialoguePageContent;
}

export type DepartureReason = "otherDestination" | "returnHome" | "goOut" | "work" | "sleep" | "school";
export type DepartureDialogueKey = "farewell" | "retainAccepted" | "retainRefused" | "extensionEnded";

export function resolveDepartureDialoguePage(
  dialogue: CharacterDepartureDialogue,
  key: DepartureDialogueKey | DepartureReason,
) {
  const isDepartureReason = ["otherDestination", "returnHome", "goOut", "work", "sleep", "school"].includes(key);
  const page = isDepartureReason
    ? dialogue.leaving[key as DepartureReason]
    : dialogue[key as DepartureDialogueKey];
  if (!page) {
    throw new Error(`角色離場台詞缺少原因：${key}`);
  }
  const lines = page.lines.map((line) => line.map((run) => run.text).join(""));
  const source: DialogueTextSource = {
    kind: "characterDialogue",
    ...dialogue.developerTextOwner,
    path: isDepartureReason ? ["leaving", key] : [key],
    lines,
    label: `別れ台詞：${key}`,
  };
  return withDeveloperTextSources(page, [source]);
}

/** Resolves CE60's departure branch solely from the current character's schedule transition. */
export function resolveScheduleDepartureReason(
  beforeState: GameState,
  afterState: GameState,
  characterId: string,
): DepartureReason | null {
  const definition = characterScheduleDefinitions[characterId];
  if (!definition) return null;
  const beforeClock = getWorldClockFromState(beforeState);
  const afterClock = getWorldClockFromState(afterState);
  if (beforeClock.timeBand === afterClock.timeBand) return null;
  const beforeSlot = resolveScheduleSlot(definition, beforeState, beforeClock);
  const nextSlot = resolveScheduleSlot(definition, afterState, afterClock);
  if (!nextSlot) return beforeSlot ? "otherDestination" : null;
  if (nextSlot.arrivalReason) return nextSlot.arrivalReason;
  if (!beforeSlot || beforeSlot.locationId !== nextSlot.locationId) return "otherDestination";
  return null;
}

export function canOfferDepartureChoice(gameState: GameState, characterId: string) {
  return !gameState.characters[characterId]?.relationship.charmed
    && !gameState.characters[characterId]?.relationship.allegiance?.includes("player");
}

export type DepartureBoundaryDecision =
  | { readonly kind: "offer"; readonly reason: DepartureReason }
  | { readonly kind: "finalChoice"; readonly reason: DepartureReason }
  | { readonly kind: "continueExempt"; readonly extensionEndsAtTurn: number }
  | null;

/**
 * CE19 → CE20 departure priority. State29 means the current contact has
 * already been retained once, so later schedule changes cannot create a new
 * first-retention offer. Charm/servant targets keep CE19's automatic
 * twelve-turn postponement while that exception remains active.
 */
export function resolveDepartureBoundary(
  gameState: GameState,
  characterId: string,
  options: {
    readonly extended: boolean;
    readonly departureReason?: DepartureReason;
    readonly extensionEndsAtTurn?: number;
    readonly scheduleReason: DepartureReason | null;
  },
): DepartureBoundaryDecision {
  const canLeaveNormally = canOfferDepartureChoice(gameState, characterId);
  if (options.extended) {
    const expired = options.extensionEndsAtTurn === undefined
      || hasDepartureExtensionExpired(gameState.world.totalTurns, options.extensionEndsAtTurn);
    if (!expired) return null;
    if (canLeaveNormally) {
      return {
        kind: "finalChoice",
        reason: options.departureReason ?? options.scheduleReason ?? "otherDestination",
      };
    }
    const previousDeadline = options.extensionEndsAtTurn ?? gameState.world.totalTurns;
    const elapsedIntervals = Math.floor(
      Math.max(0, gameState.world.totalTurns - previousDeadline) / DEPARTURE_EXTENSION_TURNS,
    ) + 1;
    return {
      kind: "continueExempt",
      extensionEndsAtTurn: previousDeadline + elapsedIntervals * DEPARTURE_EXTENSION_TURNS,
    };
  }
  return options.scheduleReason !== null && canLeaveNormally
    ? { kind: "offer", reason: options.scheduleReason }
    : null;
}

/** CE19: an ordinary conversation is interrupted when the target has left the source location. */
export function mustOfferDepartureChoice(
  gameState: GameState,
  characterId: string,
  sourceLocationId: string,
  isPresentAtSource: (state: GameState, characterId: string, locationId: string) => boolean,
) {
  return canOfferDepartureChoice(gameState, characterId)
    && !isPresentAtSource(gameState, characterId, sourceLocationId);
}

/**
 * CE20 cmd69–131. Legacy param(7) / param(5) both use 101 as zero, so
 * `param(7) + param(5) - 202` is the web state's affection + submission.
 * CE20 then adds the current target's temporary arousal (V41), applies scene
 * atmosphere and target mood separately, subtracts the work penalty and the
 * 80-point minimum, then compares the result with a 1–100 roll.
 */
export function resolveDepartureRetention(
  gameState: GameState,
  characterId: string,
  departureReason: DepartureReason,
  targetArousal: number,
  atmosphere: Atmosphere,
  random: number = Math.random(),
) {
  const character = gameState.characters[characterId];
  if (!character) return false;
  let chance = character.parameters.affection
    + character.parameters.submission
    + targetArousal;
  if (departureReason === "work") chance -= 50;
  if (atmosphere === "happy" || atmosphere === "romantic") chance += 5;
  if (atmosphere === "sad") chance -= 20;
  if (character.mood === "happy" || character.mood === "fluttered") chance += 5;
  if (character.mood === "sad" || character.mood === "displeased") chance -= 20;
  if (character.mood === "erotic") chance += 10;
  chance = Math.max(0, Math.min(90, chance - 80));
  return random * 100 < chance;
}

/**
 * CE20 cmd61–68 applies these effects before calculating the retention roll:
 * V13=1 / V14=-2 through CE16, target submission +2, and target affection +1
 * unless the target is already charmed.
 */
export function applyDepartureRetentionAttemptEffects(
  gameState: GameState,
  characterId: string,
) {
  const character = gameState.characters[characterId];
  if (!character) return gameState;
  return {
    ...gameState,
    protagonist: {
      ...gameState.protagonist,
      activityAxis: gameState.protagonist.activityAxis + 1,
      coldAxis: gameState.protagonist.coldAxis - 2,
    },
    characters: {
      ...gameState.characters,
      [characterId]: {
        ...character,
        parameters: {
          ...character.parameters,
          submission: applyRelationshipDelta(character.parameters.submission, 2),
          affection: character.relationship.charmed
            ? character.parameters.affection
            : applyRelationshipDelta(character.parameters.affection, 1),
        },
      },
    },
  };
}

export function resolveDepartureRetentionAttempt(
  gameState: GameState,
  characterId: string,
  departureReason: DepartureReason,
  targetArousal: number,
  atmosphere: Atmosphere,
  random: number = Math.random(),
) {
  const nextGameState = applyDepartureRetentionAttemptEffects(gameState, characterId);
  return {
    gameState: nextGameState,
    accepted: resolveDepartureRetention(
      nextGameState,
      characterId,
      departureReason,
      targetArousal,
      atmosphere,
      random,
    ),
  };
}
