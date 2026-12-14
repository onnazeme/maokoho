import { characterCatalog } from "./characterCatalog";
import { resolveDateAvailability, type DateAvailabilitySnapshot } from "./dateAvailability";
import { characterDialogueSource, withDeveloperTextSources, type DialoguePageContent } from "./dialogue";
import { withCharacterPortrait } from "./dialoguePortrait";
import { resolveLegacyMoodChange, type CharacterConversationDialogue, type InitiativeDialogueEntry } from "./conversation";
import { resolveProtagonistPersonalityType } from "./protagonistPersonality";
import { createDateSession, type GameSession } from "./runtime";
import { applyRelationshipDelta, type GameState, type PreferredProtagonistType, type RandomSource } from "./state";

export type DateInvitationDialogueKey = "refused" | "repeatedRefusal" | "accepted"
  | "tooEarly" | "tooLateHome" | "tooLateAway" | "workSoon" | "working"
  | "schoolSoon" | "atSchool" | "persuasionRefused" | "persuasionAccepted";
export type DateInvitationDialogue = Readonly<Record<DateInvitationDialogueKey, readonly InitiativeDialogueEntry[]>>;

/** Consumed only after the acceptance pages finish; it is never persisted. */
export interface DateStartRequest {
  readonly characterId: string;
  readonly deadlineTimeBand: DateAvailabilitySnapshot["deadlineTimeBand"];
  readonly entry: "player" | "persuasion" | "initiative";
}
export interface PendingDateInvitation {
  readonly characterId: string;
  readonly score: number;
  readonly availability: DateAvailabilitySnapshot;
}
export interface DateInvitationResolution {
  characterId: string;
  gameState: GameState;
  pages: DialoguePageContent[];
  /** S57 belongs to the current conversation, not the day or invitation. */
  refusedThisConversation: boolean;
  pending: PendingDateInvitation | null;
  start: DateStartRequest | null;
  /** CE2 must finish the refused command once: CE21 -> CE19 -> CE59. */
  finishRefusedCommand: boolean;
  /** Only actual relationship/persuasion failure overwrites V24=1/V22=0. */
  refusalMoodPending?: true;
  /** CE118 acknowledgement keeps the displayed refusal, without replaying it. */
  keepCurrentPage?: boolean;
}

export function dateInvitationPages(dialogue: CharacterConversationDialogue, key: DateInvitationDialogueKey): DialoguePageContent[] {
  const entries = dialogue.dateInvitation?.[key];
  if (!entries?.length) throw new Error(`Missing original date invitation dialogue: ${dialogue.developerTextOwner.characterId}/${key}`);
  return entries.map((entry) => {
    const source = characterDialogueSource(dialogue.developerTextOwner, dialogue, entry.lines, `約会の誘い：${key}`);
    return withCharacterPortrait(withDeveloperTextSources({
      lines: entry.lines.map((text) => [{ text }]),
      portraitExpression: entry.expression,
    }, [source]), source, "ConversationDialogue", "expression", entry.expression);
  });
}

function characterForInvitation(gameState: GameState, characterId: string, dialogue: CharacterConversationDialogue) {
  const character = gameState.characters[characterId];
  if (!character || character.existence === "eliminated" || character.daily.dated) throw new Error("Date invitation target is unavailable.");
  if (dialogue.developerTextOwner.characterId !== characterId || !dialogue.dateInvitation) throw new Error("Date invitation requires the target's original dialogue.");
  return character;
}

const oppositePreference: Record<PreferredProtagonistType, PreferredProtagonistType> = {
  dom: "gentle", cool: "bright", bright: "cool", gentle: "dom",
};

/** CE118 only. The caller owns CE51 pose cleanup and the CE2 command boundary. */
export function resolvePlayerDateInvitation(
  gameState: GameState,
  characterId: string,
  dialogue: CharacterConversationDialogue,
  context: {
    escorted: boolean;
    atmosphere: GameState["world"]["atmosphere"];
    atHome: boolean;
    refusedThisConversation: boolean;
    /** Explicit CE14 S19 option personality; ordinary invite leaves it absent. */
    optionPersonality?: PreferredProtagonistType;
  },
  random: RandomSource,
): DateInvitationResolution {
  if (context.escorted) throw new Error("Cannot invite another date during an escorted interaction.");
  const character = characterForInvitation(gameState, characterId, dialogue);
  const type = context.optionPersonality ?? resolveProtagonistPersonalityType(gameState);
  let score = character.parameters.affection;
  if (type === character.preferredProtagonistType) score += 15;
  else if (type === oppositePreference[character.preferredProtagonistType]) score -= 10;
  if (context.atmosphere === "happy") score += 5;
  else if (["sad", "awkward", "fear"].includes(context.atmosphere)) score -= 10;
  else if (["romantic", "desire"].includes(context.atmosphere)) score += 10;
  if (character.mood === "sad") score -= 20;
  else if (character.mood === "fear") score -= 10;
  else if (character.mood === "displeased") score -= 30;
  if (character.relationship.allegiance === "rival"
    && !characterCatalog[characterId].speechProfileId.startsWith("sensual") && character.kinkType !== "S") score -= 20;
  const assured = character.relationship.charmed || character.relationship.allegiance === "player";
  if (assured) score = 200;
  let refused = true;
  if (character.parameters.affection >= 10 || assured) {
    score += 20;
    refused = score < random.nextIntInclusive(1, 100);
  }
  // This forced refusal comes AFTER the possible random draw.
  if (gameState.world.singingVenueTurnsRemaining > 0) refused = true;
  if (refused) {
    const nextCharacter = context.refusedThisConversation ? {
      ...character, parameters: { ...character.parameters, affection: applyRelationshipDelta(character.parameters.affection, -2) },
    } : character;
    return {
      characterId,
      gameState: { ...gameState, characters: { ...gameState.characters, [characterId]: nextCharacter } },
      pages: dateInvitationPages(dialogue, context.refusedThisConversation ? "repeatedRefusal" : "refused"),
      refusedThisConversation: true, pending: null, start: null, finishRefusedCommand: true,
      refusalMoodPending: true,
    };
  }
  const availability = resolveDateAvailability(gameState, characterId);
  // Charm clears only the refusal reason; the original deadline survives.
  if (availability.reason === "available" || character.relationship.charmed) return {
    characterId, gameState, pages: dateInvitationPages(dialogue, "accepted"), refusedThisConversation: context.refusedThisConversation,
    pending: null, start: { characterId, deadlineTimeBand: availability.deadlineTimeBand, entry: "player" }, finishRefusedCommand: false,
  };
  const reason = availability.reason;
  if (reason === "trainingSoon" || reason === "training") throw new Error("Training refusal dialogue belongs to the later character migration.");
  const key = reason === "tooLate" ? context.atHome ? "tooLateHome" : "tooLateAway" : reason;
  return {
    characterId, gameState, pages: dateInvitationPages(dialogue, key), refusedThisConversation: true,
    pending: { characterId, score, availability }, start: null, finishRefusedCommand: false,
  };
}

/** CE118 cmd157-197. Reuses both score and deadline; never rerolls/rechecks time. */
export function resolveDateInvitationReply(
  gameState: GameState,
  dialogue: CharacterConversationDialogue,
  pending: PendingDateInvitation,
  choiceId: "date-invitation-persist" | "date-invitation-acknowledge",
): DateInvitationResolution {
  const character = characterForInvitation(gameState, pending.characterId, dialogue);
  if (pending.availability.characterId !== character.characterId || pending.availability.reason === "available") throw new Error("Invalid pending date invitation.");
  if (choiceId === "date-invitation-acknowledge") return {
    characterId: character.characterId, gameState, pages: [], refusedThisConversation: true, pending: null, start: null,
    finishRefusedCommand: true, keepCurrentPage: true,
  };
  if (choiceId !== "date-invitation-persist") throw new Error("Invalid date invitation reply.");
  const state = { ...gameState, protagonist: { ...gameState.protagonist,
    activityAxis: applyRelationshipDelta(gameState.protagonist.activityAxis, 1),
  } };
  const obligation = ["workSoon", "working", "schoolSoon", "atSchool", "trainingSoon", "training"].includes(pending.availability.reason);
  if (pending.score - (obligation ? 20 : 0) >= 80) return {
    characterId: character.characterId, gameState: state, pages: dateInvitationPages(dialogue, "persuasionAccepted"), refusedThisConversation: true,
    pending: null, start: { characterId: character.characterId, deadlineTimeBand: pending.availability.deadlineTimeBand, entry: "persuasion" },
    finishRefusedCommand: false,
  };
  return {
    characterId: character.characterId,
    gameState: { ...state, characters: { ...state.characters, [character.characterId]: { ...character, parameters: {
      ...character.parameters, affection: applyRelationshipDelta(character.parameters.affection, -1),
      submission: applyRelationshipDelta(character.parameters.submission, -2),
    } } } },
    pages: dateInvitationPages(dialogue, "persuasionRefused"), refusedThisConversation: true,
    pending: null, start: null, finishRefusedCommand: true,
    refusalMoodPending: true,
  };
}

/** CE118 always overwrites the refusal's CE77 mood instruction with V24=1/V22=0. */
export function finishDateInvitationRefusal(result: DateInvitationResolution, random: RandomSource): GameState {
  const gameState = result.gameState;
  if (!result.refusalMoodPending) return gameState;
  const characterId = result.characterId;
  const character = gameState.characters[characterId];
  if (!character) throw new Error("Missing refused invitation target.");
  return { ...gameState, characters: { ...gameState.characters, [characterId]: {
    ...character, mood: resolveLegacyMoodChange(character.mood, 1, 0, random),
  } } };
}

/** CE118/20 common initialization, called AFTER accepted dialogue is displayed. */
export function startAcceptedDate(gameState: GameState, session: GameSession, request: DateStartRequest): { gameState: GameState; session: GameSession } {
  if (session.mode !== "conversation" || session.interaction.primaryCharacterId !== request.characterId
    || session.date) throw new Error("Date must start from a conversation without an active date.");
  const character = gameState.characters[request.characterId];
  if (!character || character.existence === "eliminated" || character.daily.dated) throw new Error("Date start target is unavailable.");
  return {
    gameState: { ...gameState, characters: { ...gameState.characters, [request.characterId]: {
      ...character, daily: { ...character.daily, dated: true },
    } } },
    // CE118 ends the private conversation and starts the date at the current
    // map. Keep the outfit and arrival coordinates, but end the isolation.
    session: createDateSession(session.privateInteraction ? {
      ...session.interaction,
      position: session.interaction.position ? { ...session.interaction.position, isolation: undefined,
        privateSpace: false } : undefined,
    } : session.interaction, gameState.world.totalTurns, request.deadlineTimeBand),
  };
}
