import { characterCatalog } from "./characterCatalog";
import { characterScheduleDefinitions } from "../content/characters/scheduleRegistry";
import { isScheduleFamiliarMap, isScheduleHomeLocation } from "./schedule";
import {
  withDeveloperTextSources,
  type CharacterDialogueSourceOwner,
  type DialoguePageContent,
  type DialogueSourcePathPart,
  type DialogueTextSource,
} from "./dialogue";
import { locations, type Atmosphere } from "./locations";
import { resolveProtagonistPersonalityType } from "./protagonistPersonality";
import {
  advanceWorldTurns,
  applyRelationshipDelta,
  type CharacterMood,
  type CharacterRuntimeState,
  type GameState,
  type RandomSource,
} from "./state";

/** CE2 calls CE59 once after an executed common-conversation leaf command. */
export const COMMON_CONVERSATION_COMMAND_TURNS = 1;

export function advanceAfterConversationCommand(gameState: GameState) {
  return advanceWorldTurns(gameState, COMMON_CONVERSATION_COMMAND_TURNS);
}

export type ComplimentId = "cute" | "kind" | "cool" | "beautiful" | "effort";
export type TalkTopicId = "place" | "trend" | "hobby" | "love" | "erotic";
export type TouchId = "subtle" | "gentle" | "hug" | "kiss";
export type LoveId = "hint" | "joking" | "pressure" | "straight" | "passionate";
export type TeaseId = "light" | "scold" | "hurt" | "eroticCommand" | "humiliatingCommand";
export type ConversationCommandId = `talk:${TalkTopicId}` | `compliment:${ComplimentId}` | `touch:${TouchId}` | `love:${LoveId}` | `tease:${TeaseId}`;
export type ComplimentOutcome = "failure" | "invalid" | "normal" | "success" | "repeat";
export type TalkOutcome = "failure" | "weak" | "moderate" | "good" | "great" | "repeat";
export type TouchOutcome = "rejected" | "noticed" | "accepted" | "aware" | "insufficient" | "headpat" | "handholding" | "resisted" | "uneasy" | "fluttered" | "ecstatic" | "publicRejected" | "stronglyRejected";
export type LoveOutcome = "rejected" | "ignored" | "received" | "fluttered";
export type TeaseOutcome = "angry" | "notInMood" | "accepted";
export type HarshTeaseOutcome = "leaveAngry" | "angry" | "disappointed" | "deflect" | "obey" | "aroused";

type ComplimentDialogue = {
  readonly invalid: readonly string[];
  readonly normal: readonly string[];
  readonly repeat: readonly string[];
  readonly failure: Readonly<Record<ComplimentId, readonly string[]>>;
  readonly success: Readonly<Record<ComplimentId, readonly string[]>>;
};

type TalkTopicDialogue = {
  readonly variants: readonly {
    readonly lines: readonly string[];
    readonly requiresAcquainted?: boolean;
    readonly oneIn?: number;
  }[];
  readonly response?: Readonly<Record<TalkOutcome, readonly string[]>>;
};

type PlaceTalkDialogue = {
  readonly home: readonly string[];
  readonly special?: Readonly<Record<string, readonly string[]>>;
  readonly crowded: readonly string[];
  readonly known: readonly string[];
  readonly unknown: readonly string[];
  /** CE148: character-specific reply when the same topic is selected consecutively. */
  readonly repeat: readonly string[];
};

type SubtleTouchDialogue = Readonly<Record<Extract<TouchOutcome, "rejected" | "noticed" | "accepted" | "aware">, readonly string[]>>;
type GentleTouchDialogue = Readonly<Record<Extract<TouchOutcome, "rejected" | "insufficient" | "headpat" | "handholding">, readonly string[]>>;
type HugDialogue = Readonly<Record<Extract<TouchOutcome, "rejected" | "resisted" | "uneasy" | "fluttered" | "ecstatic">, readonly string[]>>;
type KissDialogue = {
  readonly firstEcstatic: readonly string[];
  readonly firstSecluded: readonly string[];
  readonly firstPublic: readonly string[];
  readonly ecstatic: readonly string[];
  readonly fluttered: readonly string[];
  readonly accepted: readonly string[];
  readonly publicRejected: readonly string[];
  readonly rejected: readonly string[];
  readonly stronglyRejected: readonly string[];
};
type LoveDialogue = Readonly<Record<LoveOutcome, readonly string[]>>;
type TeaseDialogue = Readonly<Record<TeaseOutcome, readonly string[]>>;
type HarshTeaseDialogue = Readonly<Record<HarshTeaseOutcome, readonly string[]>>;

export type ConversationPortraitExpressions = Partial<
  Record<ConversationCommandId, Readonly<Record<string, number>>>
>;

/**
 * The default V10 assignments shared by the legacy common-event result
 * blocks. Character files only override documented group-specific branches.
 */
export const commonConversationPortraitExpressions: ConversationPortraitExpressions = {
  "talk:place": { special: 0, repeat: 0, failure: 2, weak: 0, moderate: 0, good: 1, great: 1, actorInitiated: 5 },
  "talk:trend": { repeat: 0, failure: 2, weak: 0, moderate: 0, good: 1, great: 1, actorInitiated: 5 },
  "talk:hobby": { repeat: 0, failure: 2, weak: 0, moderate: 0, good: 1, great: 1, actorInitiated: 5 },
  "talk:love": { repeat: 0, failure: 2, weak: 0, moderate: 0, good: 1, great: 1, actorInitiated: 5 },
  "talk:erotic": { repeat: 0, failure: 2, weak: 0, moderate: 0, good: 1, great: 1, actorInitiated: 5 },
  "compliment:cute": { invalid: 0, normal: 0, repeat: 0, failure: 2, success: 5 },
  "compliment:kind": { invalid: 0, normal: 0, repeat: 0, failure: 2, success: 5 },
  "compliment:cool": { invalid: 0, normal: 0, repeat: 0, failure: 2, success: 1 },
  "compliment:beautiful": { invalid: 0, normal: 0, repeat: 0, failure: 2, success: 5 },
  "compliment:effort": { invalid: 0, normal: 0, repeat: 0, failure: 2, success: 1 },
  "touch:subtle": { rejected: 0, noticed: 0, accepted: 0, aware: 5 },
  "touch:gentle": { rejected: 2, insufficient: 5, headpat: 5, handholding: 5 },
  "touch:hug": { rejected: 2, resisted: 2, uneasy: 0, fluttered: 5, ecstatic: 5 },
  "touch:kiss": { firstEcstatic: 5, firstSecluded: 0, firstPublic: 2, ecstatic: 6, fluttered: 5, accepted: 0, publicRejected: 2, rejected: 2, stronglyRejected: 3 },
  "love:hint": { rejected: 2, ignored: 0, received: 1, fluttered: 5 },
  "love:joking": { rejected: 2, ignored: 2, received: 1, fluttered: 5 },
  "love:pressure": { rejected: 2, ignored: 2, received: 0, fluttered: 5 },
  "love:straight": { rejected: 2, ignored: 2, received: 1, fluttered: 5 },
  "love:passionate": { rejected: 2, ignored: 2, received: 1, fluttered: 5 },
  "tease:light": { angry: 2, notInMood: 2, accepted: 5 },
  "tease:scold": { leaveAngry: 2, angry: 2, disappointed: 2, deflect: 0, obey: 2, aroused: 5 },
  "tease:hurt": { leaveAngry: 2, angry: 2, disappointed: 2, deflect: 0, obey: 2, aroused: 5 },
  "tease:eroticCommand": { leaveAngry: 2, angry: 2, disappointed: 2, deflect: 0, obey: 5, aroused: 5 },
  "tease:humiliatingCommand": { leaveAngry: 2, angry: 2, disappointed: 2, deflect: 0, obey: 5, aroused: 5 },
};

export interface CharacterConversationDialogue {
  readonly developerTextOwner: CharacterDialogueSourceOwner;
  readonly talk: Readonly<Record<Exclude<TalkTopicId, "place">, TalkTopicDialogue>> & { readonly place: PlaceTalkDialogue };
  readonly compliment: ComplimentDialogue;
  readonly touch: { readonly subtle: SubtleTouchDialogue; readonly gentle: GentleTouchDialogue; readonly hug: HugDialogue; readonly kiss: KissDialogue };
  readonly love: Readonly<Record<LoveId, LoveDialogue>>;
  readonly tease: {
    readonly light: TeaseDialogue;
    readonly scold: HarshTeaseDialogue;
    readonly hurt: HarshTeaseDialogue;
    readonly eroticCommand: HarshTeaseDialogue;
    readonly humiliatingCommand: HarshTeaseDialogue;
  };
  /** Character-specific V10 overrides from the original common-event group. */
  readonly portraitExpressions?: ConversationPortraitExpressions;
}

function sourceScopeForCommand(commandId: ConversationCommandId): DialogueSourcePathPart[] {
  const [group, leaf] = commandId.split(":");
  if (group === "talk") return ["talk", leaf];
  if (group === "compliment") return ["compliment"];
  return [group, leaf];
}

function collectVisibleConversationSources(
  dialogue: CharacterConversationDialogue,
  commandId: ConversationCommandId,
  page: DialoguePageContent,
): DialogueTextSource[] {
  const visibleLines = page.lines.map((line) => line.map((run) => run.text).join(""));
  const scope = sourceScopeForCommand(commandId);
  let scoped: unknown = dialogue;
  for (const part of scope) {
    if (!scoped || typeof scoped !== "object") return [];
    scoped = (scoped as Record<string, unknown>)[String(part)];
  }
  const sources: DialogueTextSource[] = [];
  const seen = new Set<unknown>();
  const visit = (value: unknown, path: DialogueSourcePathPart[]) => {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value) && value.length > 0 && value.every((entry) => typeof entry === "string")) {
      const lines = value as string[];
      const matches = visibleLines.some((_, start) =>
        lines.every((line, offset) => {
          const escaped = line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const pattern = new RegExp(`^${escaped.replace(/\\\{\\\{[^}]+\\\}\\\}/g, ".+")}$`, "u");
          return pattern.test(visibleLines[start + offset] ?? "");
        }));
      if (matches) {
        sources.push({
          kind: "characterDialogue",
          ...dialogue.developerTextOwner,
          path,
          lines,
          label: `会話台詞：${commandId}`,
        });
      }
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((child, index) => visit(child, [...path, index]));
      return;
    }
    Object.entries(value).forEach(([key, child]) => {
      if (key !== "developerTextOwner") visit(child, [...path, key]);
    });
  };
  visit(scoped, scope);
  return sources;
}

export interface ConversationResolution {
  gameState: GameState;
  pages: DialoguePageContent[];
  commandId: ConversationCommandId;
  outcome: ComplimentOutcome | TalkOutcome | TouchOutcome | LoveOutcome | TeaseOutcome | HarshTeaseOutcome;
  excitement: number;
  mood: CharacterMood;
  /** CE37's change to legacy V41, owned by the current conversation runtime. */
  targetArousalDelta?: number;
  /** CE132's S125: the current contact has already used location-specific text. */
  usedPlaceSpecific?: boolean;
}

/** CE24: each currently migrated talk / compliment entry is selectable fewer than three times per day. */
export function isConversationCommandAvailable(character: CharacterRuntimeState, commandId: ConversationCommandId) {
  if (commandId.startsWith("love:")) {
    const total = (["hint", "joking", "pressure", "straight", "passionate"] as const)
      .reduce((sum, id) => sum + (character.daily.commandCounts[`love:${id}`] ?? 0), 0);
    return total < 3;
  }
  if (commandId === "compliment:effort" || commandId === "tease:humiliatingCommand") {
    return ((character.daily.commandCounts["compliment:effort"] ?? 0) + (character.daily.commandCounts["tease:humiliatingCommand"] ?? 0)) < 3;
  }
  return (character.daily.commandCounts[commandId] ?? 0) < 3;
}

const pages = (lines: readonly string[], portraitExpression: number): DialoguePageContent[] => [{
  lines: lines.map((text) => [{ text }]),
  portraitExpression,
}];

function portraitExpressionFor(
  dialogue: CharacterConversationDialogue,
  character: CharacterRuntimeState,
  commandId: ConversationCommandId,
  outcome: string,
) {
  // CE26～49 / CE38～41 set V10=5 for charm presentation before routing most result text.
  if (character.relationship.charmed) return 5;
  return dialogue.portraitExpressions?.[commandId]?.[outcome]
    ?? commonConversationPortraitExpressions[commandId]?.[outcome]
    ?? 0;
}

/**
 * CE24/35 show V4–V7 and the next menu together.  A command therefore must
 * return one message box, not a character page followed by a result page.
 */
function inlinePage(portraitExpression: number, ...lineGroups: readonly (readonly string[])[]): DialoguePageContent[] {
  const lines = lineGroups.flat();
  if (lines.length > 4) throw new Error(`Legacy conversation message exceeds V4–V7: ${lines.length} lines`);
  return pages(lines, portraitExpression);
}

function inlineTalkPage(contentLines: readonly string[], responseLines: readonly string[], outcome: TalkOutcome, portraitExpression: number): DialoguePageContent[] {
  const narration = talkResultPage(outcome);
  const lines = [
    ...contentLines.map((text) => [{ text }]),
    ...responseLines.map((text) => [{ text }]),
    ...(narration?.lines ?? []),
  ];
  if (lines.length > 4) throw new Error(`Legacy talk message exceeds V4–V7: ${lines.length} lines`);
  return [{ lines, portraitExpression }];
}

function copyParameters(parameters: CharacterRuntimeState["parameters"]): CharacterRuntimeState["parameters"] {
  return { ...parameters, development: { ...parameters.development } };
}

const talkResultPage = (outcome: TalkOutcome): DialoguePageContent | null => {
  const text: Partial<Record<TalkOutcome, string>> = {
    failure: "──話は全然盛り上がらなかった。",
    weak: "──話はあまり盛り上がらなかった。",
    moderate: "──話は少し盛り上がった。",
    good: "──話は盛り上がった。",
    great: "──話はかなり盛り上がった。",
  };
  return text[outcome] ? { speaker: "", lines: [[{ text: text[outcome]!, emphasis: "narration" }]] } : null;
};
const subtleTouchNarration: DialoguePageContent = {
  speaker: "",
  lines: [[{ text: "──会話中にさりげなく触れた。", emphasis: "narration" }]],
};
const fallbackRandom: RandomSource = { nextIntInclusive: (minimum, maximum) => minimum + Math.floor(Math.random() * (maximum - minimum + 1)) };

export type LegacyMoodChangeCode = 0 | 1 | 2 | 18 | 21 | 22 | 23;

function isNegativeCharacterMood(mood: CharacterMood) {
  return mood === "sad" || mood === "fear" || mood === "displeased";
}

function isNegativeAtmosphere(atmosphere: Atmosphere) {
  return atmosphere === "sad" || atmosphere === "awkward" || atmosphere === "fear";
}

/** CE21: the sole common-event path that mutates a conversation target's mood. */
export function resolveLegacyMoodChange(
  mood: CharacterMood,
  code: LegacyMoodChangeCode,
  excitement: number,
  random: RandomSource,
): CharacterMood {
  if (code === 0) return mood;
  if (code === 1) {
    if (!["happy", "fluttered", "erotic"].includes(mood)) return mood;
    return random.nextIntInclusive(16, 70) > excitement ? "normal" : mood;
  }
  if (code === 2) {
    if (!isNegativeCharacterMood(mood)) return mood;
    return random.nextIntInclusive(40, 80) <= excitement ? "normal" : mood;
  }
  if (code === 18) {
    if (mood === "happy" || mood === "fluttered") return mood;
    if (random.nextIntInclusive(1, 40) > excitement - 40) return mood;
    return isNegativeCharacterMood(mood) ? "normal" : "happy";
  }
  if (code === 21) {
    if (mood === "displeased" || random.nextIntInclusive(1, 40) <= excitement) return mood;
    return ["happy", "fluttered", "erotic"].includes(mood) ? "normal" : "displeased";
  }
  if (code === 22) {
    if (mood === "fluttered" || mood === "erotic") return mood;
    if (random.nextIntInclusive(1, 40) > excitement - 40) return mood;
    return isNegativeCharacterMood(mood) ? "normal" : "fluttered";
  }
  if (mood === "erotic" || random.nextIntInclusive(1, 40) > excitement - 50) return mood;
  return "erotic";
}

function complimentAtmosphereModifier(complimentId: ComplimentId, atmosphere: Atmosphere) {
  if (atmosphere === "happy") return 5;
  if (atmosphere === "fear") return -30;
  if (atmosphere === "sad") return complimentId === "cute" || complimentId === "cool" || complimentId === "beautiful" ? -10 : 0;
  if (atmosphere === "awkward") return complimentId === "effort" ? -20 : -30;
  if (atmosphere === "romantic") return 10;
  if (atmosphere === "desire") return complimentId === "effort" ? 0 : 10;
  return 0;
}

function resolveComplimentScore(character: CharacterRuntimeState, complimentId: ComplimentId, atmosphere: Atmosphere) {
  const { affection, submission, initiative, development } = character.parameters;
  const modifier = complimentAtmosphereModifier(complimentId, atmosphere);
  switch (complimentId) {
    case "cute": return Math.trunc((development.m + submission + affection) / 3) + modifier - (character.kinkType === "S" ? 15 : 0);
    case "kind": return affection + modifier;
    case "cool": return Math.trunc((initiative + affection) / 4) + modifier + (character.kinkType === "S" ? 13 : 0) - (character.kinkType === "M" ? 13 : 0);
    case "beautiful": {
      const age = characterCatalog[character.characterId]?.ageCategory;
      return Math.trunc((initiative + affection) / 5) + modifier + (age === "adult" || age === "mature" ? 10 : 0) - (age === "shota" ? 10 : 0);
    }
    case "effort": return Math.trunc((submission + affection + affection) / 3) + modifier;
  }
}

function isInvalidCompliment(character: CharacterRuntimeState, complimentId: ComplimentId, previousCommandId: ConversationCommandId | null) {
  const { affection } = character.parameters;
  const age = characterCatalog[character.characterId]?.ageCategory;
  if (complimentId === "kind" && previousCommandId === null) return true; // CE32 cmd125–131
  if (affection < 10 && (complimentId === "kind" || complimentId === "effort")) return true;
  if (complimentId === "beautiful" && affection < 10 && (age === "shota" || age === "young")) return true;
  return complimentId === "beautiful" && (character.characterId === "05" || character.characterId === "20"); // CE32 cmd304–308
}

function resolveOutcome(character: CharacterRuntimeState, complimentId: ComplimentId, previousCommandId: ConversationCommandId | null, atmosphere: Atmosphere, random: RandomSource): { outcome: ComplimentOutcome; excitement: number } {
  const commandId: ConversationCommandId = `compliment:${complimentId}`;
  const repeated = previousCommandId === commandId && !character.relationship.charmed && (complimentId !== "cute" || character.parameters.affection <= 59);
  if (repeated) return { outcome: "repeat", excitement: 40 };
  if (isInvalidCompliment(character, complimentId, previousCommandId)) return { outcome: "invalid", excitement: random.nextIntInclusive(40, 80) };
  const excitement = resolveComplimentScore(character, complimentId, atmosphere);
  if (excitement < 0) {
    if (character.relationship.charmed || character.relationship.allegiance === "player") {
      return { outcome: "invalid", excitement: random.nextIntInclusive(40, 80) };
    }
    return { outcome: "failure", excitement: 40 };
  }
  const firstMaximum = complimentId === "kind" ? 40 : complimentId === "cool" || complimentId === "beautiful" ? 20 : 50;
  if (random.nextIntInclusive(1, firstMaximum) > excitement) return { outcome: "normal", excitement };
  if (complimentId === "cool" || complimentId === "beautiful") {
    if (random.nextIntInclusive(1, 40) > excitement) return { outcome: "invalid", excitement: random.nextIntInclusive(40, 80) };
  }
  return { outcome: "success", excitement };
}

function withDelta(value: number, delta: number) { return applyRelationshipDelta(value, delta); }

function applyComplimentEffects(character: CharacterRuntimeState, complimentId: ComplimentId, outcome: ComplimentOutcome) {
  const parameters = copyParameters(character.parameters);
  if (outcome === "failure") {
    parameters.submission = withDelta(parameters.submission, -1);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, -1);
  } else if (outcome === "normal") {
    if (complimentId === "cute") {
      parameters.desire = withDelta(parameters.desire, 1);
      if (character.kinkType !== "S" && !character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
    } else if (complimentId === "kind") {
      if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
      parameters.desire = withDelta(parameters.desire, -1);
    } else if (complimentId === "cool") {
      parameters.initiative = withDelta(parameters.initiative, 1);
      parameters.submission = withDelta(parameters.submission, -1);
      if (character.kinkType === "S") parameters.initiative = withDelta(parameters.initiative, 1);
      if (!character.relationship.charmed && character.kinkType === "S") parameters.affection = withDelta(parameters.affection, 2);
    } else if (complimentId === "beautiful") {
      parameters.initiative = withDelta(parameters.initiative, 1);
      parameters.desire = withDelta(parameters.desire, 1);
      if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
    } else {
      parameters.initiative = withDelta(parameters.initiative, 1);
      parameters.submission = withDelta(parameters.submission, 1);
      if (character.kinkType !== "S" && !character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
    }
  } else if (outcome === "success") {
    if (complimentId === "cute") {
      parameters.desire = withDelta(parameters.desire, 1); parameters.submission = withDelta(parameters.submission, 1);
      if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, character.kinkType === "S" ? 1 : 2);
    } else if (complimentId === "kind") {
      parameters.desire = withDelta(parameters.desire, -1);
      if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 2);
    } else if (complimentId === "cool") {
      parameters.initiative = withDelta(parameters.initiative, character.kinkType === "S" ? 3 : 2); parameters.submission = withDelta(parameters.submission, -1);
      if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 2);
    } else if (complimentId === "beautiful") {
      parameters.initiative = withDelta(parameters.initiative, 1); parameters.desire = withDelta(parameters.desire, 2);
      if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 2);
    } else {
      parameters.initiative = withDelta(parameters.initiative, 2); parameters.submission = withDelta(parameters.submission, 1);
      if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, character.kinkType === "S" ? 1 : 2);
    }
  }
  return parameters;
}

function resolveComplimentMood(
  character: CharacterRuntimeState,
  outcome: ComplimentOutcome,
  excitement: number,
  atmosphere: Atmosphere,
  random: RandomSource,
) {
  if (outcome === "failure" || outcome === "repeat") {
    return { mood: resolveLegacyMoodChange(character.mood, 1, 40, random), excitement: 40 };
  }
  if (outcome === "invalid") {
    return { mood: resolveLegacyMoodChange(character.mood, 2, excitement, random), excitement };
  }
  if (outcome === "normal") {
    const code: LegacyMoodChangeCode = atmosphere === "romantic" || atmosphere === "desire" ? 0 : 18;
    const finalExcitement = code === 18 ? 60 : excitement;
    return { mood: resolveLegacyMoodChange(character.mood, code, finalExcitement, random), excitement: finalExcitement };
  }
  if (atmosphere !== "normal") {
    return { mood: resolveLegacyMoodChange(character.mood, 2, 100, random), excitement: 100 };
  }
  const code: LegacyMoodChangeCode = random.nextIntInclusive(40, 100) <= character.parameters.affection ? 22 : 18;
  return { mood: resolveLegacyMoodChange(character.mood, code, 100, random), excitement: 100 };
}

function selectTopicLines(character: CharacterRuntimeState, topic: TalkTopicDialogue, random: RandomSource) {
  for (const variant of topic.variants) {
    if (variant.requiresAcquainted && !character.relationship.acquainted) continue;
    if (variant.oneIn && random.nextIntInclusive(1, variant.oneIn) !== 1) continue;
    return variant.lines;
  }
  return topic.variants.at(-1)?.lines ?? [];
}

/** CE30 cmd102–116. This is the legacy *scene* state, distinct from the target's mood below. */
function applyTalkAtmosphere(excitement: number, atmosphere: Atmosphere) {
  if (atmosphere === "happy") return excitement + 10;
  if (atmosphere === "romantic") return excitement + 5;
  // CE22 converts the target's sad / displeased moods to old atmosphere
  // armors 20 / 21. CE30 applies the same -10 to both.
  if (atmosphere === "sad" || atmosphere === "awkward") return excitement - 10;
  return excitement;
}

function applyGeneralTalkModifiers(character: CharacterRuntimeState, topicId: TalkTopicId, atmosphere: Atmosphere, random: RandomSource, initialExcitement: number) {
  let excitement = applyTalkAtmosphere(initialExcitement, atmosphere);
  if (character.mood === "happy") excitement += 10;
  if (character.mood === "sad") excitement -= 10;
  if (character.mood === "displeased") excitement -= 15;
  if (character.mood === "fluttered") excitement += topicId === "love" ? 10 : 5;
  if (character.mood === "erotic" && topicId === "erotic") excitement += 10;
  const affection = character.parameters.affection;
  if (affection > 0) excitement += random.nextIntInclusive(0, Math.min(20, affection));
  if (affection < 0) excitement -= random.nextIntInclusive(0, Math.min(20, -affection));
  excitement += random.nextIntInclusive(-10, 10);
  if (character.relationship.charmed) excitement = Math.max(excitement, 45);
  if (character.mood === "erotic") excitement = Math.max(excitement, 20);
  return excitement;
}

function resolveTalkExcitement(gameState: GameState, character: CharacterRuntimeState, topicId: TalkTopicId, atmosphere: Atmosphere, random: RandomSource, previousExcitement: number | undefined, usedPlaceSpecific: boolean | undefined) {
  if (topicId === "place") {
    if (usedPlaceSpecific) {
      // CE25 S125 calls CE31 before assigning a new base. CE30 therefore
      // continues from the prior V22 and applies the ordinary modifiers.
      return applyGeneralTalkModifiers(character, topicId, atmosphere, random, previousExcitement ?? 0);
    }
    // CE25 cmd18–47: its own base and scene-atmosphere modifiers.
    let excitement = 45;
    excitement = applyTalkAtmosphere(excitement, atmosphere);
    if (atmosphere === "desire") excitement -= 5;
    excitement += random.nextIntInclusive(-10, 10);
    return character.relationship.charmed ? Math.max(excitement, 20) : excitement;
  }
  if (topicId === "love" || topicId === "erotic") {
    const excitement = topicId === "love"
      ? Math.min(55, 20 + character.parameters.affection)
      : Math.min(55, 10 + character.parameters.affection + character.parameters.desire);
    return applyGeneralTalkModifiers(character, topicId, atmosphere, random, excitement);
  }
  const activePreference = character.preferredProtagonistType === "dom" || character.preferredProtagonistType === "bright";
  let excitement = topicId === "trend" ? (activePreference ? 50 : 40) : (activePreference ? 40 : 50);
  excitement += topicId === "trend" ? gameState.protagonist.activityAxis / 5 : -gameState.protagonist.activityAxis / 5;
  return applyGeneralTalkModifiers(character, topicId, atmosphere, random, excitement);
}

function resolveTalkOutcome(gameState: GameState, character: CharacterRuntimeState, topicId: TalkTopicId, previous: ConversationCommandId | null, atmosphere: Atmosphere, random: RandomSource, previousExcitement: number | undefined, usedPlaceSpecific: boolean | undefined) {
  // CE25 cmd6–18 sends a repeated place topic through CE31 with V22 = 30,
  // rather than CE30's generic repeat penalty.
  if (topicId === "place" && previous === "talk:place") return { outcome: "repeat" as const, excitement: 45 };
  const excitement = resolveTalkExcitement(gameState, character, topicId, atmosphere, random, previousExcitement, usedPlaceSpecific);
  if (previous === `talk:${topicId}` && !character.relationship.charmed && (!(topicId === "love" || topicId === "erotic") || excitement < 80)) {
    return { outcome: "repeat" as const, excitement: topicId === "erotic" ? 40 : 30 };
  }
  if (excitement <= 15) return { outcome: "failure" as const, excitement };
  if (excitement <= 40) return { outcome: "weak" as const, excitement };
  if (excitement < 60) return { outcome: "moderate" as const, excitement };
  if (excitement < 80) return { outcome: "good" as const, excitement };
  return { outcome: "great" as const, excitement };
}

/** CE33 cmd1～95: non-explicit 「さりげなく触れる」 only. */
function resolveSubtleTouch(character: CharacterRuntimeState, previousCommandId: ConversationCommandId | null, atmosphere: Atmosphere, locationId: string | undefined, random: RandomSource): { outcome: Extract<TouchOutcome, "rejected" | "noticed" | "accepted" | "aware">; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  const { affection, desire, submission } = character.parameters;
  let excitement = applyTouchAtmosphere(Math.trunc((affection + desire + submission) / 3), atmosphere);
  if ((character.relationship.charmed || isLegacyCabaretRoom(locationId)) && excitement <= -10) excitement = -9;
  const parameters = copyParameters(character.parameters);
  const negativeMood = isNegativeCharacterMood(character.mood);
  if (excitement <= -10 || character.characterId !== "13" && !character.relationship.charmed && negativeMood) {
    parameters.affection = withDelta(parameters.affection, -2);
    parameters.submission = withDelta(parameters.submission, -2);
    const finalExcitement = excitement + 50;
    return { outcome: "rejected", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 21, finalExcitement, random), parameters };
  }
  if (excitement >= 60 && (character.mood === "erotic" || desire >= 60 || affection >= 80)) {
    parameters.desire = withDelta(parameters.desire, 1);
    const finalExcitement = Math.max(excitement, 80) - 25;
    return { outcome: "aware", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 22, finalExcitement, random), parameters };
  }
  const previousWasConversation = previousCommandId?.startsWith("talk:")
    || previousCommandId?.startsWith("compliment:")
    || previousCommandId?.startsWith("love:")
    || previousCommandId === "tease:light";
  if (!previousWasConversation) {
    const finalExcitement = excitement + 50;
    return { outcome: "noticed", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 1, finalExcitement, random), parameters };
  }
  parameters.desire = withDelta(parameters.desire, 1);
  return { outcome: "accepted", excitement, mood: character.mood, parameters };
}

function applyTouchAtmosphere(excitement: number, atmosphere: Atmosphere) {
  if (atmosphere === "happy") return excitement + 5;
  if (atmosphere === "romantic") return excitement + 10;
  if (atmosphere === "desire") return excitement + 15;
  if (atmosphere === "sad") return excitement - 10;
  if (atmosphere === "awkward") return excitement - 20;
  return excitement;
}

function resolveTouchExcitement(character: CharacterRuntimeState, atmosphere: Atmosphere) {
  const { affection, desire, submission } = character.parameters;
  return applyTouchAtmosphere(Math.trunc((affection + desire + submission) / 3), atmosphere);
}

/** CE3: V73 = 2 only when the desire score is the greatest of love/desire/submission. */
function isDesireType(character: CharacterRuntimeState) {
  const { affection, desire, submission, development } = character.parameters;
  const loveScore = affection + (development.p + development.b) / 2;
  const desireScore = desire + (development.p + development.b + development.a) / 3;
  const submissionScore = submission + development.m;
  return desireScore >= loveScore && desireScore >= submissionScore;
}

function isLegacyCabaretRoom(locationId: string | undefined) {
  return locationId !== undefined && locations[locationId]?.sourceMapIds?.includes(107) === true;
}

/** CE33 cmd99–168: non-explicit 「やさしく触れる」. */
function resolveGentleTouch(character: CharacterRuntimeState, atmosphere: Atmosphere, locationId: string | undefined, random: RandomSource): { outcome: Extract<TouchOutcome, "rejected" | "insufficient" | "headpat" | "handholding">; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  const excitement = resolveTouchExcitement(character, atmosphere);
  const parameters = copyParameters(character.parameters);
  const totalDevelopment = parameters.development.a + parameters.development.m + parameters.development.p + parameters.development.b;
  if (character.mood === "erotic" && totalDevelopment >= 200 && isDesireType(character)) {
    parameters.submission = withDelta(parameters.submission, -1);
    parameters.initiative = withDelta(parameters.initiative, 1);
    return { outcome: "insufficient", excitement, mood: character.mood, parameters };
  }
  const succeeds = character.relationship.charmed || isLegacyCabaretRoom(locationId) || excitement >= 30 && (parameters.affection >= 20 || parameters.submission >= 10);
  if (!succeeds) {
    parameters.desire = withDelta(parameters.desire, -1);
    parameters.submission = withDelta(parameters.submission, -1);
    parameters.initiative = withDelta(parameters.initiative, 1);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, -1);
    return { outcome: "rejected", excitement, mood: resolveLegacyMoodChange(character.mood, 21, excitement, random), parameters };
  }
  parameters.desire = withDelta(parameters.desire, 1);
  parameters.submission = withDelta(parameters.submission, 1);
  if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
  const outcome = random.nextIntInclusive(0, 1) === 0 || parameters.affection < 40 ? "headpat" : "handholding";
  const finalExcitement = Math.max(excitement, 60);
  return { outcome, excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 22, finalExcitement, random), parameters };
}

/** CE33 cmd173–280: non-explicit 「抱きしめる」. */
function resolveHug(character: CharacterRuntimeState, atmosphere: Atmosphere, locationId: string | undefined, random: RandomSource): { outcome: Extract<TouchOutcome, "rejected" | "resisted" | "uneasy" | "fluttered" | "ecstatic">; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  const base = resolveTouchExcitement(character, atmosphere);
  const parameters = copyParameters(character.parameters);
  const { affection, desire, submission } = parameters;
  if (base >= 100 && character.relationship.allegiance === "player" && affection >= 20 && desire >= 50 && submission >= 50) {
    parameters.desire = withDelta(parameters.desire, 1);
    parameters.submission = withDelta(parameters.submission, 2);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 2);
    const finalExcitement = base - 40;
    const code: LegacyMoodChangeCode = desire > submission ? 23 : 22;
    return { outcome: "ecstatic", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, code, finalExcitement, random), parameters };
  }
  if (base >= 60 && affection >= 40 && submission >= 20) {
    parameters.desire = withDelta(parameters.desire, 1);
    parameters.submission = withDelta(parameters.submission, 1);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
    const finalExcitement = base - 20;
    return { outcome: "fluttered", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 22, finalExcitement, random), parameters };
  }
  if (character.relationship.charmed || isLegacyCabaretRoom(locationId) || base >= 30 && (affection >= 20 || submission >= 10)) {
    parameters.submission = withDelta(parameters.submission, 1);
    return { outcome: "uneasy", excitement: base, mood: resolveLegacyMoodChange(character.mood, 2, base, random), parameters };
  }
  if (base >= 10 && affection >= -10) {
    parameters.submission = withDelta(parameters.submission, -1);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, -1);
    const finalExcitement = base + 30;
    return { outcome: "resisted", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 1, finalExcitement, random), parameters };
  }
  parameters.desire = withDelta(parameters.desire, -1);
  parameters.submission = withDelta(parameters.submission, -2);
  parameters.initiative = withDelta(parameters.initiative, 1);
  if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, -2);
  return { outcome: "rejected", excitement: base, mood: resolveLegacyMoodChange(character.mood, 21, base, random), parameters };
}

/** CE33 cmd285–441. Privacy is the web equivalent of legacy Switch 24 (人目). */
function resolveKiss(
  character: CharacterRuntimeState,
  previousCommandId: ConversationCommandId | null,
  excitement: number,
  locationPrivacy: GameState["world"]["locationPrivacy"],
  locationId: string | undefined,
  random: RandomSource,
): { outcome: Extract<TouchOutcome, "accepted" | "fluttered" | "ecstatic" | "publicRejected" | "rejected" | "stronglyRejected">; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"]; kissed: boolean; first: boolean; public: boolean } {
  const parameters = copyParameters(character.parameters);
  const first = !character.relationship.hasKissedProtagonist;
  const repeated = previousCommandId === "touch:kiss";
  const isCabaretRoom = isLegacyCabaretRoom(locationId);
  const secluded = locationPrivacy === "secluded" || isCabaretRoom;
  const acceptsBaseline = excitement >= 50 && (parameters.affection >= 50 || parameters.submission >= 30);
  if (excitement >= 180 && character.relationship.allegiance === "player") {
    parameters.desire = withDelta(parameters.desire, repeated ? 1 : 2);
    parameters.submission = withDelta(parameters.submission, repeated ? 1 : 2);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, repeated ? 1 : 3);
    const finalExcitement = excitement - 70;
    const code: LegacyMoodChangeCode = parameters.desire > parameters.submission ? 23 : 22;
    return { outcome: "ecstatic", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, code, finalExcitement, random), parameters, kissed: true, first, public: !secluded };
  }
  if (excitement >= 80 && parameters.affection >= 70 && parameters.desire >= 15) {
    if (repeated) {
      parameters.submission = withDelta(parameters.submission, 1);
      if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
    } else {
      parameters.desire = withDelta(parameters.desire, 1);
      parameters.submission = withDelta(parameters.submission, 2);
      if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 2);
    }
    const finalExcitement = excitement - 40;
    return { outcome: "fluttered", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 22, finalExcitement, random), parameters, kissed: true, first, public: !secluded };
  }
  if (acceptsBaseline && secluded) {
    if (!repeated) {
      parameters.desire = withDelta(parameters.desire, 1);
      if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
    }
    const finalExcitement = excitement - 10;
    return { outcome: "accepted", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 2, finalExcitement, random), parameters, kissed: true, first, public: false };
  }
  if (character.relationship.charmed || isCabaretRoom) {
    parameters.desire = withDelta(parameters.desire, 1);
    const finalExcitement = excitement - 10;
    return { outcome: "accepted", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 2, finalExcitement, random), parameters, kissed: true, first, public: !secluded };
  }
  if (acceptsBaseline && !secluded && excitement < 100) {
    parameters.affection = withDelta(parameters.affection, -1);
    parameters.desire = withDelta(parameters.desire, 1);
    parameters.submission = withDelta(parameters.submission, -1);
    const finalExcitement = excitement - 20;
    return { outcome: "publicRejected", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 1, finalExcitement, random), parameters, kissed: false, first, public: true };
  }
  if (parameters.affection >= 20) {
    parameters.affection = withDelta(parameters.affection, -1);
    parameters.submission = withDelta(parameters.submission, -2);
    parameters.initiative = withDelta(parameters.initiative, 1);
    const finalExcitement = excitement - 30;
    return { outcome: "rejected", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 21, finalExcitement, random), parameters, kissed: false, first, public: !secluded };
  }
  parameters.affection = withDelta(parameters.affection, -3);
  parameters.desire = withDelta(parameters.desire, -2);
  parameters.submission = withDelta(parameters.submission, -3);
  parameters.initiative = withDelta(parameters.initiative, 1);
  const finalExcitement = excitement - 60;
  return { outcome: "stronglyRejected", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 21, finalExcitement, random), parameters, kissed: false, first, public: !secluded };
}

function selectKissLines(dialogue: KissDialogue, result: ReturnType<typeof resolveKiss>) {
  if (!result.kissed) return dialogue[result.outcome];
  if (result.first && result.outcome === "ecstatic") return dialogue.firstEcstatic;
  if (result.first && result.public) return dialogue.firstPublic;
  if (result.first) return dialogue.firstSecluded;
  return dialogue[result.outcome];
}

/** CE36 cmd8～188: 「曖昧にほのめかす」. */
function resolveLoveAtmosphereScore(atmosphere: Atmosphere, tier: "low" | "middle" | "high") {
  if (["happy", "romantic", "desire"].includes(atmosphere)) return { low: 3, middle: 7, high: 9 }[tier];
  if (["sad", "awkward", "fear"].includes(atmosphere)) return { low: 1, middle: 4, high: 5 }[tier];
  return { low: 2, middle: 6, high: 8 }[tier];
}

function resolveHintLove(character: CharacterRuntimeState, atmosphere: Atmosphere): { outcome: LoveOutcome; excitement: number; parameters: CharacterRuntimeState["parameters"] } {
  const { affection } = character.parameters;
  const tier = affection < 0 ? "low" : affection < 30 ? "middle" : "high";
  const moodScore = resolveLoveAtmosphereScore(atmosphere, tier);
  const parameters = copyParameters(character.parameters);
  if (moodScore <= 4 && !character.relationship.charmed) {
    parameters.affection = withDelta(parameters.affection, -1);
    parameters.desire = withDelta(parameters.desire, -1);
    parameters.submission = withDelta(parameters.submission, -1);
    return { outcome: "rejected", excitement: moodScore, parameters };
  }
  if (moodScore <= 6) return { outcome: "ignored", excitement: moodScore, parameters };
  if (moodScore <= 8) {
    parameters.affection = withDelta(parameters.affection, 1);
    return { outcome: "received", excitement: moodScore, parameters };
  }
  if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 2);
  return { outcome: "fluttered", excitement: moodScore, parameters };
}

function resolveLoveMoodScore(character: CharacterRuntimeState, atmosphere: Atmosphere, lowThreshold: number, highThreshold: number) {
  const { affection } = character.parameters;
  const tier = affection < lowThreshold ? "low" : affection < highThreshold ? "middle" : "high";
  return resolveLoveAtmosphereScore(atmosphere, tier);
}

/** CE36 cmd193–260: 「冗談っぽく軽く言う」. */
function resolveJokingLove(character: CharacterRuntimeState, atmosphere: Atmosphere, random: RandomSource): { outcome: LoveOutcome; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  const excitement = resolveLoveMoodScore(character, atmosphere, 10, 40);
  const parameters = copyParameters(character.parameters);
  if (excitement <= 3 && !character.relationship.charmed) {
    parameters.desire = withDelta(parameters.desire, -1);
    parameters.submission = withDelta(parameters.submission, -1);
    parameters.affection = withDelta(parameters.affection, -2);
    return { outcome: "rejected", excitement, mood: resolveLegacyMoodChange(character.mood, 1, excitement, random), parameters };
  }
  if (excitement <= 5 && !character.relationship.charmed) {
    parameters.desire = withDelta(parameters.desire, -1);
    parameters.submission = withDelta(parameters.submission, -1);
    parameters.affection = withDelta(parameters.affection, -1);
    return { outcome: "ignored", excitement, mood: character.mood, parameters };
  }
  if (excitement <= 7) {
    parameters.submission = withDelta(parameters.submission, -1);
    parameters.initiative = withDelta(parameters.initiative, 1);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 2);
    const finalExcitement = character.parameters.affection + 40;
    return { outcome: "received", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 18, finalExcitement, random), parameters };
  }
  parameters.submission = withDelta(parameters.submission, -1);
  if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 2);
  return { outcome: "fluttered", excitement: character.parameters.affection, mood: resolveLegacyMoodChange(character.mood, 22, character.parameters.affection, random), parameters };
}

/** CE36 cmd264–334: 「高圧的に言う」. Its tier base adds M development. */
function resolvePressureLove(character: CharacterRuntimeState, atmosphere: Atmosphere, random: RandomSource): { outcome: LoveOutcome; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  const scoreBase = character.parameters.affection + character.parameters.development.m;
  const tier = scoreBase < 70 ? "low" : scoreBase < 100 ? "middle" : "high";
  const excitement = resolveLoveAtmosphereScore(atmosphere, tier);
  const parameters = copyParameters(character.parameters);
  if (excitement <= 3 && !character.relationship.charmed) {
    parameters.desire = withDelta(parameters.desire, -2);
    parameters.submission = withDelta(parameters.submission, -2);
    parameters.affection = withDelta(parameters.affection, -3);
    const moodExcitement = character.parameters.affection - 50;
    return { outcome: "rejected", excitement: moodExcitement, mood: resolveLegacyMoodChange(character.mood, 21, moodExcitement, random), parameters };
  }
  if (excitement <= 5 && !character.relationship.charmed) {
    parameters.desire = withDelta(parameters.desire, -1);
    parameters.submission = withDelta(parameters.submission, -1);
    parameters.affection = withDelta(parameters.affection, -1);
    return { outcome: "ignored", excitement, mood: character.mood, parameters };
  }
  if (excitement <= 8 || character.parameters.development.m <= 60) {
    parameters.submission = withDelta(parameters.submission, 2);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 2);
    return { outcome: "received", excitement, mood: character.mood, parameters };
  }
  parameters.desire = withDelta(parameters.desire, 1);
  parameters.submission = withDelta(parameters.submission, 2);
  if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 4);
  const moodExcitement = character.parameters.affection - 40;
  return { outcome: "fluttered", excitement: moodExcitement, mood: resolveLegacyMoodChange(character.mood, 22, moodExcitement, random), parameters };
}

/** CE36 cmd338–404 and cmd408–473: direct and passionate declarations use distinct effects. */
function resolveDirectLove(character: CharacterRuntimeState, mode: "straight" | "passionate", atmosphere: Atmosphere, random: RandomSource): { outcome: LoveOutcome; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  const passionate = mode === "passionate";
  const excitement = resolveLoveMoodScore(character, atmosphere, passionate ? 40 : 30, passionate ? 80 : 60);
  const parameters = copyParameters(character.parameters);
  const negativeMoodExcitement = character.parameters.affection - 10;
  if (excitement <= 4 && !character.relationship.charmed) {
    parameters.submission = withDelta(parameters.submission, -3);
    parameters.initiative = withDelta(parameters.initiative, passionate ? 2 : 1);
    parameters.affection = withDelta(parameters.affection, passionate ? -3 : -2);
    return { outcome: "rejected", excitement: negativeMoodExcitement, mood: resolveLegacyMoodChange(character.mood, 21, negativeMoodExcitement, random), parameters };
  }
  if (excitement <= (passionate ? 6 : 5) && !character.relationship.charmed) {
    parameters.submission = withDelta(parameters.submission, -2);
    parameters.affection = withDelta(parameters.affection, -1);
    return { outcome: "ignored", excitement, mood: character.mood, parameters };
  }
  if (excitement <= (passionate ? 8 : 7)) {
    parameters.submission = withDelta(parameters.submission, -3);
    parameters.initiative = withDelta(parameters.initiative, 1);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, passionate ? 1 : 2);
    return { outcome: "received", excitement, mood: character.mood, parameters };
  }
  parameters.submission = withDelta(parameters.submission, passionate ? -3 : -2);
  if (!passionate) parameters.initiative = withDelta(parameters.initiative, 1);
  if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, passionate ? 4 : 3);
  const moodExcitement = character.parameters.affection - (passionate ? 20 : 10);
  return { outcome: "fluttered", excitement: moodExcitement, mood: resolveLegacyMoodChange(character.mood, 22, moodExcitement, random), parameters };
}

/** CE37 cmd1～114. Atmosphere is the protagonist's legacy state, not target development. */
function resolveTeaseExcitement(character: CharacterRuntimeState, atmosphere: Atmosphere, eroticCommand = false) {
  const { affection, submission, development } = character.parameters;
  let excitement = affection + submission + development.m - (character.kinkType === "S" ? 20 : 0);
  // CE22 produces 19 from happy, 23 from fluttered, 24 from erotic, and
  // 20 / 21 from sad / displeased. CE37 applies +5 / +5 / +5 / -5 / -5.
  if (["happy", "romantic", "desire"].includes(atmosphere)) excitement += 5;
  if (atmosphere === "desire" && eroticCommand) excitement += 5;
  if (atmosphere === "sad" || atmosphere === "awkward") excitement -= 5;
  if (["happy", "fluttered", "erotic"].includes(character.mood)) excitement += 5;
  if (character.mood === "erotic" && eroticCommand) excitement += 5;
  if (["sad", "displeased"].includes(character.mood)) excitement -= 5;
  return excitement;
}

/** CE37 cmd1～114: non-explicit 「からかう」 only. */
function resolveLightTease(character: CharacterRuntimeState, atmosphere: Atmosphere, random: RandomSource): { outcome: TeaseOutcome; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  // The legacy values have two +101 offsets and M development has a +1
  // offset; CE37 subtracts 203, leaving this unaveraged web-scale total.
  let excitement = resolveTeaseExcitement(character, atmosphere);
  if (character.relationship.charmed) excitement = Math.max(excitement, 40);
  const parameters = copyParameters(character.parameters);
  if (excitement < 20) {
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, -2);
    const finalExcitement = excitement + 15;
    return { outcome: "angry", excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 21, finalExcitement, random), parameters };
  }
  const notInMood = isNegativeAtmosphere(atmosphere) || atmosphere === "normal" && excitement < 40;
  if (!character.relationship.charmed && notInMood) {
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, -1);
    return { outcome: "notInMood", excitement, mood: character.mood, parameters };
  }
  parameters.submission = withDelta(parameters.submission, 1);
  return { outcome: "accepted", excitement, mood: character.mood, parameters };
}

type HarshTeaseId = Exclude<TeaseId, "light">;

/** CE37 cmd122～514. `previousCommandId` preserves V23's whole tease-group check. */
function resolveHarshTease(
  gameState: GameState,
  character: CharacterRuntimeState,
  teaseId: HarshTeaseId,
  previousCommandId: ConversationCommandId | null,
  atmosphere: Atmosphere,
  locationPrivacy: GameState["world"]["locationPrivacy"],
  random: RandomSource,
) {
  const parameters = copyParameters(character.parameters);
  let excitement = resolveTeaseExcitement(character, atmosphere, teaseId === "eroticCommand");
  const isPreviousTease = previousCommandId?.startsWith("tease:") ?? false;
  const charmedFloor = teaseId === "scold" ? 50 : teaseId === "hurt" || teaseId === "eroticCommand" ? 60 : 70;
  if (character.relationship.charmed || character.characterId === "13") excitement = Math.max(excitement, charmedFloor);
  const privateBonus = teaseId === "eroticCommand" || teaseId === "humiliatingCommand" ? 20 : 0;
  const repeatLeaveThreshold = teaseId === "scold" ? 50 : teaseId === "hurt" ? 60 : 0;
  const negativeThreshold = teaseId === "scold" ? 20 : teaseId === "hurt" || teaseId === "eroticCommand" ? 30 : 35;
  const disappointedThreshold = teaseId === "scold" ? 50 : teaseId === "hurt" || teaseId === "eroticCommand" ? 60 : 70;
  const neutralThreshold = teaseId === "scold" ? 70 : teaseId === "hurt" ? 80 : teaseId === "eroticCommand" ? 100 : 110;
  const arousedDevelopmentThreshold = teaseId === "scold" || teaseId === "eroticCommand" ? 100 : 150;
  if (isPreviousTease && excitement < repeatLeaveThreshold && (teaseId === "scold" || teaseId === "hurt")) {
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, teaseId === "scold" ? -6 : -10);
    parameters.desire = withDelta(parameters.desire, teaseId === "scold" ? -3 : -2);
    parameters.submission = withDelta(parameters.submission, teaseId === "scold" ? -3 : -2);
    if (teaseId === "scold") parameters.initiative = withDelta(parameters.initiative, 3);
    return { outcome: "leaveAngry" as const, excitement: 0, mood: resolveLegacyMoodChange(character.mood, 21, 0, random), parameters, targetArousalDelta: 0 };
  }
  if (excitement < negativeThreshold) {
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, teaseId === "scold" ? -3 : teaseId === "hurt" ? -6 : teaseId === "eroticCommand" ? -12 : -15);
    parameters.desire = withDelta(parameters.desire, teaseId === "scold" ? -2 : teaseId === "hurt" ? -4 : -3);
    parameters.submission = withDelta(parameters.submission, teaseId === "scold" ? -2 : teaseId === "hurt" ? -1 : -3);
    const finalExcitement = teaseId === "scold" ? excitement : teaseId === "hurt" ? excitement - 10 : 0;
    return { outcome: "angry" as const, excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 21, finalExcitement, random), parameters, targetArousalDelta: 0 };
  }
  if (excitement < disappointedThreshold) {
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, teaseId === "scold" ? -4 : teaseId === "hurt" ? -5 : teaseId === "eroticCommand" ? -6 : -8);
    parameters.desire = withDelta(parameters.desire, teaseId === "scold" ? -1 : teaseId === "hurt" || teaseId === "humiliatingCommand" ? -2 : 0);
    parameters.submission = withDelta(parameters.submission, teaseId === "scold" ? -1 : teaseId === "humiliatingCommand" ? -2 : teaseId === "eroticCommand" ? -2 : 0);
    if (teaseId === "eroticCommand" || teaseId === "humiliatingCommand") parameters.initiative = withDelta(parameters.initiative, 2);
    const finalExcitement = excitement - (teaseId === "scold" ? 15 : teaseId === "hurt" ? 25 : teaseId === "eroticCommand" ? 30 : 40);
    return { outcome: "disappointed" as const, excitement: finalExcitement, mood: resolveLegacyMoodChange(character.mood, 21, finalExcitement, random), parameters, targetArousalDelta: 0 };
  }
  if (privateBonus > 0 && locationPrivacy === "secluded") excitement += privateBonus;
  if (excitement < neutralThreshold) {
    if (teaseId === "scold") {
      if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, -1);
      parameters.submission = withDelta(parameters.submission, 1);
      parameters.development.m += 1;
    } else if (teaseId === "hurt") {
      parameters.submission = withDelta(parameters.submission, 2);
      parameters.development.m += 1;
    } else {
      parameters.desire = withDelta(parameters.desire, teaseId === "eroticCommand" ? 1 : 0);
      parameters.submission = withDelta(parameters.submission, teaseId === "humiliatingCommand" ? 1 : 0);
      if (teaseId === "humiliatingCommand") parameters.development.m += 1;
      if (character.kinkType === "S" && !character.relationship.charmed) parameters.affection = withDelta(parameters.affection, -2);
    }
    return { outcome: "deflect" as const, excitement, mood: character.mood, parameters, targetArousalDelta: 0 };
  }
  if (parameters.development.m + parameters.desire >= arousedDevelopmentThreshold) {
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
    parameters.desire = withDelta(parameters.desire, teaseId === "scold" ? 2 : teaseId === "hurt" ? 3 : teaseId === "eroticCommand" ? 4 : 3);
    parameters.submission = withDelta(parameters.submission, teaseId === "scold" ? 2 : teaseId === "hurt" ? 3 : teaseId === "eroticCommand" ? 3 : 4);
    return { outcome: "aroused" as const, excitement, mood: character.mood, parameters, targetArousalDelta: teaseId === "scold" || teaseId === "hurt" ? 2 : teaseId === "eroticCommand" ? 3 : 2 };
  }
  parameters.desire = withDelta(parameters.desire, teaseId === "eroticCommand" ? 3 : 0);
  parameters.submission = withDelta(parameters.submission, teaseId === "scold" ? 3 : teaseId === "hurt" ? 4 : teaseId === "eroticCommand" ? 2 : 4);
  if (teaseId === "scold") {
    parameters.initiative = withDelta(parameters.initiative, -2);
    parameters.development.m += 1;
  } else if (teaseId === "hurt") {
    parameters.initiative = withDelta(parameters.initiative, -3);
    parameters.development.m += 1;
  } else if (teaseId === "eroticCommand") {
    parameters.development.m += 1;
  } else if (teaseId === "humiliatingCommand") {
    parameters.development.m += 2;
  }
  return { outcome: "obey" as const, excitement, mood: character.mood, parameters, targetArousalDelta: teaseId === "eroticCommand" ? 2 : 0 };
}

function applyTalkEffects(gameState: GameState, character: CharacterRuntimeState, topicId: TalkTopicId, outcome: TalkOutcome) {
  if (character.relationship.charmed) return character.parameters;
  let delta: number;
  if (outcome === "repeat") delta = -1;
  else if (topicId === "love") delta = outcome === "failure" ? -3 : outcome === "weak" ? -1 : outcome === "moderate" || outcome === "good" ? 1 : outcome === "great" ? 2 : 0;
  else if (topicId === "erotic") delta = outcome === "failure" ? -4 : outcome === "weak" ? -2 : outcome === "great" ? 1 : 0;
  else delta = outcome === "failure" ? -2 : outcome === "moderate" || outcome === "good" ? 1 : outcome === "great" ? 2 : 0;
  if ((outcome === "good" || outcome === "great") && resolveProtagonistPersonalityType(gameState) === character.preferredProtagonistType) delta += 1;
  return { ...character.parameters, affection: withDelta(character.parameters.affection, delta) };
}

function selectPlaceLines(character: CharacterRuntimeState, topic: PlaceTalkDialogue, locationId: string | undefined, locationName: string | undefined) {
  const sourceMapId = locationId ? locations[locationId]?.sourceMapIds?.[0] : undefined;
  const schedule = characterScheduleDefinitions[character.characterId];
  if (isScheduleHomeLocation(schedule, locationId)) return topic.home;
  const special = sourceMapId === undefined ? undefined : topic.special?.[`${character.characterId}:${sourceMapId}`];
  if (special) return special;
  if (sourceMapId === 4 || sourceMapId === 10) return topic.crowded;
  if (isScheduleFamiliarMap(schedule, sourceMapId)) return topic.known;
  return topic.unknown.map((line) => line.replaceAll("{{locationName}}", locationName ?? ""));
}

/** CE25/28/29/31 write V24 and sometimes adjust V22 before CE21 runs. */
function resolveTalkMood(
  character: CharacterRuntimeState,
  topicId: TalkTopicId,
  outcome: TalkOutcome,
  excitement: number,
  random: RandomSource,
): { mood: CharacterMood; excitement: number } {
  let finalExcitement = excitement;
  let code: LegacyMoodChangeCode = 0;
  if (outcome === "failure") code = 21;
  else if (outcome === "weak" || outcome === "repeat") code = 1;
  else if (outcome === "good" || outcome === "great") {
    if (topicId === "love") {
      code = 22;
      finalExcitement -= 20;
    } else if (topicId === "erotic") {
      if (outcome === "great") {
        code = 23;
        finalExcitement -= 20;
      }
    } else {
      code = 18;
    }
  }
  return {
    mood: resolveLegacyMoodChange(character.mood, code, finalExcitement, random),
    excitement: finalExcitement,
  };
}

function resolveConversationCommandEffects(gameState: GameState, characterId: string, commandId: ConversationCommandId, dialogue: CharacterConversationDialogue, options: { previousCommandId?: ConversationCommandId | null; excitement?: number; atmosphere?: Atmosphere; locationId?: string; locationName?: string; locationPrivacy?: GameState["world"]["locationPrivacy"]; actorInitiated?: boolean; usedPlaceSpecific?: boolean; random?: RandomSource } = {}): ConversationResolution {
  const character = gameState.characters[characterId];
  if (!character) throw new Error(`Unknown characterId: ${characterId}`);
  if (!isConversationCommandAvailable(character, commandId)) throw new Error(`Conversation command limit reached: ${commandId}`);
  const previousCommandId = options.previousCommandId ?? null;
  const atmosphere = options.atmosphere ?? "normal";
  const random = options.random ?? fallbackRandom;
  if (commandId.startsWith("talk:")) {
    const topicId = commandId.slice("talk:".length) as TalkTopicId;
    // CE26／27 chooses its visible topic branch before CE31 calls CE30.
    const talkResult = resolveTalkOutcome(gameState, character, topicId, previousCommandId, atmosphere, random, options.excitement, options.usedPlaceSpecific);
    const { outcome } = talkResult;
    const actorInitiatedTopic = options.actorInitiated && (topicId === "trend" || topicId === "hobby");
    const parameters = actorInitiatedTopic ? character.parameters : applyTalkEffects(gameState, character, topicId, outcome);
    const moodResult = actorInitiatedTopic
      ? { mood: character.mood, excitement: talkResult.excitement }
      : resolveTalkMood(character, topicId, outcome, talkResult.excitement, random);
    const { mood, excitement } = moodResult;
    if (topicId === "place") {
      const topicLines = selectPlaceLines(character, dialogue.talk.place, options.locationId, options.locationName);
      const repeatLines = outcome === "repeat" ? dialogue.talk.place.repeat : [];
      const useGenericFallback = options.usedPlaceSpecific === true;
      // CE25's later use falls through to CE31, whose group text is the same
      // generic reply table used by player-selected trend/hobby.
      const genericLines = dialogue.talk.trend.response?.[outcome] ?? [];
      const resultExpression = portraitExpressionFor(dialogue, character, commandId, outcome);
      const placePages = outcome === "repeat"
        ? pages(repeatLines, resultExpression)
        : useGenericFallback
          ? inlineTalkPage([], genericLines, outcome, resultExpression)
          : pages(topicLines, portraitExpressionFor(dialogue, character, commandId, "special"));
      return {
        gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood, parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
        // CE31's repeat branch invokes CE148 and exits immediately.  It does
        // not fall through to the normal "話は…盛り上がった" result page.
        pages: placePages, commandId, outcome, excitement, mood,
        usedPlaceSpecific: outcome === "repeat" ? options.usedPlaceSpecific : true,
      };
    }
    const topic = dialogue.talk[topicId];
    const topicLines = options.actorInitiated ? selectTopicLines(character, topic, random) : [];
    const responseLines = topic.response?.[outcome] ?? [];
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood, parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      // CE26/27 use CE31, while CE28/29 contain the analogous early-exit
      // branch themselves.  In every case a consecutive topic only shows
      // CE148's response: neither the original topic nor a result narration.
      pages: outcome === "repeat"
        ? pages(topic.response!.repeat, portraitExpressionFor(dialogue, character, commandId, outcome))
        : actorInitiatedTopic
          ? pages(topicLines, portraitExpressionFor(dialogue, character, commandId, "actorInitiated"))
          : inlineTalkPage(topicLines, responseLines, outcome, portraitExpressionFor(dialogue, character, commandId, outcome)), commandId, outcome, excitement, mood,
    };
  }
  if (commandId === "touch:subtle") {
    const result = resolveSubtleTouch(character, previousCommandId, atmosphere, options.locationId, random);
    const selected = dialogue.touch.subtle[result.outcome];
    const portraitExpression = portraitExpressionFor(dialogue, character, commandId, result.outcome);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: result.outcome === "accepted"
        ? [{ lines: [...subtleTouchNarration.lines, ...selected.map((text) => [{ text }])], portraitExpression }]
        : pages(selected, portraitExpression), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "touch:gentle") {
    const result = resolveGentleTouch(character, atmosphere, options.locationId, random);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.touch.gentle[result.outcome], portraitExpressionFor(dialogue, character, commandId, result.outcome)), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "touch:hug") {
    const result = resolveHug(character, atmosphere, options.locationId, random);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.touch.hug[result.outcome], portraitExpressionFor(dialogue, character, commandId, result.outcome)), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "touch:kiss") {
    const result = resolveKiss(character, previousCommandId, options.excitement ?? 0, options.locationPrivacy ?? gameState.world.locationPrivacy, options.locationId, random);
    const expressionOutcome = result.first && result.kissed
      ? result.outcome === "ecstatic" ? "firstEcstatic" : result.public ? "firstPublic" : "firstSecluded"
      : result.outcome;
    return {
      gameState: {
        ...gameState,
        characters: {
          ...gameState.characters,
          [characterId]: {
            ...character,
            mood: result.mood,
            parameters: result.parameters,
            relationship: result.kissed ? { ...character.relationship, hasKissedProtagonist: true } : character.relationship,
            daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } },
          },
        },
      },
      pages: pages(selectKissLines(dialogue.touch.kiss, result), portraitExpressionFor(dialogue, character, commandId, expressionOutcome)), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "love:hint") {
    const result = resolveHintLove(character, atmosphere);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.love.hint[result.outcome], portraitExpressionFor(dialogue, character, commandId, result.outcome)), commandId, outcome: result.outcome, excitement: result.excitement, mood: character.mood,
    };
  }
  if (commandId === "love:joking") {
    const result = resolveJokingLove(character, atmosphere, random);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.love.joking[result.outcome], portraitExpressionFor(dialogue, character, commandId, result.outcome)), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "love:pressure") {
    const result = resolvePressureLove(character, atmosphere, random);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.love.pressure[result.outcome], portraitExpressionFor(dialogue, character, commandId, result.outcome)), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "love:straight" || commandId === "love:passionate") {
    const mode = commandId.slice("love:".length) as "straight" | "passionate";
    const result = resolveDirectLove(character, mode, atmosphere, random);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.love[mode][result.outcome], portraitExpressionFor(dialogue, character, commandId, result.outcome)), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "tease:light") {
    const result = resolveLightTease(character, atmosphere, random);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.tease.light[result.outcome], portraitExpressionFor(dialogue, character, commandId, result.outcome)), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId.startsWith("tease:")) {
    const teaseId = commandId.slice("tease:".length) as HarshTeaseId;
    const result = resolveHarshTease(gameState, character, teaseId, previousCommandId, atmosphere, options.locationPrivacy ?? gameState.world.locationPrivacy, random);
    return {
      gameState: {
        ...gameState,
        characters: {
          ...gameState.characters,
          [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } },
        },
      },
      pages: pages(dialogue.tease[teaseId][result.outcome], portraitExpressionFor(dialogue, character, commandId, result.outcome)), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood, targetArousalDelta: result.targetArousalDelta,
    };
  }
  const complimentId = commandId.slice("compliment:".length) as ComplimentId;
  const complimentResult = resolveOutcome(character, complimentId, previousCommandId, atmosphere, random);
  const { outcome } = complimentResult;
  const { mood, excitement } = resolveComplimentMood(character, outcome, complimentResult.excitement, atmosphere, random);
  const selected = outcome === "failure" ? dialogue.compliment.failure[complimentId] : outcome === "success" ? dialogue.compliment.success[complimentId] : dialogue.compliment[outcome];
  return { gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood, parameters: applyComplimentEffects(character, complimentId, outcome), daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } }, pages: pages(selected, portraitExpressionFor(dialogue, character, commandId, outcome)), commandId, outcome, excitement, mood };
}

/**
 * CE2's shared conversation loop advances CE59 after every completed leaf
 * command. Keeping that transition here means every character and caller
 * receives the same 15-minute cost; menu navigation never invokes this resolver.
 */
export function resolveConversationCommand(
  gameState: GameState,
  characterId: string,
  commandId: ConversationCommandId,
  dialogue: CharacterConversationDialogue,
  options: Parameters<typeof resolveConversationCommandEffects>[4] = {},
): ConversationResolution {
  const resolution = resolveConversationCommandEffects(gameState, characterId, commandId, dialogue, options);
  return {
    ...resolution,
    pages: resolution.pages.map((page) => withDeveloperTextSources(
      page,
      collectVisibleConversationSources(dialogue, commandId, page),
    )),
    gameState: advanceAfterConversationCommand(resolution.gameState),
  };
}
