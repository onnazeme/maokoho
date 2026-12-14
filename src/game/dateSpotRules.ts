import { getCharacterDialogue } from "../content/characters/interactionRegistry";
import { CommonConversationDialogue } from "../content/commonDialogue";
import { DateInteractionDefinitions } from "../content/dateSpotEvents";
import { characterCatalog } from "./characterCatalog";
import { characterDialogueSource, commonDialogueSource, resolveGreetingRelationshipType, withDeveloperTextSources, type DialoguePageContent } from "./dialogue";
import type { GameSession } from "./runtime";
import type { GameState } from "./state";
import { isDateSpotChoiceAvailable } from "./dateSpotChoiceAvailability";
import { applyDateSpotProtagonistChoice, resolveDateSpotReactionExpression } from "./dateSpotCommonRules";

export const dateSpotIds = ["date-spot-001", "date-spot-002", "date-spot-003"] as const;
export type DateSpotId = typeof dateSpotIds[number];

const heroComplimentActors = new Set([3, 4, 5, 7, 12, 18, 20, 28, 35, 36, 40, 45]);
const heroLoreActors = new Set([4, 7, 11, 17, 19, 22, 24, 27, 31, 34, 36, 38, 44, 46]);
const quingLocalActors = new Set([14, 16, 28, 41]);
const demonfolkActors = new Set([15, 39, 40, 41, 44]);
const demonLoreActors = new Set([5, 17, 22, 28, 33, 34, 46]);

function isQuingLocal(actorId: number) {
  return actorId <= 12 || quingLocalActors.has(actorId);
}

function baseScore(state: GameState, characterId: string, spotId: DateSpotId): number {
  const profile = characterCatalog[characterId];
  const character = state.characters[characterId];
  const speech = profile.speechProfileId;
  const preference = character.preferredProtagonistType;
  if (spotId === "date-spot-003") {
    return Number(demonfolkActors.has(profile.legacyActorId))
      + Number(demonLoreActors.has(profile.legacyActorId))
      + Number(preference === "dom" || preference === "cool")
      - Number(speech.startsWith("timid-")) - Number(preference === "gentle")
      + (profile.legacyActorId === 18 ? 2 : 0);
  }
  if (spotId === "date-spot-001") {
    return Number(profile.ageCategory === "shota" || profile.ageCategory === "young")
      + Number(speech.startsWith("stern-"))
      + Number(preference === "bright" || preference === "gentle")
      + Number(speech.startsWith("energetic-"))
      + Number(preference === "dom" || preference === "cool")
      + Number(character.kinkType === "M")
      + (profile.legacyActorId === 18 ? 2 : 0);
  }
  return Number(profile.ageCategory === "shota" || profile.ageCategory === "mature")
    + Number(speech.startsWith("cool-") || speech.startsWith("strong-"))
    + Number(preference === "cool" || preference === "gentle")
    + Number(speech.startsWith("stern-"))
    + Number(preference === "dom" || preference === "bright")
    + (isQuingLocal(profile.legacyActorId) ? 1 : -1);
}

function commonPage(lines: readonly string[], targetName: string, speaker = ""): DialoguePageContent {
  return withDeveloperTextSources({
    speaker,
    lines: lines.map((line) => [{ text: line.replaceAll("{{target}}", targetName), ...(speaker ? {} : { emphasis: "narration" as const }) }]),
  }, [commonDialogueSource(CommonConversationDialogue.developerTextOwner, CommonConversationDialogue, lines, "約會地點結果")]);
}

function reactionPage(state: GameState, characterId: string, reactionId: number): DialoguePageContent[] {
  const dialogue = getCharacterDialogue(characterId, "ConversationDialogue");
  const entry = dialogue?.initiative?.reactions[reactionId];
  if (!dialogue || !entry) throw new Error(`Missing CE127 reaction ${characterId}/${reactionId}`);
  if (!entry.lines.length) return [];
  const charmed = state.characters[characterId].relationship.charmed;
  const expression = resolveDateSpotReactionExpression(entry.expression, charmed);
  return [withDeveloperTextSources({
    lines: entry.lines.map((line) => [{ text: line.replaceAll("{{protagonist}}", state.protagonist.name) }]),
    portraitExpression: expression,
  }, [characterDialogueSource(dialogue.developerTextOwner, dialogue, entry.lines, `CE127 反応 ${reactionId}`)])];
}

function maitHeroReply(): DialoguePageContent[] {
  const dialogue = getCharacterDialogue("03", "ConversationDialogue");
  if (!dialogue?.dateSpotHeroCompliment) throw new Error("Missing Mait Map004 E13 reply");
  return dialogue.dateSpotHeroCompliment.map((entry) => withDeveloperTextSources({
    lines: entry.lines.map((text) => [{ text }]),
    portraitExpression: entry.expression,
  }, [characterDialogueSource(dialogue.developerTextOwner, dialogue, entry.lines, "Map004 E13 cmd87")]));
}

function withAxisChanges(state: GameState, choiceId: string, spotId: DateSpotId): GameState {
  const axes: Record<DateSpotId, Record<string, readonly [number, number]>> = {
    "date-spot-001": { compliment: [0, -1], neutral: [-1, 0], negative: [1, 1], silence: [-2, 1] },
    "date-spot-002": { court: [1, 0], feed: [1, 0], push: [1, 2], danger: [-1, -1], silence: [-2, 1] },
    "date-spot-003": { compare: [1, 0], neutral: [-1, 0], complaint: [1, 1], silence: [-2, 1] },
  };
  const change = axes[spotId][choiceId];
  if (!change) return state; // No CE16 call in this source branch.
  const [activity, cold] = change;
  return applyDateSpotProtagonistChoice(state, { activityDelta: activity, coldDelta: cold });
}

export function resolveDateSpotChoice(
  state: GameState,
  session: GameSession,
  spotId: DateSpotId,
  choiceId: string,
): { gameState: GameState; session: GameSession; pages: DialoguePageContent[]; turns: number } {
  if (session.mode !== "specialEvent" || !session.date || session.activeEvent.eventId !== spotId) {
    throw new Error("Date spot requires its active date event.");
  }
  const definition = DateInteractionDefinitions.find((entry) => entry.eventId === spotId && entry.locationId === state.world.locationId);
  if (!definition || definition.usedInteractionIds.some((id) => session.date!.usedDateInteractionIds.includes(id))) {
    throw new Error("Date spot is unavailable.");
  }
  const characterId = session.date.companion.primaryCharacterId;
  if (!isDateSpotChoiceAvailable(spotId, choiceId, characterId)) {
    throw new Error(`Unavailable date spot choice: ${spotId}/${choiceId}`);
  }
  const character = state.characters[characterId];
  const profile = characterCatalog[characterId];
  if (!character || !profile || !getCharacterDialogue(characterId, "ConversationDialogue")?.initiative) {
    throw new Error(`Date spot dialogue is not ready for ${characterId}.`);
  }
  const hero = CommonConversationDialogue.dateSpots.hero;
  const pond = CommonConversationDialogue.dateSpots.pond;
  const statue = CommonConversationDialogue.dateSpots.demonStatue;
  const narrator = (lines: readonly string[]) => commonPage(lines, profile.name);
  const reply = (id: number) => reactionPage(state, characterId, id);
  let score = baseScore(state, characterId, spotId);
  let heatDelta = 0;
  let pages: DialoguePageContent[] = [];
  if (spotId === "date-spot-001") {
    if (choiceId === "compliment") {
      score += heroComplimentActors.has(profile.legacyActorId) ? 2 : -2;
      heatDelta = score;
      pages = characterId === "03" ? maitHeroReply() : reply(score >= 2 ? 71 : score >= -1 ? 60 : 41);
      pages.push(narrator(score >= 2 ? hero.compliment.great
        : score >= -1 ? profile.ageCategory === "shota" || profile.ageCategory === "young"
          ? hero.compliment.moderateBoy : hero.compliment.moderateMan
          : hero.compliment.poor));
    } else if (choiceId === "lore") {
      if (heroLoreActors.has(profile.legacyActorId)) score += 2;
      score += heroComplimentActors.has(profile.legacyActorId) ? 1 : -2;
      if (character.preferredProtagonistType === "cool") score += 2;
      const tier = score >= 2 ? "great" : score >= -1 ? "moderate" : "poor";
      heatDelta = tier === "great" ? 2 : tier === "moderate" ? 1 : -2;
      pages = [...reply(tier === "great" ? 32 : tier === "moderate" ? 31 : 30), narrator(hero.lore[tier])];
    } else if (choiceId === "positive") {
      const tier = score >= 2 ? "great" : score >= -1 ? "moderate" : "poor";
      heatDelta = tier === "great" ? 2 : tier === "moderate" ? 1 : -1;
      pages = [...reply(tier === "great" ? 12 : tier === "moderate" ? 10 : 30), narrator(hero.positive[tier])];
    } else if (choiceId === "neutral") {
      const tier = score >= 2 ? "great" : score >= -1 ? "moderate" : "poor";
      heatDelta = tier === "great" || tier === "poor" ? 1 : 0;
      pages = [...reply(tier === "great" || tier === "poor" ? 11 : 30), narrator(hero.neutral[tier])];
    } else if (choiceId === "negative") {
      const tier = score >= 2 ? "great" : score >= -1 ? "moderate" : "poor";
      heatDelta = tier === "great" ? -1 : tier === "moderate" ? 0 : 3;
      pages = [...reply(tier === "great" ? 42 : tier === "moderate" ? 60 : 12), narrator(hero.negative[tier])];
    } else if (choiceId === "silence") {
      if (character.preferredProtagonistType === "cool") score += 2;
      if (character.preferredProtagonistType === "bright") score -= 2;
      const tier = score >= 2 ? "great" : score >= -1 ? "moderate" : "poor";
      heatDelta = tier === "great" ? character.parameters.affection > 59 ? 2 : 1 : tier === "poor" ? -1 : 0;
      const replyPage = commonPage(hero.silence.reply, profile.name, profile.name);
      replyPage.portraitExpression = tier === "poor" ? 2 : tier === "great" && character.parameters.affection > 59 ? 5 : 0;
      pages = [replyPage, narrator(hero.silence[tier])];
    }
  } else if (spotId === "date-spot-002") {
    if (choiceId === "court") {
      const accepted = score >= 3 && character.parameters.affection > 59
        || score >= 4 && character.parameters.affection > 39;
      heatDelta = accepted ? 2 : score < -1 ? -2 : -1;
      pages = [...reply(accepted ? 52 : score < -1 ? 40 : 63), narrator(accepted ? pond.court.great : score < -1 ? pond.court.poor : pond.court.moderate)];
    } else if (choiceId === "feed") {
      if (profile.ageCategory === "shota" || profile.ageCategory === "young") score += 1;
      const tier = score >= 2 ? "great" : score >= -1 ? "moderate" : "poor";
      heatDelta = tier === "great" ? 2 : tier === "moderate" ? 1 : -1;
      pages = [...reply(tier === "great" ? 82 : tier === "moderate" ? 80 : 83)];
      if (tier !== "poor") pages.push(narrator(pond.feed.pause));
      pages.push(narrator(tier === "poor" ? isQuingLocal(profile.legacyActorId) ? pond.feed.poorLocal : pond.feed.poorOther : pond.feed[tier]));
    } else if (choiceId === "push") {
      if (character.kinkType === "M" || character.preferredProtagonistType === "dom") score += 3;
      if (profile.speechProfileId.startsWith("stern-")) score += 3;
      if (profile.speechProfileId.startsWith("cool-") || profile.speechProfileId.startsWith("strong-")) score -= 2;
      const tier = score >= 2 ? "great" : score >= -1 ? "moderate" : "poor";
      heatDelta = tier === "great" ? 2 : tier === "moderate" ? -1 : -3;
      pages = [...reply(tier === "great" ? 53 : tier === "moderate" ? 43 : 44), narrator(pond.push[tier])];
    } else if (choiceId === "cool") {
      const tier = score >= 2 ? "great" : score >= -1 ? "moderate" : "poor";
      heatDelta = tier === "poor" ? 0 : 1;
      pages = [...reply(tier === "great" ? 11 : tier === "moderate" ? 10 : 30)];
      if (tier !== "great") pages.push(narrator(pond.cool[tier]));
    } else if (choiceId === "danger") {
      if (profile.speechProfileId.startsWith("cool-")) score += 2;
      const tier = score >= 2 ? "great" : score >= -1 ? "moderate" : "poor";
      heatDelta = tier === "great" ? 2 : tier === "moderate" ? 0 : -1;
      pages = [...reply(tier === "great" ? 12 : tier === "moderate" ? 10 : 30), narrator(pond.danger[tier])];
    } else if (choiceId === "silence") {
      if (character.preferredProtagonistType === "cool") score += 2;
      if (character.preferredProtagonistType === "bright") score -= 2;
      const tier = score >= 2 ? "great" : score >= -1 ? "moderate" : "poor";
      heatDelta = tier === "great" ? character.parameters.affection > 59 ? 2 : 1 : tier === "poor" ? -1 : 0;
      const replyPage = commonPage(pond.silence.reply, profile.name, profile.name);
      replyPage.portraitExpression = tier === "poor" ? 2 : tier === "great" && character.parameters.affection > 59 ? 5 : 0;
      pages = [replyPage, narrator(pond.silence[tier])];
    }
  }
  if (spotId === "date-spot-003") {
    if (choiceId === "compare") {
      if (character.kinkType === "M") score += 2;
      if (resolveGreetingRelationshipType(character) === "submission") score += 2;
      else if (character.kinkType === "S") score -= 4;
      else if (character.kinkType !== "M") score -= 2;
      score += character.parameters.affection > 69 ? 2 : character.parameters.affection > 39 ? 1 : 0;
      const tier = score >= 2 ? "great" : score >= -1 ? "moderate" : "poor";
      heatDelta = score;
      pages = [...reply(tier === "great" ? 13 : tier === "moderate" ? 63 : 21), narrator(statue.compare[tier])];
    } else if (choiceId === "lore") {
      if (heroLoreActors.has(profile.legacyActorId)) score += 1;
      if (profile.speechProfileId.startsWith("stern-")) score += 1;
      const tier = score >= 2 ? "great" : score >= -1 ? "moderate" : "poor";
      heatDelta = tier === "great" ? 2 : tier === "moderate" ? 1 : -1;
      pages = [...reply(tier === "great" ? 32 : tier === "moderate" ? 31 : 30), narrator(statue.lore[tier])];
    } else if (choiceId === "question") {
      if (heroLoreActors.has(profile.legacyActorId)) score += 3;
      // Source thresholds differ from lore: zero alone is neutral; both extremes agree.
      const tier = score >= 2 || score <= -2 ? "great" : score === 0 ? "neutral" : "moderate";
      heatDelta = tier === "great" ? 2 : tier === "moderate" ? 1 : 0;
      pages = [...reply(tier === "great" ? 11 : tier === "moderate" ? 10 : 30), narrator(statue.question[tier])];
    } else if (choiceId === "neutral") {
      const agrees = score >= 2 || score < -1;
      heatDelta = agrees ? 1 : 0;
      pages = [...reply(agrees ? 11 : 30), narrator(agrees ? statue.neutral.agrees : statue.neutral.other)];
    } else if (choiceId === "complaint") {
      const tier = score >= 2 ? "great" : score >= 0 ? "moderate" : "poor";
      const demonfolk = demonfolkActors.has(profile.legacyActorId);
      heatDelta = tier === "great" ? demonfolk ? -2 : -1 : tier === "poor" ? 3 : 0;
      pages = [...reply(tier === "great" ? 41 : tier === "moderate" ? 60 : 12),
        narrator(tier === "great" && demonfolk ? statue.complaint.demonfolk : statue.complaint[tier])];
    } else if (choiceId === "silence") {
      if (character.preferredProtagonistType === "cool") score += 2;
      if (character.preferredProtagonistType === "bright") score -= 2;
      const tier = score >= 2 ? "great" : score >= 0 ? "moderate" : "poor";
      heatDelta = tier === "great" ? character.parameters.affection > 59 ? 2 : 1 : tier === "poor" ? -1 : 0;
      const replyPage = commonPage(statue.silence.reply, profile.name, profile.name);
      replyPage.portraitExpression = tier === "poor" ? 2 : tier === "great" && character.parameters.affection > 59 ? 5 : 0;
      pages = [replyPage, narrator(statue.silence[tier])];
    }
  }
  if (!pages.length) throw new Error(`Unknown date spot choice: ${spotId}/${choiceId}`);
  let lastExpression = 0;
  pages = pages.map((page) => {
    lastExpression = page.portraitExpression ?? lastExpression;
    return { ...page, portraitExpression: lastExpression };
  });
  const gameState = withAxisChanges(state, choiceId, spotId);
  const date = { ...session.date,
    heat: session.date.heat + heatDelta,
    usedDateInteractionIds: [...new Set([...session.date.usedDateInteractionIds, ...definition.usedInteractionIds])],
  };
  return { gameState, session: { ...session, date }, pages, turns: 1 };
}
