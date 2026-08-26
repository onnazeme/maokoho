import { characterCatalog } from "./characterCatalog";
import type { DialoguePageContent } from "./dialogue";
import { locations, type Atmosphere } from "./locations";
import { resolveProtagonistPersonalityType } from "./protagonistPersonality";
import {
  applyRelationshipDelta,
  type CharacterMood,
  type CharacterRuntimeState,
  type GameState,
  type RandomSource,
} from "./state";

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
  readonly unknown: readonly string[] | ((locationName: string) => readonly string[]);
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

export interface CharacterConversationDialogue {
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
}

export interface ConversationResolution {
  gameState: GameState;
  pages: DialoguePageContent[];
  commandId: ConversationCommandId;
  outcome: ComplimentOutcome | TalkOutcome | TouchOutcome | LoveOutcome | TeaseOutcome | HarshTeaseOutcome;
  excitement: number;
  mood: CharacterMood;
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

const pages = (lines: readonly string[]): DialoguePageContent[] => [{ lines: lines.map((text) => [{ text }]) }];

/**
 * CE24/35 show V4–V7 and the next menu together.  A command therefore must
 * return one message box, not a character page followed by a result page.
 */
function inlinePage(...lineGroups: readonly (readonly string[])[]): DialoguePageContent[] {
  const lines = lineGroups.flat();
  if (lines.length > 4) throw new Error(`Legacy conversation message exceeds V4–V7: ${lines.length} lines`);
  return pages(lines);
}

function inlineTalkPage(contentLines: readonly string[], responseLines: readonly string[], outcome: TalkOutcome): DialoguePageContent[] {
  const narration = talkResultPage(outcome);
  const lines = [
    ...contentLines.map((text) => [{ text }]),
    ...responseLines.map((text) => [{ text }]),
    ...(narration?.lines ?? []),
  ];
  if (lines.length > 4) throw new Error(`Legacy talk message exceeds V4–V7: ${lines.length} lines`);
  return [{ lines }];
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

function complimentMoodModifier(complimentId: ComplimentId, mood: CharacterMood) {
  // CE32 checks the target actor's State 19/20/21/22/23/24, not a location label.
  if (mood === "sad") return 5;
  if (mood === "fluttered") return -30;
  if (mood === "fear" && (complimentId === "cute" || complimentId === "cool" || complimentId === "beautiful")) return -10;
  if (mood === "displeased") return complimentId === "effort" ? -20 : -30;
  if (mood === "erotic" || mood === "awkward") return 10;
  return 0;
}

function resolveComplimentScore(character: CharacterRuntimeState, complimentId: ComplimentId) {
  const { affection, submission, initiative, development } = character.parameters;
  const modifier = complimentMoodModifier(complimentId, character.mood);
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

function resolveOutcome(character: CharacterRuntimeState, complimentId: ComplimentId, previousCommandId: ConversationCommandId | null, random: RandomSource): { outcome: ComplimentOutcome; excitement: number } {
  const commandId: ConversationCommandId = `compliment:${complimentId}`;
  const repeated = previousCommandId === commandId && !character.relationship.charmed && (complimentId !== "cute" || character.parameters.affection <= 59);
  if (repeated) return { outcome: "repeat", excitement: 40 };
  if (isInvalidCompliment(character, complimentId, previousCommandId)) return { outcome: "invalid", excitement: random.nextIntInclusive(40, 80) };
  const excitement = resolveComplimentScore(character, complimentId);
  if (excitement < 0) return { outcome: "failure", excitement: 40 };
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

function moodForOutcome(character: CharacterRuntimeState, outcome: ComplimentOutcome, random: RandomSource): CharacterMood {
  // CE21's comparison branches likewise compare a random variable to itself,
  // so every permitted transition below is deterministic once its V24 result is set.
  if (outcome === "failure") return ["happy", "fluttered", "erotic"].includes(character.mood) ? "normal" : character.mood;
  if (outcome === "normal") return ["happy", "fluttered"].includes(character.mood) ? character.mood : ["sad", "displeased"].includes(character.mood) ? "normal" : "happy";
  if (outcome === "success") {
    const becomesFluttered = random.nextIntInclusive(40, 100) <= character.parameters.affection;
    if (becomesFluttered) return ["fluttered", "erotic"].includes(character.mood) ? character.mood : ["sad", "displeased"].includes(character.mood) ? "normal" : "fluttered";
    return ["happy", "fluttered"].includes(character.mood) ? character.mood : ["sad", "displeased"].includes(character.mood) ? "normal" : "happy";
  }
  return outcome === "invalid" && (character.mood === "sad" || character.mood === "displeased") ? "normal" : character.mood;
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
  if (atmosphere === "sad") return excitement - 10;
  return excitement;
}

function resolveTalkExcitement(gameState: GameState, character: CharacterRuntimeState, topicId: TalkTopicId, atmosphere: Atmosphere, random: RandomSource) {
  if (topicId === "place") {
    // CE25 cmd18–47: its own base and mood modifiers; affection does not enter this topic.
    let excitement = 45;
    if (character.mood === "sad") excitement += 10;
    if (character.mood === "erotic") excitement += 5;
    if (character.mood === "awkward") excitement -= 5;
    if (character.mood === "fear" || character.mood === "displeased") excitement -= 10;
    excitement += random.nextIntInclusive(-10, 10);
    return character.relationship.charmed ? Math.max(excitement, 20) : excitement;
  }
  if (topicId === "love" || topicId === "erotic") {
    let excitement = topicId === "love"
      ? Math.min(55, 20 + character.parameters.affection)
      : Math.min(55, 10 + character.parameters.affection + character.parameters.desire);
    excitement = applyTalkAtmosphere(excitement, atmosphere);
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
  const activePreference = character.preferredProtagonistType === "dom" || character.preferredProtagonistType === "bright";
  let excitement = topicId === "trend" ? (activePreference ? 50 : 40) : (activePreference ? 40 : 50);
  excitement += topicId === "trend" ? gameState.protagonist.activityAxis / 5 : -gameState.protagonist.activityAxis / 5;
  excitement = applyTalkAtmosphere(excitement, atmosphere);
  if (character.mood === "sad") excitement -= 10;
  if (character.mood === "fear") excitement -= 10;
  if (character.mood === "displeased") excitement -= 15;
  if (character.mood === "erotic") excitement -= 10;
  if (character.mood === "happy") excitement += 10;
  if (character.mood === "fluttered") excitement += 5;
  const affection = character.parameters.affection;
  if (affection > 0) excitement += random.nextIntInclusive(0, Math.min(20, affection));
  if (affection < 0) excitement -= random.nextIntInclusive(0, Math.min(20, -affection));
  excitement += random.nextIntInclusive(-10, 10);
  if (character.relationship.charmed) excitement = Math.max(excitement, 45);
  if (character.mood === "erotic") excitement = Math.max(excitement, 20);
  return excitement;
}

function resolveTalkOutcome(gameState: GameState, character: CharacterRuntimeState, topicId: TalkTopicId, previous: ConversationCommandId | null, atmosphere: Atmosphere, random: RandomSource) {
  // CE25 cmd6–18 sends a repeated place topic through CE31 with V22 = 30,
  // rather than CE30's generic repeat penalty.
  if (topicId === "place" && previous === "talk:place") return { outcome: "repeat" as const, excitement: 30 };
  const excitement = resolveTalkExcitement(gameState, character, topicId, atmosphere, random);
  if (previous === `talk:${topicId}` && !character.relationship.charmed && (!(topicId === "love" || topicId === "erotic") || excitement < 80)) return { outcome: "repeat" as const, excitement: 30 };
  if (excitement <= 15) return { outcome: "failure" as const, excitement };
  if (excitement <= 40) return { outcome: "weak" as const, excitement };
  if (excitement < 60) return { outcome: "moderate" as const, excitement };
  if (excitement < 80) return { outcome: "good" as const, excitement };
  return { outcome: "great" as const, excitement };
}

/** CE33 cmd1～95: non-explicit 「さりげなく触れる」 only. */
function resolveSubtleTouch(character: CharacterRuntimeState, previousCommandId: ConversationCommandId | null): { outcome: Extract<TouchOutcome, "rejected" | "noticed" | "accepted" | "aware">; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  const { affection, desire, submission } = character.parameters;
  let excitement = Math.trunc((affection + desire + submission) / 3);
  if (character.mood === "sad") excitement += 5;
  if (character.mood === "erotic") excitement += 10;
  if (character.mood === "awkward") excitement += 15;
  if (character.mood === "fear") excitement -= 10;
  if (character.mood === "displeased") excitement -= 20;
  const parameters = copyParameters(character.parameters);
  const negativeMood = character.mood === "sad" || character.mood === "displeased";
  if (!character.relationship.charmed && (excitement <= -10 || negativeMood)) {
    parameters.affection = withDelta(parameters.affection, -2);
    parameters.submission = withDelta(parameters.submission, -2);
    return { outcome: "rejected", excitement: 50, mood: "displeased", parameters };
  }
  if (excitement >= 60 && (character.mood === "erotic" || desire >= 60 || affection >= 80)) {
    parameters.desire = withDelta(parameters.desire, 1);
    return { outcome: "aware", excitement: Math.max(excitement + 25, 80), mood: "fluttered", parameters };
  }
  const previousWasConversation = previousCommandId?.startsWith("talk:") || previousCommandId?.startsWith("compliment:");
  if (!previousWasConversation) return { outcome: "noticed", excitement: 50, mood: character.mood, parameters };
  parameters.desire = withDelta(parameters.desire, 1);
  return { outcome: "accepted", excitement, mood: character.mood, parameters };
}

function resolveTouchExcitement(character: CharacterRuntimeState) {
  const { affection, desire, submission } = character.parameters;
  let excitement = Math.trunc((affection + desire + submission) / 3);
  if (character.mood === "sad") excitement += 5;
  if (character.mood === "erotic") excitement += 10;
  if (character.mood === "awkward") excitement += 15;
  if (character.mood === "fear") excitement -= 10;
  if (character.mood === "displeased") excitement -= 20;
  return excitement;
}

/** CE3: V73 = 2 only when the desire score is the greatest of love/desire/submission. */
function isDesireType(character: CharacterRuntimeState) {
  const { affection, desire, submission, development } = character.parameters;
  const loveScore = affection + (development.p + development.b) / 2;
  const desireScore = desire + (development.p + development.b + development.a) / 3;
  const submissionScore = submission + development.m;
  return desireScore >= loveScore && desireScore >= submissionScore;
}

/** CE33 cmd99–168: non-explicit 「やさしく触れる」. */
function resolveGentleTouch(character: CharacterRuntimeState, random: RandomSource): { outcome: Extract<TouchOutcome, "rejected" | "insufficient" | "headpat" | "handholding">; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  const excitement = resolveTouchExcitement(character);
  const parameters = copyParameters(character.parameters);
  const totalDevelopment = parameters.development.a + parameters.development.m + parameters.development.p + parameters.development.b;
  if (character.mood === "erotic" && totalDevelopment >= 200 && isDesireType(character)) {
    parameters.submission = withDelta(parameters.submission, -1);
    parameters.initiative = withDelta(parameters.initiative, 1);
    return { outcome: "insufficient", excitement, mood: character.mood, parameters };
  }
  const succeeds = character.relationship.charmed || excitement >= 30 && (parameters.affection >= 20 || parameters.submission >= 10);
  if (!succeeds) {
    parameters.desire = withDelta(parameters.desire, -1);
    parameters.submission = withDelta(parameters.submission, -1);
    parameters.initiative = withDelta(parameters.initiative, 1);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, -1);
    return { outcome: "rejected", excitement, mood: "displeased", parameters };
  }
  parameters.desire = withDelta(parameters.desire, 1);
  parameters.submission = withDelta(parameters.submission, 1);
  if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
  const outcome = random.nextIntInclusive(0, 1) === 0 || parameters.affection < 40 ? "headpat" : "handholding";
  return { outcome, excitement: Math.max(excitement, 60), mood: "fluttered", parameters };
}

/** CE21 cmd22–32: V24=2 only clears a negative mood when random(40..80) < V22. */
function resolveHugUneasyMood(mood: CharacterMood, excitement: number, random: RandomSource) {
  if (!["sad", "fear", "displeased"].includes(mood)) return mood;
  return random.nextIntInclusive(40, 80) < excitement ? "normal" : mood;
}

/** CE21 cmd5–15: V24=1 only clears a positive mood when random(16..70) < V22. */
function resolveHugResistedMood(mood: CharacterMood, excitement: number, random: RandomSource) {
  if (!["happy", "fluttered", "erotic"].includes(mood)) return mood;
  return random.nextIntInclusive(16, 70) < excitement ? "normal" : mood;
}

/** CE33 cmd173–280: non-explicit 「抱きしめる」. */
function resolveHug(character: CharacterRuntimeState, random: RandomSource): { outcome: Extract<TouchOutcome, "rejected" | "resisted" | "uneasy" | "fluttered" | "ecstatic">; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  const base = resolveTouchExcitement(character);
  const parameters = copyParameters(character.parameters);
  const { affection, desire, submission } = parameters;
  if (base >= 100 && character.relationship.allegiance === "player" && affection >= 20 && desire >= 50 && submission >= 50) {
    parameters.desire = withDelta(parameters.desire, 1);
    parameters.submission = withDelta(parameters.submission, 2);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 2);
    return { outcome: "ecstatic", excitement: base + 40, mood: desire > submission ? "erotic" : "fluttered", parameters };
  }
  if (base >= 60 && affection >= 40 && submission >= 20) {
    parameters.desire = withDelta(parameters.desire, 1);
    parameters.submission = withDelta(parameters.submission, 1);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
    return { outcome: "fluttered", excitement: base + 20, mood: "fluttered", parameters };
  }
  if (character.relationship.charmed || base >= 30 && (affection >= 20 || submission >= 10)) {
    parameters.submission = withDelta(parameters.submission, 1);
    return { outcome: "uneasy", excitement: base, mood: resolveHugUneasyMood(character.mood, base, random), parameters };
  }
  if (base >= 10 && affection >= -10) {
    parameters.submission = withDelta(parameters.submission, -1);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, -1);
    return { outcome: "resisted", excitement: base + 30, mood: resolveHugResistedMood(character.mood, base, random), parameters };
  }
  parameters.desire = withDelta(parameters.desire, -1);
  parameters.submission = withDelta(parameters.submission, -2);
  parameters.initiative = withDelta(parameters.initiative, 1);
  if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, -2);
  return { outcome: "rejected", excitement: base, mood: "displeased", parameters };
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
  const isCabaretRoom = locationId !== undefined && locations[locationId]?.sourceMapIds?.includes(107) === true;
  const secluded = locationPrivacy === "secluded" || isCabaretRoom;
  const acceptsBaseline = excitement >= 50 && (parameters.affection >= 50 || parameters.submission >= 30);
  if (excitement >= 180 && character.relationship.allegiance === "player") {
    parameters.desire = withDelta(parameters.desire, repeated ? 1 : 2);
    parameters.submission = withDelta(parameters.submission, repeated ? 1 : 2);
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, repeated ? 1 : 3);
    return { outcome: "ecstatic", excitement: excitement + 70, mood: parameters.desire > parameters.submission ? "erotic" : "fluttered", parameters, kissed: true, first, public: !secluded };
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
    return { outcome: "fluttered", excitement: excitement + 40, mood: "fluttered", parameters, kissed: true, first, public: !secluded };
  }
  if (acceptsBaseline && secluded) {
    if (!repeated) {
      parameters.desire = withDelta(parameters.desire, 1);
      if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
    }
    return { outcome: "accepted", excitement: excitement - 10, mood: resolveHugUneasyMood(character.mood, excitement - 10, random), parameters, kissed: true, first, public: false };
  }
  if (character.relationship.charmed || isCabaretRoom) {
    parameters.desire = withDelta(parameters.desire, 1);
    return { outcome: "accepted", excitement: excitement - 10, mood: resolveHugUneasyMood(character.mood, excitement - 10, random), parameters, kissed: true, first, public: !secluded };
  }
  if (acceptsBaseline && !secluded && excitement < 100) {
    parameters.affection = withDelta(parameters.affection, -1);
    parameters.desire = withDelta(parameters.desire, 1);
    parameters.submission = withDelta(parameters.submission, -1);
    return { outcome: "publicRejected", excitement: excitement - 20, mood: resolveHugResistedMood(character.mood, excitement - 20, random), parameters, kissed: false, first, public: true };
  }
  if (parameters.affection >= 20) {
    parameters.affection = withDelta(parameters.affection, -1);
    parameters.submission = withDelta(parameters.submission, -2);
    parameters.initiative = withDelta(parameters.initiative, 1);
    return { outcome: "rejected", excitement: excitement - 30, mood: resolveLoveDispleasedMood(character.mood, excitement - 30, random), parameters, kissed: false, first, public: !secluded };
  }
  parameters.affection = withDelta(parameters.affection, -3);
  parameters.desire = withDelta(parameters.desire, -2);
  parameters.submission = withDelta(parameters.submission, -3);
  parameters.initiative = withDelta(parameters.initiative, 1);
  return { outcome: "stronglyRejected", excitement: excitement - 60, mood: resolveLoveDispleasedMood(character.mood, excitement - 60, random), parameters, kissed: false, first, public: !secluded };
}

function selectKissLines(dialogue: KissDialogue, result: ReturnType<typeof resolveKiss>) {
  if (!result.kissed) return dialogue[result.outcome];
  if (result.first && result.outcome === "ecstatic") return dialogue.firstEcstatic;
  if (result.first && result.public) return dialogue.firstPublic;
  if (result.first) return dialogue.firstSecluded;
  return dialogue[result.outcome];
}

/** CE36 cmd8～188: 「曖昧にほのめかす」. */
function resolveHintLove(character: CharacterRuntimeState): { outcome: LoveOutcome; excitement: number; parameters: CharacterRuntimeState["parameters"] } {
  const { affection } = character.parameters;
  const tier = affection < 0 ? "low" : affection < 30 ? "middle" : "high";
  // CE36 cmd50–132: use the actual State checks, not the nearby prose labels.
  // State 19 / 23 / 24 map to sad / erotic / awkward; State 20 / 21 / 22
  // map to fear / displeased / fluttered.  State 18 (happy) takes the base row.
  const moodScore = character.mood === "sad" || character.mood === "erotic" || character.mood === "awkward"
    ? { low: 3, middle: 7, high: 9 }[tier]
    : character.mood === "fear" || character.mood === "displeased" || character.mood === "fluttered"
      ? { low: 1, middle: 4, high: 5 }[tier]
      : { low: 2, middle: 6, high: 8 }[tier];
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

function resolveLoveMoodScore(character: CharacterRuntimeState, lowThreshold: number, highThreshold: number) {
  const { affection } = character.parameters;
  const tier = affection < lowThreshold ? "low" : affection < highThreshold ? "middle" : "high";
  return character.mood === "sad" || character.mood === "erotic" || character.mood === "awkward"
    ? { low: 3, middle: 7, high: 9 }[tier]
    : character.mood === "fear" || character.mood === "displeased" || character.mood === "fluttered"
      ? { low: 1, middle: 4, high: 5 }[tier]
      : { low: 2, middle: 6, high: 8 }[tier];
}

/** CE21 cmd39–70, used after CE36 writes V24=18. */
function resolveLoveHappyMood(mood: CharacterMood, excitement: number, random: RandomSource) {
  if (mood === "happy" || mood === "fluttered") return mood;
  if (random.nextIntInclusive(1, 40) > excitement - 40) return mood;
  return mood === "sad" || mood === "displeased" ? "normal" : "happy";
}

/** CE21 cmd122–153, used after CE36 writes V24=22. */
function resolveLoveFlutteredMood(mood: CharacterMood, excitement: number, random: RandomSource) {
  if (mood === "fluttered" || mood === "erotic") return mood;
  if (random.nextIntInclusive(1, 40) > excitement - 40) return mood;
  return mood === "sad" || mood === "displeased" ? "normal" : "fluttered";
}

/** CE21 cmd72–96, used after CE36 writes V24=21. */
function resolveLoveDispleasedMood(mood: CharacterMood, excitement: number, random: RandomSource) {
  if (mood === "displeased" || random.nextIntInclusive(1, 40) < excitement) return mood;
  return ["happy", "fluttered", "erotic"].includes(mood) ? "normal" : "displeased";
}

/** CE36 cmd193–260: 「冗談っぽく軽く言う」. */
function resolveJokingLove(character: CharacterRuntimeState, random: RandomSource): { outcome: LoveOutcome; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  const excitement = resolveLoveMoodScore(character, 10, 40);
  const parameters = copyParameters(character.parameters);
  if (excitement <= 3 && !character.relationship.charmed) {
    parameters.desire = withDelta(parameters.desire, -1);
    parameters.submission = withDelta(parameters.submission, -1);
    parameters.affection = withDelta(parameters.affection, -2);
    return { outcome: "rejected", excitement, mood: resolveHugResistedMood(character.mood, excitement, random), parameters };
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
    return { outcome: "received", excitement: excitement + 40, mood: resolveLoveHappyMood(character.mood, excitement + 40, random), parameters };
  }
  parameters.submission = withDelta(parameters.submission, -1);
  if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 2);
  return { outcome: "fluttered", excitement: character.parameters.affection, mood: resolveLoveFlutteredMood(character.mood, character.parameters.affection, random), parameters };
}

/** CE36 cmd264–334: 「高圧的に言う」. Its tier base adds M development. */
function resolvePressureLove(character: CharacterRuntimeState, random: RandomSource): { outcome: LoveOutcome; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  const scoreBase = character.parameters.affection + character.parameters.development.m;
  const tier = scoreBase < 70 ? "low" : scoreBase < 100 ? "middle" : "high";
  const excitement = character.mood === "sad" || character.mood === "erotic" || character.mood === "awkward"
    ? { low: 3, middle: 7, high: 9 }[tier]
    : character.mood === "fear" || character.mood === "displeased" || character.mood === "fluttered"
      ? { low: 1, middle: 4, high: 5 }[tier]
      : { low: 2, middle: 6, high: 8 }[tier];
  const parameters = copyParameters(character.parameters);
  if (excitement <= 3 && !character.relationship.charmed) {
    parameters.desire = withDelta(parameters.desire, -2);
    parameters.submission = withDelta(parameters.submission, -2);
    parameters.affection = withDelta(parameters.affection, -3);
    return { outcome: "rejected", excitement: character.parameters.affection - 50, mood: resolveLoveDispleasedMood(character.mood, character.parameters.affection - 50, random), parameters };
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
  return { outcome: "fluttered", excitement: moodExcitement, mood: resolveLoveFlutteredMood(character.mood, moodExcitement, random), parameters };
}

/** CE36 cmd338–404 and cmd408–473: direct and passionate declarations use distinct effects. */
function resolveDirectLove(character: CharacterRuntimeState, mode: "straight" | "passionate", random: RandomSource): { outcome: LoveOutcome; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  const passionate = mode === "passionate";
  const excitement = resolveLoveMoodScore(character, passionate ? 40 : 30, passionate ? 80 : 60);
  const parameters = copyParameters(character.parameters);
  const negativeMoodExcitement = character.parameters.affection - 10;
  if (excitement <= 4 && !character.relationship.charmed) {
    parameters.submission = withDelta(parameters.submission, -3);
    parameters.initiative = withDelta(parameters.initiative, passionate ? 2 : 1);
    parameters.affection = withDelta(parameters.affection, passionate ? -3 : -2);
    return { outcome: "rejected", excitement: negativeMoodExcitement, mood: resolveLoveDispleasedMood(character.mood, negativeMoodExcitement, random), parameters };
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
  return { outcome: "fluttered", excitement: moodExcitement, mood: resolveLoveFlutteredMood(character.mood, moodExcitement, random), parameters };
}

/** CE37 cmd1～114. Atmosphere is the protagonist's legacy state, not target development. */
function resolveTeaseExcitement(character: CharacterRuntimeState, atmosphere: Atmosphere) {
  const { affection, submission, development } = character.parameters;
  let excitement = affection + submission + development.m + (character.kinkType === "S" ? 20 : 0);
  // CE22 produces 19 from happy, 23 from fluttered, 24 from erotic, and
  // 20 / 21 from sad / displeased. CE37 applies +5 / +5 / +5 / -5 / -5.
  if (["happy", "romantic", "desire"].includes(atmosphere)) excitement += 5;
  if (atmosphere === "sad") excitement -= 5;
  if (["happy", "fluttered", "erotic"].includes(character.mood)) excitement += 5;
  if (["sad", "displeased"].includes(character.mood)) excitement -= 5;
  return excitement;
}

/** CE37 cmd1～114: non-explicit 「からかう」 only. */
function resolveLightTease(character: CharacterRuntimeState, atmosphere: Atmosphere): { outcome: TeaseOutcome; excitement: number; mood: CharacterMood; parameters: CharacterRuntimeState["parameters"] } {
  // The legacy values have two +101 offsets and M development has a +1
  // offset; CE37 subtracts 203, leaving this unaveraged web-scale total.
  let excitement = resolveTeaseExcitement(character, atmosphere);
  if (character.relationship.charmed) excitement = Math.max(excitement, 40);
  const parameters = copyParameters(character.parameters);
  if (excitement < 20) {
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, -2);
    return { outcome: "angry", excitement: 15, mood: "displeased", parameters };
  }
  if (excitement < 40) {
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
  let excitement = resolveTeaseExcitement(character, atmosphere);
  const isPreviousTease = previousCommandId?.startsWith("tease:") ?? false;
  const charmedFloor = teaseId === "scold" ? 50 : teaseId === "hurt" || teaseId === "eroticCommand" ? 60 : 70;
  if (character.relationship.charmed || character.characterId === "13") excitement = Math.max(excitement, charmedFloor);
  const privateBonus = teaseId === "eroticCommand" || teaseId === "humiliatingCommand" ? 20 : 0;
  const leaveThreshold = teaseId === "scold" ? 50 : teaseId === "hurt" ? 60 : teaseId === "eroticCommand" ? 30 : 35;
  const negativeThreshold = teaseId === "scold" ? 20 : teaseId === "hurt" || teaseId === "eroticCommand" ? 30 : 35;
  const neutralThreshold = teaseId === "scold" ? 70 : teaseId === "hurt" ? 80 : teaseId === "eroticCommand" ? 100 : 110;
  const arousedDevelopmentThreshold = teaseId === "scold" || teaseId === "eroticCommand" ? 100 : 150;
  if (isPreviousTease && excitement < leaveThreshold && (teaseId === "scold" || teaseId === "hurt")) {
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, teaseId === "scold" ? -6 : -10);
    parameters.desire = withDelta(parameters.desire, teaseId === "scold" ? -3 : -2);
    parameters.submission = withDelta(parameters.submission, teaseId === "scold" ? -3 : -2);
    if (teaseId === "scold") parameters.initiative = withDelta(parameters.initiative, 3);
    return { outcome: "leaveAngry" as const, excitement: 0, mood: "displeased" as const, parameters, protagonistArousalDelta: 0 };
  }
  if (excitement < negativeThreshold) {
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, teaseId === "scold" ? -3 : teaseId === "hurt" ? -6 : teaseId === "eroticCommand" ? -12 : -15);
    parameters.desire = withDelta(parameters.desire, teaseId === "scold" ? -2 : teaseId === "hurt" ? -4 : -3);
    parameters.submission = withDelta(parameters.submission, teaseId === "scold" ? -2 : teaseId === "hurt" ? -1 : -3);
    return { outcome: "angry" as const, excitement: teaseId === "hurt" ? excitement - 10 : 0, mood: resolveLoveDispleasedMood(character.mood, excitement, random), parameters, protagonistArousalDelta: 0 };
  }
  if (excitement < leaveThreshold) {
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, teaseId === "scold" ? -4 : teaseId === "hurt" ? -5 : teaseId === "eroticCommand" ? -6 : -8);
    parameters.desire = withDelta(parameters.desire, teaseId === "scold" ? -1 : teaseId === "hurt" ? -2 : 0);
    parameters.submission = withDelta(parameters.submission, teaseId === "scold" ? -1 : teaseId === "humiliatingCommand" ? -2 : teaseId === "eroticCommand" ? -2 : 0);
    if (teaseId === "eroticCommand" || teaseId === "humiliatingCommand") parameters.initiative = withDelta(parameters.initiative, 2);
    return { outcome: "disappointed" as const, excitement: excitement - (teaseId === "scold" ? 15 : teaseId === "hurt" ? 25 : teaseId === "eroticCommand" ? 30 : 40), mood: resolveLoveDispleasedMood(character.mood, excitement, random), parameters, protagonistArousalDelta: 0 };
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
    return { outcome: "deflect" as const, excitement, mood: character.mood, parameters, protagonistArousalDelta: 0 };
  }
  if (parameters.development.m + parameters.desire >= arousedDevelopmentThreshold) {
    if (!character.relationship.charmed) parameters.affection = withDelta(parameters.affection, 1);
    parameters.desire = withDelta(parameters.desire, teaseId === "scold" ? 2 : teaseId === "hurt" ? 3 : teaseId === "eroticCommand" ? 4 : 3);
    parameters.submission = withDelta(parameters.submission, teaseId === "scold" ? 2 : teaseId === "hurt" ? 3 : teaseId === "eroticCommand" ? 3 : 4);
    return { outcome: "aroused" as const, excitement, mood: character.mood, parameters, protagonistArousalDelta: teaseId === "scold" || teaseId === "hurt" ? 2 : teaseId === "eroticCommand" ? 3 : 2 };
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
  return { outcome: "obey" as const, excitement, mood: character.mood, parameters, protagonistArousalDelta: teaseId === "eroticCommand" ? 2 : 0 };
}

function applyTalkEffects(gameState: GameState, character: CharacterRuntimeState, outcome: TalkOutcome) {
  if (character.relationship.charmed) return character.parameters;
  let delta = outcome === "repeat" ? -1 : outcome === "failure" ? -2 : outcome === "good" ? 1 : outcome === "great" ? 2 : 0;
  if ((outcome === "good" || outcome === "great") && resolveProtagonistPersonalityType(gameState) === character.preferredProtagonistType) delta += 1;
  return { ...character.parameters, affection: withDelta(character.parameters.affection, delta) };
}

function selectPlaceLines(character: CharacterRuntimeState, topic: PlaceTalkDialogue, locationId: string | undefined, locationName: string | undefined) {
  const sourceMapId = locationId ? locations[locationId]?.sourceMapIds?.[0] : undefined;
  if (locationId === (character.characterId === "03" ? "maitHome" : "keithHouse")) return topic.home;
  const special = sourceMapId === undefined ? undefined : topic.special?.[`${character.characterId}:${sourceMapId}`];
  if (special) return special;
  if (sourceMapId === 4 || sourceMapId === 10) return topic.crowded;
  if ((sourceMapId === 1 || sourceMapId === 9) && (character.characterId === "03" || character.characterId === "04")) return topic.known;
  return typeof topic.unknown === "function" ? topic.unknown(locationName ?? "") : topic.unknown;
}

/** CE31 writes V24; CE21 applies the resulting mood transition. */
function resolveTalkMood(character: CharacterRuntimeState, outcome: TalkOutcome, excitement: number, random: RandomSource): CharacterMood {
  if (outcome === "failure") {
    if (character.mood === "displeased" || random.nextIntInclusive(1, 40) <= excitement) return character.mood;
    return ["happy", "fluttered", "erotic"].includes(character.mood) ? "normal" : "displeased";
  }
  if (outcome === "weak" || outcome === "moderate" || outcome === "repeat") {
    if (["happy", "fluttered", "erotic"].includes(character.mood) && random.nextIntInclusive(16, 70) > excitement) return "normal";
    return character.mood;
  }
  // CE21 cmd39–63: after excluding happy/fluttered, V22 - 40 < random(1..40)
  // is the *successful* transition into happy (or back to normal from a negative mood).
  if (character.mood === "happy" || character.mood === "fluttered" || random.nextIntInclusive(1, 40) <= excitement - 40) return character.mood;
  return ["sad", "displeased"].includes(character.mood) ? "normal" : "happy";
}

export function resolveConversationCommand(gameState: GameState, characterId: string, commandId: ConversationCommandId, dialogue: CharacterConversationDialogue, options: { previousCommandId?: ConversationCommandId | null; excitement?: number; atmosphere?: Atmosphere; locationId?: string; locationName?: string; locationPrivacy?: GameState["world"]["locationPrivacy"]; actorInitiated?: boolean; usedPlaceSpecific?: boolean; random?: RandomSource } = {}): ConversationResolution {
  const character = gameState.characters[characterId];
  if (!character) throw new Error(`Unknown characterId: ${characterId}`);
  if (!isConversationCommandAvailable(character, commandId)) throw new Error(`Conversation command limit reached: ${commandId}`);
  const previousCommandId = options.previousCommandId ?? null;
  const atmosphere = options.atmosphere ?? "normal";
  const random = options.random ?? fallbackRandom;
  if (commandId.startsWith("talk:")) {
    const topicId = commandId.slice("talk:".length) as TalkTopicId;
    // CE26／27 chooses its visible topic branch before CE31 calls CE30.
    const { outcome, excitement } = resolveTalkOutcome(gameState, character, topicId, previousCommandId, atmosphere, random);
    const parameters = applyTalkEffects(gameState, character, outcome);
    const mood = resolveTalkMood(character, outcome, excitement, random);
    if (topicId === "place") {
      const topicLines = selectPlaceLines(character, dialogue.talk.place, options.locationId, options.locationName);
      const repeatLines = outcome === "repeat" ? dialogue.talk.place.repeat : [];
      const useGenericFallback = options.usedPlaceSpecific === true;
      // CE25's later use falls through to CE31, whose group text is the same
      // generic reply table used by player-selected trend/hobby.
      const genericLines = dialogue.talk.trend.response?.[outcome] ?? [];
      const placePages = outcome === "repeat"
        ? pages(repeatLines)
        : useGenericFallback
          ? inlineTalkPage([], genericLines, outcome)
          : pages(topicLines);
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
        ? pages(topic.response!.repeat)
        : options.actorInitiated && (topicId === "trend" || topicId === "hobby")
          ? pages(topicLines)
          : inlineTalkPage(topicLines, responseLines, outcome), commandId, outcome, excitement, mood,
    };
  }
  if (commandId === "touch:subtle") {
    const result = resolveSubtleTouch(character, previousCommandId);
    const selected = dialogue.touch.subtle[result.outcome];
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: result.outcome === "accepted"
        ? [{ lines: [...subtleTouchNarration.lines, ...selected.map((text) => [{ text }])] }]
        : pages(selected), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "touch:gentle") {
    const result = resolveGentleTouch(character, random);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.touch.gentle[result.outcome]), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "touch:hug") {
    const result = resolveHug(character, random);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.touch.hug[result.outcome]), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "touch:kiss") {
    const result = resolveKiss(character, previousCommandId, options.excitement ?? 0, options.locationPrivacy ?? gameState.world.locationPrivacy, options.locationId, random);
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
      pages: pages(selectKissLines(dialogue.touch.kiss, result)), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "love:hint") {
    const result = resolveHintLove(character);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.love.hint[result.outcome]), commandId, outcome: result.outcome, excitement: result.excitement, mood: character.mood,
    };
  }
  if (commandId === "love:joking") {
    const result = resolveJokingLove(character, random);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.love.joking[result.outcome]), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "love:pressure") {
    const result = resolvePressureLove(character, random);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.love.pressure[result.outcome]), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "love:straight" || commandId === "love:passionate") {
    const mode = commandId.slice("love:".length) as "straight" | "passionate";
    const result = resolveDirectLove(character, mode, random);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.love[mode][result.outcome]), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId === "tease:light") {
    const result = resolveLightTease(character, atmosphere);
    return {
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } },
      pages: pages(dialogue.tease.light[result.outcome]), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  if (commandId.startsWith("tease:")) {
    const teaseId = commandId.slice("tease:".length) as HarshTeaseId;
    const result = resolveHarshTease(gameState, character, teaseId, previousCommandId, atmosphere, options.locationPrivacy ?? gameState.world.locationPrivacy, random);
    return {
      gameState: {
        ...gameState,
        protagonist: { ...gameState.protagonist, arousal: Math.max(0, gameState.protagonist.arousal + result.protagonistArousalDelta) },
        characters: {
          ...gameState.characters,
          [characterId]: { ...character, mood: result.mood, parameters: result.parameters, daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } },
        },
      },
      pages: pages(dialogue.tease[teaseId][result.outcome]), commandId, outcome: result.outcome, excitement: result.excitement, mood: result.mood,
    };
  }
  const complimentId = commandId.slice("compliment:".length) as ComplimentId;
  const { outcome, excitement } = resolveOutcome(character, complimentId, previousCommandId, random);
  const mood = moodForOutcome(character, outcome, random);
  const selected = outcome === "failure" ? dialogue.compliment.failure[complimentId] : outcome === "success" ? dialogue.compliment.success[complimentId] : dialogue.compliment[outcome];
  return { gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: { ...character, mood, parameters: applyComplimentEffects(character, complimentId, outcome), daily: { ...character.daily, commandCounts: { ...character.daily.commandCounts, [commandId]: (character.daily.commandCounts[commandId] ?? 0) + 1 } } } } }, pages: pages(selected), commandId, outcome, excitement, mood };
}
