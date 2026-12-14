import { CommonConversationDialogue } from "../content/commonDialogue";
import { characterCatalog, resolveCharacterFirstPerson } from "./characterCatalog";
import {
  characterDialogueSource,
  commonDialogueSource,
  resolveGreetingRelationshipType,
  resolveCharacterDialogueVariables,
  withDeveloperTextSources,
  type DialoguePageContent,
} from "./dialogue";
import {
  selectPlaceLines,
  selectTopicLines,
  resolveLegacyMoodChange,
  type CharacterConversationDialogue,
  type ConversationCommandId,
  type ConversationHistoryCommandId,
} from "./conversation";
import type { Atmosphere } from "./locations";
import { resolveProtagonistPersonalityType } from "./protagonistPersonality";
import {
  applyRelationshipDelta,
  normalizeDevelopmentParameters,
  type CharacterParameters,
  type GameState,
  type PreferredProtagonistType,
  type RandomSource,
} from "./state";
import { resolveDateAvailability, type DateAvailabilitySnapshot } from "./dateAvailability";
import type { ChoiceDefinition } from "./choice";
import type { DateStartRequest } from "./dateInvitations";
import { applyDateSpotProtagonistChoice } from "./dateSpotCommonRules";
import { DATE_FLOW_IMPLEMENTATION_READY } from "./dateFlowGate";

export type CharacterInitiativeActionId = -11 | -12 | -13 | 1 | 2 | 3 | 4 | 5 | 7 | 11 | 12 | 13 | 14 | 19 | 22 | 26 | 151 | 153;
export type CharacterInitiativeUsedKey = "place" | "trend" | "hobby" | "loveQuestion" | "intimateQuestion" | "kindPraise" | "subtleTouch" | "holdHands" | "affection" | "inviteDate";
export type CharacterInitiativeUsed = Partial<Record<CharacterInitiativeUsedKey, true>>;

export interface CharacterInitiativeDecision {
  actionId: CharacterInitiativeActionId;
  witnessKey?: "conversation" | "date" | "intimacy" | "servantIntimacy";
  /** CE19 captures CE121 before the following CE59 turn; never recompute in CE20. */
  dateInvitation?: DateAvailabilitySnapshot;
}

export interface CharacterInitiativeRuntime {
  actionId: CharacterInitiativeActionId;
  promptKey: string;
  choiceGroup: keyof typeof CommonConversationDialogue.initiative.choices | null;
  dateInvitation?: DateAvailabilitySnapshot;
}

export type CharacterInitiativeChoice = ChoiceDefinition;

export interface CharacterInitiativeBeginning {
  gameState: GameState;
  runtime: CharacterInitiativeRuntime;
  pages: DialoguePageContent[];
  choices: CharacterInitiativeChoice[];
  used: CharacterInitiativeUsed;
  completedWithoutReply: boolean;
}

export interface CharacterInitiativeReplyResolution {
  gameState: GameState;
  pages: DialoguePageContent[];
  /** Consumed after reaction pages finish, using the captured CE19 deadline. */
  dateStart?: DateStartRequest;
}

interface SelectionContext {
  previousCommandId?: ConversationHistoryCommandId | null;
  previousOutcome?: string | null;
  atmosphere: Atmosphere;
  used: CharacterInitiativeUsed;
  inEscortedInteraction?: boolean;
  privateSpace?: boolean;
  random?: RandomSource;
}

interface BeginContext {
  locationId?: string;
  locationName?: string;
  usedPlaceSpecific?: boolean;
  random?: RandomSource;
}

const fallbackRandom: RandomSource = {
  nextIntInclusive(minimum, maximum) {
    return Math.floor(Math.random() * (maximum - minimum + 1)) + minimum;
  },
};

const actionUsedKey: Partial<Record<CharacterInitiativeActionId, CharacterInitiativeUsedKey>> = {
  1: "place", 2: "trend", 3: "hobby", 4: "loveQuestion", 5: "intimateQuestion",
  7: "kindPraise", 11: "subtleTouch", 12: "holdHands", 19: "affection", 26: "inviteDate",
};

const legacyPreviousId: Record<ConversationHistoryCommandId, number> = {
  "invite:date": 26,
  "invite:private": 27,
  "talk:place": 1, "talk:trend": 2, "talk:hobby": 3, "talk:love": 4, "talk:erotic": 5,
  "compliment:cute": 6, "compliment:kind": 7, "compliment:cool": 8, "compliment:beautiful": 9, "compliment:effort": 10,
  "touch:subtle": 11, "touch:gentle": 12, "touch:hug": 13, "touch:kiss": 14,
  "love:hint": 16, "love:joking": 17, "love:pressure": 18, "love:straight": 19, "love:passionate": 20,
  "tease:light": 21, "tease:scold": 22, "tease:hurt": 23, "tease:eroticCommand": 24, "tease:humiliatingCommand": 25,
};

function legacyPersonality(characterId: string) {
  const speech = characterCatalog[characterId]?.speechProfileId ?? "";
  if (speech.startsWith("timid")) return "timid";
  if (speech.startsWith("energetic")) return "energetic";
  if (speech.startsWith("stern")) return "stern";
  if (speech.startsWith("strong")) return "assertive";
  if (speech.startsWith("cool")) return "cool";
  if (speech.startsWith("sensual")) return "sexy";
  return "unknown";
}

function personalityAdjustment(characterId: string) {
  const personality = legacyPersonality(characterId);
  if (personality === "timid") return 15;
  if (personality === "energetic") return -10;
  if (personality === "stern") return 20;
  if (personality === "cool") return 10;
  if (personality === "sexy") return -20;
  return 0;
}

function passesInitiative(initiative: number, upper: number, random: RandomSource) {
  return random.nextIntInclusive(1, upper) <= initiative;
}

function weightedChoice<T>(candidates: readonly { value: T; weight: number }[], random: RandomSource): T | null {
  const total = candidates.reduce((sum, candidate) => sum + candidate.weight, 0);
  if (total <= 0) return null;
  let draw = random.nextIntInclusive(1, total);
  for (const candidate of candidates) {
    draw -= candidate.weight;
    if (draw <= 0) return candidate.value;
  }
  return candidates.at(-1)?.value ?? null;
}

function isPlayerServant(gameState: GameState, characterId: string) {
  return gameState.characters[characterId]?.relationship.allegiance === "player";
}

function isChatPrevious(previous: number) {
  return previous <= 12 || previous === 16 || previous === 17;
}

function hasSuccessfulSubtleTouch(previousCommandId: ConversationHistoryCommandId | null | undefined, previousOutcome: string | null | undefined) {
  return previousCommandId === "touch:subtle" && previousOutcome === "accepted";
}

function available(used: CharacterInitiativeUsed, key: CharacterInitiativeUsedKey) {
  return used[key] !== true;
}

/** CE19 cmd95–145: consume once after deadline/departure checks, before Charm/history. */
export function resolveCharacterInitiativeSelection(state: GameState, characterId: string, context: SelectionContext) {
  const character = state.characters[characterId];
  const progress = { ...character.eventProgress };
  const { affection, desire, submission } = character.parameters;
  let witnessKey: CharacterInitiativeDecision["witnessKey"];
  let actionId: -11 | -12 | -13 = -11;
  const romantic = character.relationship.allegiance !== "player" && affection >= 40 && affection >= desire && affection >= submission;
  if (progress.intimacyWitnessMemory === true) {
    progress.intimacyWitnessMemory = false;
    progress.dateWitnessMemory = false;
    progress.conversationWitnessMemory = false;
    progress.specialDateWitnessMemory = false;
    if (affection >= 20) {
      if (progress.specialIntimacyWitnessMemory === true) throw new Error("Special witness dialogue requires its Phase 11 source.");
      witnessKey = character.relationship.allegiance === "player" ? "servantIntimacy" : "intimacy";
      actionId = -13;
    } else progress.specialIntimacyWitnessMemory = false;
  } else if (progress.dateWitnessMemory === true) {
    progress.dateWitnessMemory = false;
    progress.conversationWitnessMemory = false;
    if (romantic) {
      if (progress.specialDateWitnessMemory === true) throw new Error("Special date witness dialogue requires its Phase 11 source.");
      witnessKey = "date"; actionId = -12;
    } else progress.specialDateWitnessMemory = false;
  } else if (progress.conversationWitnessMemory === true) {
    progress.conversationWitnessMemory = false;
    if (romantic) witnessKey = "conversation";
  }
  const gameState = { ...state, characters: { ...state.characters, [characterId]: { ...character, eventProgress: progress } } };
  const decision: CharacterInitiativeDecision | null = witnessKey ? { actionId, witnessKey } : selectCharacterInitiative(gameState, characterId, context);
  return { gameState, decision };
}

/** Only the consumed memory crosses CE59; preserve all post-turn world/character changes. */
export function applyConsumedWitnessMemory(current: GameState, selected: GameState, characterId: string): GameState {
  const character = current.characters[characterId];
  const eventProgress = { ...character.eventProgress };
  for (const key of ["intimacyWitnessMemory", "dateWitnessMemory", "conversationWitnessMemory", "specialDateWitnessMemory", "specialIntimacyWitnessMemory"])
    if (key in selected.characters[characterId].eventProgress) eventProgress[key] = selected.characters[characterId].eventProgress[key];
  return { ...current, characters: { ...current.characters, [characterId]: { ...character, eventProgress } } };
}

export function selectCharacterInitiative(
  gameState: GameState,
  characterId: string,
  context: SelectionContext,
): CharacterInitiativeDecision | null {
  const character = gameState.characters[characterId];
  if (!character || character.relationship.charmed) return null;
  const random = context.random ?? fallbackRandom;
  const previous = context.previousCommandId ? legacyPreviousId[context.previousCommandId] : 0;
  if ((previous >= 21 && previous <= 44) || previous === 161) return null;
  const { affection: A, desire: D, initiative: I } = character.parameters;
  const sKink = character.kinkType === "S";
  const inEscortedInteraction = context.inEscortedInteraction ?? false;

  if (A <= -10 && (context.atmosphere === "awkward" || context.atmosphere === "fear") && !inEscortedInteraction) {
    const chance = Math.max(0, Math.min(100, I + (sKink ? 10 : 0) + (-10 - A)));
    return random.nextIntInclusive(1, 100) <= chance ? { actionId: 22 } : null;
  }
  if (A < 0) return null;

  const h = 50 + personalityAdjustment(characterId);
  const l = 20 + personalityAdjustment(characterId);
  const romantic = context.atmosphere === "romantic";
  const desireAtmosphere = context.atmosphere === "desire";
  const happy = context.atmosphere === "happy";
  const playerServant = isPlayerServant(gameState, characterId);
  const desireType = resolveGreetingRelationshipType(character) === "desire";

  if (previous === 12 && (happy || romantic) && A >= 40 && available(context.used, "kindPraise") && passesInitiative(I, 108, random)) {
    return { actionId: 7 };
  }

  if (isChatPrevious(previous)) {
    if ((romantic || desireAtmosphere) && passesInitiative(I, 108, random)) {
      const intimatePrevious = previous === 4 || previous === 5 || hasSuccessfulSubtleTouch(context.previousCommandId, context.previousOutcome);
      const candidates: { value: CharacterInitiativeActionId; weight: number }[] = [];
      if (intimatePrevious && A >= h + 12 && (character.relationship.hasKissedProtagonist || character.history.initiallyExperienced || sKink)) candidates.push({ value: 14, weight: 1 });
      if (intimatePrevious && A >= h + 8) candidates.push({ value: 13, weight: 1 });
      if (A >= h + 4 && available(context.used, "holdHands")) candidates.push({ value: 12, weight: 1 });
      if (A >= h + 4 && available(context.used, "affection")) candidates.push({ value: playerServant && desireType ? 12 : 19, weight: 1 });
      const selected = weightedChoice(candidates.filter((candidate, index, all) => all.findIndex((entry) => entry.value === candidate.value) === index), random);
      if (selected !== null) return { actionId: selected };
    }
    if (inEscortedInteraction) return null;
    if ((happy || romantic) && passesInitiative(I, 108, random)) {
      const candidates: { value: CharacterInitiativeActionId; weight: number }[] = [];
      if (A >= l + 10 && available(context.used, "intimateQuestion")) candidates.push({ value: 5, weight: 4 });
      if (A >= l + 5 && available(context.used, "subtleTouch")) candidates.push({ value: 11, weight: 2 });
      const dateInvitation = A >= l && available(context.used, "inviteDate") && !character.daily.dated
        ? resolveDateAvailability(gameState, characterId) : null;
      if (dateInvitation?.reason === "available") candidates.push({ value: 26, weight: 1 });
      if (A >= l && available(context.used, "loveQuestion")) candidates.push({ value: 4, weight: 1 });
      const selected = weightedChoice(candidates, random);
      if (selected !== null) return selected === 26
        ? { actionId: selected, dateInvitation: dateInvitation! }
        : { actionId: selected };
    }
    if ((context.atmosphere === "normal" || happy) && passesInitiative(I, 108, random)) {
      const candidates = ([1, 2, 3] as const)
        .filter((actionId) => available(context.used, actionUsedKey[actionId]!))
        .map((value) => ({ value, weight: 1 }));
      const selected = weightedChoice(candidates, random);
      if (selected !== null) return { actionId: selected };
    }
    return null;
  }

  if (desireAtmosphere && passesInitiative(I, (context.privateSpace ?? gameState.world.locationPrivacy === "secluded") ? 108 : 156, random)) {
    if (D >= 60 && character.relationship.hasBeenIntimateWithProtagonist && A >= h + 20) {
      return { actionId: D >= 80 ? weightedChoice([{ value: 151 as const, weight: 1 }, { value: 153 as const, weight: 1 }], random)! : 151 };
    }
  }
  if (previous >= 150) return null;
  if ((romantic || desireAtmosphere) && A >= h + 4 && passesInitiative(I, 108, random)) {
    const candidates: { value: CharacterInitiativeActionId; weight: number }[] = [];
    if (available(context.used, "holdHands")) candidates.push({ value: 12, weight: 1 });
    if (available(context.used, "affection")) candidates.push({ value: playerServant && desireType ? 12 : 19, weight: 1 });
    const selected = weightedChoice(candidates.filter((candidate, index, all) => all.findIndex((entry) => entry.value === candidate.value) === index), random);
    if (selected !== null) return { actionId: selected };
  }
  return null;
}

function promptKeyFor(actionId: CharacterInitiativeActionId, gameState: GameState, characterId: string, random: RandomSource) {
  const character = gameState.characters[characterId];
  if (actionId === 4) return random.nextIntInclusive(0, 1) === 0 ? "loveQuestion.type" : "loveQuestion.age";
  if (actionId === 5) {
    const development = character.parameters.development;
    const canAskThird = character.parameters.affection >= 40 && development.a + development.m + development.p + development.b >= 200;
    return `intimateQuestion.${random.nextIntInclusive(0, canAskThird ? 2 : 1)}`;
  }
  if (actionId === 19) {
    const servantContext = isPlayerServant(gameState, characterId)
      && (resolveGreetingRelationshipType(character) === "submission" || resolveGreetingRelationshipType(character) === "love" && random.nextIntInclusive(0, 1) === 0);
    return servantContext ? "affection.servant" : "affection.love";
  }
  return `action${actionId}`;
}

function choiceGroupFor(actionId: CharacterInitiativeActionId, promptKey: string): CharacterInitiativeRuntime["choiceGroup"] {
  if (actionId >= 1 && actionId <= 3) return "topicReply";
  if (actionId === 4) return promptKey.endsWith("type") ? "loveType" : "age";
  if (actionId === 5) return `intimate${promptKey.at(-1)}` as "intimate0" | "intimate1" | "intimate2";
  if (actionId === 7) return "kindPraise";
  if (actionId === 11) return "subtleTouch";
  if (actionId === 12 || actionId === 13 || actionId === 14) return "contact";
  if (actionId === 19) return "affection";
  if (actionId === 22) return null;
  if (actionId === 26) return "inviteDate";
  return actionId === 151 ? "action151" : "action153";
}

function replaceVariables(line: string, gameState: GameState, characterId: string, characterName: string, locationName?: string) {
  return line
    .replaceAll("{{protagonist}}", gameState.protagonist.name)
    .replaceAll("{{target}}", characterName)
    .replaceAll("{{firstPerson}}", resolveCharacterFirstPerson(characterId))
    .replaceAll("{{locationName}}", locationName ?? "");
}

function action151PromptTone(characterId: string) {
  const personality = legacyPersonality(characterId);
  if (personality === "timid") return "reserved";
  if (personality === "sexy") return "subtle";
  if (personality === "stern" || personality === "assertive") return "hesitant";
  return "suggestive";
}

function authoredPage(dialogue: CharacterConversationDialogue, promptKey: string, gameState: GameState, characterName: string, locationName?: string) {
  const entry = dialogue.initiative?.prompts[promptKey];
  if (!entry) throw new Error(`Missing initiative prompt: ${dialogue.developerTextOwner.characterId}:${promptKey}`);
  const page = {
    lines: entry.lines.map((line) => [{ text: replaceVariables(line, gameState, dialogue.developerTextOwner.characterId, characterName, locationName) }]),
    portraitExpression: entry.expression,
  };
  return withDeveloperTextSources(page, [characterDialogueSource(dialogue.developerTextOwner, dialogue, entry.lines, `角色主動：${promptKey}`)]);
}

function commonAuthoredPage(
  key: keyof typeof CommonConversationDialogue.initiative.prompts,
  gameState: GameState,
  characterId: string,
  characterName: string,
  expression = 5,
) {
  const lines = CommonConversationDialogue.initiative.prompts[key];
  const keyText = String(key);
  const narrationStartsAt = keyText === "subtleTouch" || keyText === "hug" || keyText === "kiss"
    ? 0
    : keyText.startsWith("action151.") || keyText.startsWith("action153.") ? 1 : Number.POSITIVE_INFINITY;
  const page = {
    lines: lines.map((line, index) => [{
      text: replaceVariables(line, gameState, characterId, characterName),
      ...(index >= narrationStartsAt ? { emphasis: "narration" as const } : {}),
    }]),
    portraitExpression: expression,
  };
  return withDeveloperTextSources(page, [commonDialogueSource(CommonConversationDialogue.developerTextOwner, CommonConversationDialogue, lines, `角色主動共通：${key}`)]);
}

function mergePages(first: DialoguePageContent, second: DialoguePageContent, commonFirst = false) {
  const ordered = commonFirst ? [second, first] : [first, second];
  return {
    ...first,
    lines: ordered.flatMap((page) => page.lines),
    portraitExpression: first.portraitExpression ?? second.portraitExpression,
    developerTextSources: ordered.flatMap((page) => page.developerTextSources ?? []),
  };
}

function topicPromptPages(dialogue: CharacterConversationDialogue, actionId: 1 | 2 | 3, gameState: GameState, characterId: string, characterName: string, context: BeginContext) {
  const character = gameState.characters[characterId];
  const random = context.random ?? fallbackRandom;
  const lines = actionId === 1
    ? selectPlaceLines(character, dialogue.talk.place, context.locationId, context.locationName)
    : selectTopicLines(character, dialogue.talk[actionId === 2 ? "trend" : "hobby"], random);
  const replaced = lines.map((line) => replaceVariables(line, gameState, characterId, characterName, context.locationName));
  const source = characterDialogueSource(dialogue.developerTextOwner, dialogue, lines, `角色主動話題：${actionId}`);
  const pages: DialoguePageContent[] = [];
  for (let start = 0; start < replaced.length; start += 4) {
    pages.push(withDeveloperTextSources({
      lines: replaced.slice(start, start + 4).map((text) => [{ text }]),
      // CE26／CE27 initialize V10 to 0 for normal self-initiated topics.
      portraitExpression: 0,
    }, [source]));
  }
  return pages;
}

export function initiativeChoiceDefinitions(group: NonNullable<CharacterInitiativeRuntime["choiceGroup"]>): ChoiceDefinition[] {
  return CommonConversationDialogue.initiative.choices[group].map((label, index) => ({
    id: `initiative-reply-${index}`,
    label,
    ...(group === "inviteDate" && index === 0 ? { disabled: !DATE_FLOW_IMPLEMENTATION_READY } : {}),
  }));
}

function choicesFor(group: NonNullable<CharacterInitiativeRuntime["choiceGroup"]>, characterName: string) {
  return initiativeChoiceDefinitions(group).map((choice) => ({
    ...choice,
    label: choice.label.replaceAll("{{target}}", characterName),
  }));
}

export function beginCharacterInitiative(
  gameState: GameState,
  characterId: string,
  characterName: string,
  dialogue: CharacterConversationDialogue,
  decision: CharacterInitiativeDecision,
  used: CharacterInitiativeUsed,
  context: BeginContext = {},
): CharacterInitiativeBeginning {
  if (decision.witnessKey) {
    const entries = dialogue.witness?.[decision.witnessKey];
    if (!entries?.length) throw new Error(`Missing original witness prompt: ${characterId}/${decision.witnessKey}`);
    return { gameState, runtime: { actionId: decision.actionId, promptKey: `witness.${decision.witnessKey}`, choiceGroup: decision.actionId === -13 ? "witnessIntimacy" : "witnessChat" },
      pages: entries.map((entry) => withDeveloperTextSources({
        lines: entry.lines.map((line) => [{ text: resolveCharacterDialogueVariables(line, gameState, characterId) }]),
        portraitExpression: entry.expression,
      }, [characterDialogueSource(dialogue.developerTextOwner, dialogue, entry.lines, `目撃：${decision.witnessKey}`)])),
      choices: choicesFor(decision.actionId === -13 ? "witnessIntimacy" : "witnessChat", characterName), used, completedWithoutReply: false };
  }
  if (!dialogue.initiative) throw new Error(`Missing initiative dialogue for ${characterId}`);
  const random = context.random ?? fallbackRandom;
  const promptKey = promptKeyFor(decision.actionId, gameState, characterId, random);
  const choiceGroup = choiceGroupFor(decision.actionId, promptKey);
  if (decision.actionId === 26 && (!decision.dateInvitation
    || decision.dateInvitation.characterId !== characterId
    || decision.dateInvitation.reason !== "available")) {
    throw new Error("Date initiative requires its original CE19 availability snapshot.");
  }
  const runtime: CharacterInitiativeRuntime = {
    actionId: decision.actionId, promptKey, choiceGroup,
    ...(decision.actionId === 26 ? { dateInvitation: decision.dateInvitation } : {}),
  };
  const key = actionUsedKey[decision.actionId];
  const nextUsed = key ? { ...used, [key]: true } : used;
  let promptPages: DialoguePageContent[];
  if (decision.actionId >= 1 && decision.actionId <= 3) {
    promptPages = topicPromptPages(dialogue, decision.actionId as 1 | 2 | 3, gameState, characterId, characterName, context);
  } else if (decision.actionId === 151 || decision.actionId === 153) {
    const key = `action${decision.actionId}.${action151PromptTone(characterId)}` as keyof typeof CommonConversationDialogue.initiative.prompts;
    promptPages = [commonAuthoredPage(key, gameState, characterId, characterName)];
  } else {
    let promptPage = authoredPage(dialogue, promptKey, gameState, characterName, context.locationName);
    if (decision.actionId === 11) promptPage = mergePages(promptPage, commonAuthoredPage("subtleTouch", gameState, characterId, characterName), false);
    if (decision.actionId === 13) promptPage = mergePages(promptPage, commonAuthoredPage("hug", gameState, characterId, characterName), legacyPersonality(characterId) === "stern");
    if (decision.actionId === 14 && legacyPersonality(characterId) === "stern") promptPage = mergePages(promptPage, commonAuthoredPage("kiss", gameState, characterId, characterName), true);
    promptPages = [promptPage];
  }
  if (decision.actionId !== 22) {
    return { gameState, runtime, pages: promptPages, choices: choiceGroup ? choicesFor(choiceGroup, characterName) : [], used: nextUsed, completedWithoutReply: false };
  }
  const character = gameState.characters[characterId];
  const parameters = mutateParameters(character.parameters, { affection: -1, submission: -1, initiative: 2 });
  return {
    gameState: replaceCharacterParameters(gameState, characterId, parameters),
    runtime,
    pages: promptPages,
    choices: [],
    used: nextUsed,
    completedWithoutReply: true,
  };
}

function mutateParameters(parameters: CharacterParameters, deltas: Partial<Record<"affection" | "desire" | "submission" | "initiative", number>>) {
  return normalizeDevelopmentParameters({
    ...parameters,
    affection: applyRelationshipDelta(parameters.affection, deltas.affection ?? 0),
    desire: applyRelationshipDelta(parameters.desire, deltas.desire ?? 0),
    submission: applyRelationshipDelta(parameters.submission, deltas.submission ?? 0),
    initiative: parameters.initiative + (deltas.initiative ?? 0),
  });
}

function replaceCharacterParameters(gameState: GameState, characterId: string, parameters: CharacterParameters, extra: Partial<GameState["characters"][string]> = {}) {
  const character = gameState.characters[characterId];
  return { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, ...extra, parameters } } };
}

function withProtagonistAxes(gameState: GameState, activityDelta: number, coldDelta: number) {
  return { ...gameState, protagonist: {
    ...gameState.protagonist,
    activityAxis: applyRelationshipDelta(gameState.protagonist.activityAxis, activityDelta),
    coldAxis: applyRelationshipDelta(gameState.protagonist.coldAxis, coldDelta),
  } };
}

function preferenceBonus(gameState: GameState, characterId: string, forced?: PreferredProtagonistType) {
  const character = gameState.characters[characterId];
  const protagonistType = forced ?? resolveProtagonistPersonalityType(gameState);
  return protagonistType === character.preferredProtagonistType ? 1 : forced ? -1 : 0;
}

function reactionPage(dialogue: CharacterConversationDialogue, reactionId: number, gameState: GameState, characterId: string, fallback: DialoguePageContent) {
  if (reactionId === 0) return fallback;
  const entry = dialogue.initiative?.reactions[reactionId];
  if (!entry || entry.lines.length === 0) return fallback;
  const character = gameState.characters[characterId];
  const expression = character.relationship.charmed && entry.expression < 5 && entry.expression !== 2 && entry.expression !== 3 ? 5 : entry.expression;
  const page = {
    lines: entry.lines.map((text) => [{ text }]),
    portraitExpression: expression,
  };
  return withDeveloperTextSources(page, [characterDialogueSource(dialogue.developerTextOwner, dialogue, entry.lines, `CE127 反応 ${reactionId}`)]);
}

function topicResultPage(kind: "great" | "moderate" | "weak") {
  const lines = CommonConversationDialogue.initiative.topicResult[kind];
  return withDeveloperTextSources({
    speaker: "",
    lines: lines.map((text) => [{ text, emphasis: "narration" as const }]),
  }, [commonDialogueSource(CommonConversationDialogue.developerTextOwner, CommonConversationDialogue, lines, "角色主動話題結果")]);
}

function resolveTopicReply(gameState: GameState, characterId: string, reply: number, atmosphere: Atmosphere, random: RandomSource) {
  let state = gameState;
  let deltas: Parameters<typeof mutateParameters>[1] = {};
  let score = 0;
  if (reply === 0) { deltas = { initiative: 1 }; score = random.nextIntInclusive(30, 40); }
  if (reply === 1) {
    state = withProtagonistAxes(state, 1, -1); deltas = { initiative: 1 }; score = random.nextIntInclusive(20, 70);
    const preference = state.characters[characterId].preferredProtagonistType;
    if (preference === "dom" || preference === "cool") score -= random.nextIntInclusive(0, 10);
    if (preference === "bright") score += random.nextIntInclusive(0, 20);
    if (legacyPersonality(characterId) === "energetic") score += 10;
  }
  if (reply === 2) { state = withProtagonistAxes(state, -1, -1); deltas = { initiative: 1 }; score = random.nextIntInclusive(40, 80); }
  if (reply === 3) {
    state = withProtagonistAxes(state, 1, 1); deltas = { initiative: -2 }; score = random.nextIntInclusive(20, 70);
    const character = state.characters[characterId];
    if (character.kinkType === "M") score += random.nextIntInclusive(0, 20);
    if (character.preferredProtagonistType === "dom") score += random.nextIntInclusive(0, 10);
    if (character.kinkType === "S") score -= random.nextIntInclusive(0, 10);
    if (legacyPersonality(characterId) === "stern") score -= random.nextIntInclusive(0, 10);
  }
  if (reply === 4) { state = withProtagonistAxes(state, 0, 1); deltas = { affection: -1, initiative: -5 }; score = 0; }
  let parameters = mutateParameters(state.characters[characterId].parameters, deltas);
  if (score === 0) {
    if (atmosphere === "happy") score += 10;
    const n = Math.floor(Math.max(parameters.affection, 0) / 3);
    if (n > 0) score += random.nextIntInclusive(0, n - 1);
  }
  const kind = score >= 80 ? "great" : score >= 40 ? "moderate" : "weak";
  parameters = mutateParameters(parameters, { affection: score >= 40 ? 1 : -1 });
  return { gameState: replaceCharacterParameters(state, characterId, parameters), page: topicResultPage(kind) };
}

function parseReplyIndex(choiceId: string) {
  const match = /^initiative-reply-(\d+)$/u.exec(choiceId);
  return match ? Number(match[1]) : -1;
}

/** CE20 cmd280–466. These replies are part of the existing actor turn, with no new CE59. */
function resolveWitnessReply(state: GameState, id: string, dialogue: CharacterConversationDialogue, action: CharacterInitiativeActionId,
  reply: number, fallback: DialoguePageContent, random: RandomSource): CharacterInitiativeReplyResolution {
  if (reply > 4) throw new Error("Invalid witness reply.");
  const intimate = action === -13, character = state.characters[id], charmed = character.relationship.charmed;
  let parameters = { ...character.parameters }, reaction = 0, code: 1 | 2 | 21 | 22 | undefined, score = 0;
  const delta = (values: Partial<Record<"affection" | "desire" | "submission", number>>) => { parameters = mutateParameters(parameters, values); };
  if (reply === 0) {
    if (intimate) delta({ desire: -1, submission: -1 });
    else { state = applyDateSpotProtagonistChoice(state, { style: "gentle" }); delta({ submission: -1 }); }
    reaction = intimate ? 20 : 1; code = 1;
  } else if (reply === 1) {
    state = applyDateSpotProtagonistChoice(state, { coldDelta: -2 });
    if (parameters.affection >= 60 || charmed) {
      delta({ affection: charmed ? 0 : 1, submission: intimate ? -2 : -1, desire: intimate ? 2 : 0 });
      reaction = 52; code = intimate ? 22 : 2; score = intimate ? parameters.affection - 20 : 100;
    } else {
      delta({ submission: -2 }); reaction = 50; code = 21; score = parameters.affection - (intimate ? 40 : 30);
    }
  } else if (reply === 2) {
    state = applyDateSpotProtagonistChoice(state, intimate ? { style: "dom" } : { coldDelta: 1 });
    delta({ desire: intimate ? 1 : -1, submission: 1, affection: intimate && !charmed ? -2 : 0 });
    reaction = 51; if (intimate) { code = 2; score = parameters.affection; }
  } else if (reply === 3) {
    state = applyDateSpotProtagonistChoice(state, { coldDelta: 3 });
    delta({ affection: charmed ? 0 : intimate ? -3 : -2, submission: 1 });
    reaction = 41; code = 21; score = parameters.affection - (intimate ? 60 : 40);
  } else {
    state = applyDateSpotProtagonistChoice(state, { activityDelta: -2 });
    delta({ affection: charmed ? 0 : intimate ? -2 : -1 }); code = 1;
  }
  state = replaceCharacterParameters(state, id, parameters);
  // CE127 selects its expression before CE21 changes the mood.
  const page = reactionPage(dialogue, reaction, state, id, fallback);
  if (code !== undefined) state = { ...state, characters: { ...state.characters, [id]: {
    ...state.characters[id], mood: resolveLegacyMoodChange(character.mood, code, score, random),
  } } };
  return { gameState: state, pages: [page] };
}

export function resolveCharacterInitiativeReply(
  gameState: GameState,
  characterId: string,
  characterName: string,
  dialogue: CharacterConversationDialogue,
  runtime: CharacterInitiativeRuntime,
  choiceId: string,
  atmosphere: Atmosphere,
  fallbackPage: DialoguePageContent,
  random: RandomSource = fallbackRandom,
): CharacterInitiativeReplyResolution {
  const reply = parseReplyIndex(choiceId);
  if (reply < 0 || !runtime.choiceGroup) throw new Error(`Invalid initiative reply: ${choiceId}`);
  if (runtime.actionId === -11 || runtime.actionId === -12 || runtime.actionId === -13)
    return resolveWitnessReply(gameState, characterId, dialogue, runtime.actionId, reply, fallbackPage, random);
  if (runtime.actionId === 26 && reply > 2) throw new Error("Invalid date invitation reply.");
  if (runtime.actionId === 26 && reply === 0 && (!runtime.dateInvitation
    || runtime.dateInvitation.characterId !== characterId || runtime.dateInvitation.reason !== "available"
    || gameState.characters[characterId]?.daily.dated || gameState.characters[characterId]?.existence === "eliminated")) {
    throw new Error("Date acceptance requires its original available CE19 snapshot and an eligible target.");
  }
  if (runtime.actionId >= 1 && runtime.actionId <= 3) {
    const result = resolveTopicReply(gameState, characterId, reply, atmosphere, random);
    return { gameState: result.gameState, pages: [result.page] };
  }

  let state = gameState;
  let parameters = state.characters[characterId].parameters;
  let reactionId = 0;
  const action = runtime.actionId;
  const delta = (values: Parameters<typeof mutateParameters>[1]) => { parameters = mutateParameters(parameters, values); };
  const axes = (activity: number, cold: number) => { state = withProtagonistAxes(state, activity, cold); };
  const pref = (forced?: PreferredProtagonistType) => preferenceBonus({ ...state, characters: { ...state.characters, [characterId]: { ...state.characters[characterId], parameters } } }, characterId, forced);

  if (action === 4 && runtime.promptKey.endsWith("type")) {
    if (reply === 0) { delta({ affection: 2 }); reactionId = 1; }
    else if (reply === 1) { axes(0, 1); delta({ initiative: -2 }); reactionId = 1; }
    else if (reply === 2) { axes(-1, 0); delta({ initiative: -1 }); reactionId = 30; }
    else if (reply === 3) { axes(0, -1); delta({ affection: pref() }); reactionId = 31; }
    else if (reply === 4) {
      axes(2, 0);
      const threshold = { timid: 15, energetic: 20, stern: 50, assertive: 30, cool: 30, sexy: 10, unknown: 30 }[legacyPersonality(characterId)];
      if (parameters.affection >= threshold) { delta({ affection: 1 + pref() }); reactionId = 52; }
      else { delta({ affection: -2 }); reactionId = 50; }
    } else { axes(1, 3); delta({ affection: -3, initiative: -5 }); reactionId = 41; }
  } else if (action === 4) {
    const ageCategory = characterCatalog[characterId]?.ageCategory;
    const matching = reply === 0 ? ageCategory === "young" : reply === 1 ? ageCategory === "mature" : reply === 2 ? ageCategory === "adult" : false;
    if (reply === 0 || reply === 1) { delta(matching ? { initiative: 2, affection: 1 } : { initiative: -2 }); reactionId = matching ? 31 : 1; }
    else if (reply === 2) { if (matching) delta({ affection: 1 }); reactionId = matching ? 31 : 1; }
    else { delta({ initiative: -1 }); reactionId = 31; }
  } else if (action === 5) {
    const kind = Number(runtime.promptKey.at(-1));
    if (kind === 0) {
      if (reply === 0) { delta({ submission: 1 }); reactionId = 11; }
      else if (reply === 1) {
        reactionId = parameters.affection >= 60 ? 62 : 61;
        const character = state.characters[characterId];
        if (character.preferredProtagonistType === "dom" || character.kinkType === "M") delta({ submission: -2, affection: -2 });
      } else if (reply === 2) { delta({ desire: 2, submission: -2 }); reactionId = 2; }
      else if (parameters.development.p + parameters.development.b >= 120) { delta({ submission: 1, affection: -1 }); reactionId = 22; }
      else { delta({ desire: -2 }); reactionId = 30; }
    } else if (kind === 1) {
      if (reply === 0) { axes(1, 0); delta({ desire: 1, ...(legacyPersonality(characterId) === "stern" ? { affection: -1 } : {}) }); reactionId = 2; }
      else if (reply === 1) { delta({ desire: -1, affection: 1 + pref() }); reactionId = 1; }
      else { axes(-1, 0); delta({ initiative: -2 }); reactionId = 1; }
    } else {
      if (reply === 0) { delta({ desire: 2, submission: 1, initiative: 3, affection: pref() }); reactionId = 52; }
      else if (reply === 1) { delta({ desire: 1, initiative: 2 }); reactionId = 1; }
      else if (reply === 2) { delta({ initiative: -1 }); reactionId = 1; }
      else { delta({ desire: -2, initiative: -2 }); reactionId = 3; }
    }
  } else if (action === 7) {
    if (reply === 0) { const forced = pref("gentle"); axes(-1, -1); delta({ affection: pref() + forced, submission: forced > 0 ? 1 : 0 }); reactionId = 60; }
    else if (reply === 1) { const forced = pref("bright"); axes(1, -1); delta({ affection: pref() + forced, submission: forced > 0 ? 1 : 0 }); reactionId = 10; }
    else if (reply === 2) { const forced = pref("dom"); axes(1, 1); delta({ affection: pref() + forced, submission: forced > 0 ? 1 : 0 }); reactionId = 6; }
    else if (reply === 3) { axes(0, -2); delta({ affection: 1 + pref(), submission: -1 }); reactionId = 52; }
    else { axes(-1, 0); delta({ initiative: -2 }); reactionId = 0; }
  } else if (action === 11) {
    if (reply === 0) { delta({ desire: 1, affection: 1 }); reactionId = 31; }
    else if (reply === 1) { axes(1, 1); delta({ initiative: -2, submission: 1, affection: pref("dom") > 0 ? 1 : 0 }); reactionId = 51; }
    else { delta({ affection: 1, submission: -1, initiative: 2 }); reactionId = 4; }
  } else if (action === 12 || action === 13 || action === 14) {
    const affection = action === 12 ? 1 : action === 13 ? 2 : 3;
    if (reply === 0) { delta({ initiative: 2, affection: affection + pref(), submission: action === 14 ? 0 : -1, ...(action === 14 ? { desire: 2 } : {}) }); reactionId = 5; }
    else if (reply === 1) { axes(0, 2); delta({ initiative: action === 14 ? -4 : -3, affection: action === 14 ? -2 : -affection, submission: action === 14 ? 2 : 1, ...(action === 14 ? { desire: -1 } : {}) }); reactionId = 3; }
    else {
      axes(2, 0); delta({ initiative: action === 14 ? -2 : -1, affection, submission: 1, ...(action === 14 ? { desire: 1 } : {}) });
      const updated = { ...state.characters[characterId], parameters };
      const extra = updated.kinkType === "M" || updated.preferredProtagonistType === "dom" || resolveGreetingRelationshipType(updated) === "submission" ? 1 : 0;
      if (extra) delta({ affection: 1 });
      reactionId = action === 14 ? 0 : 54;
    }
    if (action === 14 && reply !== 1) {
      const relationship = { ...state.characters[characterId].relationship, hasKissedProtagonist: true };
      state = { ...state, characters: { ...state.characters, [characterId]: { ...state.characters[characterId], relationship } } };
    }
  } else if (action === 19) {
    if (reply === 0) { axes(0, -2); delta({ affection: 2, submission: -2, initiative: 2 }); reactionId = 70; }
    else if (reply === 1) { delta({ affection: 1, submission: -1 }); reactionId = 5; }
    else if (reply === 2) {
      delta({ initiative: -1 }); reactionId = 2;
      const character = state.characters[characterId];
      if (character.preferredProtagonistType === "dom") { delta({ affection: 1 }); reactionId = 5; }
      else if (character.kinkType === "S" || legacyPersonality(characterId) === "assertive") { delta({ affection: -1 }); reactionId = 40; }
    } else if (reply === 3) {
      axes(1, 2); reactionId = 51;
      const character = state.characters[characterId];
      if (character.kinkType === "S") { delta({ affection: -2, submission: -1 }); reactionId = 41; }
      else if (character.kinkType === "M" || character.preferredProtagonistType === "dom") { delta({ affection: 2, submission: 1 }); reactionId = 52; }
      else delta({ affection: -1, submission: 1 });
    } else { axes(-1, 0); delta({ affection: -1, submission: 1, initiative: -2 }); reactionId = 0; }
  } else if (action === 26) {
    if (reply === 0) { delta({ affection: 2, submission: -1, initiative: 1 }); reactionId = 4; }
    else if (reply === 1) { delta({ initiative: -3 }); reactionId = 3; }
    else {
      delta({ initiative: -3, affection: -2 });
      const updated = { ...state.characters[characterId], parameters };
      if (resolveGreetingRelationshipType(updated) === "submission" || updated.kinkType === "M") { delta({ submission: 2 }); reactionId = 3; }
      else { delta({ desire: -2, submission: -2 }); reactionId = 41; }
    }
  } else if (action === 151 || action === 153) {
    const stronger = action === 153;
    if (reply === 0) { delta({ desire: stronger ? 3 : 2, submission: stronger ? 1 : 0, affection: 1 }); reactionId = 0; }
    else if (reply === 1) {
      axes(1, 2); delta({ initiative: stronger ? -2 : -1 });
      const character = state.characters[characterId];
      if (character.kinkType === "S") { delta({ affection: -2, desire: -1, submission: -1 }); reactionId = 40; }
      else if (character.kinkType === "M" || character.preferredProtagonistType === "dom") { delta({ affection: 2, submission: 2 }); reactionId = stronger ? 51 : 52; }
      else { delta({ desire: -1, submission: 1 }); reactionId = 51; }
    } else if (reply === 2) {
      axes(2, 3); delta({ initiative: stronger ? -5 : -4 });
      const character = state.characters[characterId];
      if (character.kinkType === "M") { delta({ submission: 2, initiative: -2 }); reactionId = stronger ? 74 : 6; }
      else { delta({ affection: -2, desire: -1, submission: -1 }); reactionId = 7; }
    } else { axes(-1, 0); delta({ desire: stronger ? 2 : 1, submission: stronger ? -3 : -1, initiative: stronger ? 3 : 2 }); reactionId = 0; }
  }

  state = replaceCharacterParameters(state, characterId, parameters);
  if (action === 26 && reply !== 0) {
    const character = state.characters[characterId];
    state = { ...state, characters: { ...state.characters, [characterId]: {
      ...character, mood: resolveLegacyMoodChange(character.mood, reply === 1 ? 1 : 21, reply === 1 ? 30 : 0, random),
    } } };
  }
  const zeroReactionPage = (action === 151 || action === 153) && reply === 0
    ? commonAuthoredPage(action === 151 ? "action151Touch" : "action153Touch", state, characterId, characterName)
    : fallbackPage;
  const resultPage = reactionPage(dialogue, reactionId, state, characterId, zeroReactionPage);
  if (action === 26 && reply === 0) return {
    gameState: state, pages: [resultPage],
    dateStart: { characterId, deadlineTimeBand: runtime.dateInvitation!.deadlineTimeBand, entry: "initiative" },
  };
  if (action === 14 && reply === 0) {
    const updated = state.characters[characterId];
    if (updated.parameters.desire >= 60 && (resolveGreetingRelationshipType(updated) === "desire" || legacyPersonality(characterId) === "sexy")) {
      return { gameState: state, pages: [commonKissPage("kissSoft", random)] };
    }
    const kissLines = CommonConversationDialogue.initiative.shortKiss;
    const kissPage = withDeveloperTextSources({ lines: kissLines.map((text) => [{ text }]), portraitExpression: 5 }, [
      commonDialogueSource(CommonConversationDialogue.developerTextOwner, CommonConversationDialogue, kissLines, "角色主動接吻"),
    ]);
    return { gameState: state, pages: [kissPage, resultPage] };
  }
  if (action === 14 && reply === 2) {
    return { gameState: state, pages: [commonKissPage("kissDeep", random)] };
  }
  return { gameState: state, pages: [resultPage] };
}

function commonKissPage(kind: "kissSoft" | "kissDeep", random: RandomSource) {
  const variants = CommonConversationDialogue.initiative[kind];
  const lines = variants[random.nextIntInclusive(0, variants.length - 1)];
  return withDeveloperTextSources({
    lines: lines.map((text) => [{ text }]),
    portraitExpression: 5,
  }, [commonDialogueSource(CommonConversationDialogue.developerTextOwner, CommonConversationDialogue, lines, kind === "kissSoft" ? "CE53 接吻" : "CE54 深吻")]);
}
