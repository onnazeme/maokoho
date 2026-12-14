import { getCharacterDialogue } from "../content/characters/interactionRegistry";
import { characterScheduleDefinitions } from "../content/characters/scheduleRegistry";
import { characterCatalog, resolveCharacterFirstPerson } from "./characterCatalog";
import { assetUrl } from "./assets";
import { isScheduleHomeLocation } from "./schedule";
import { DATE_FLOW_IMPLEMENTATION_READY } from "./dateFlowGate";
import { finishDateInvitationRefusal, resolvePlayerDateInvitation, startAcceptedDate, type DateInvitationResolution, type DateStartRequest } from "./dateInvitations";
import { advanceConversationSession, createConversationSessionWithin, endDateSession, restartConversationSession, resumeUnderlyingSession, type GameSession } from "./runtime";
import { advanceWorldTurns, applyRelationshipDelta, type GameState, type RandomSource } from "./state";
import { getWorldClockFromState } from "./time";
import { resolveDepartureBoundary, resolveDepartureDialoguePage, resolveScheduleDepartureReason } from "./departure";
import { charmExpiryPages } from "./characterMagicEvents";
import { characterDialogueSource, resolveCharacterDialogueVariables, withDeveloperTextSources, type DialoguePageContent } from "./dialogue";
import { withCharacterPortrait } from "./dialoguePortrait";
import { locations, type CharacterPresence, type Atmosphere } from "./locations";
import type { DateEndingDialogueKey } from "./conversation";
import { dateScenePortraitVariant, restoreDateSceneOutfit } from "./dateSceneOutfit";
import { finishPrivateInteraction } from "./privateInteractionFlow";
import { finishDateTalkPosition } from "./dateTalkPositions";
import { refreshDateWorld, relocateDateRuntime, dateWorldRefreshDue, restoreDateSceneLocation } from "./dateWorldRefresh";
import { residenceDoorArrival, residenceHomeId } from "./residenceRooms";

const random: RandomSource = { nextIntInclusive: (min, max) => Math.floor(Math.random() * (max - min + 1)) + min };

export function canInviteDate(state: GameState, session: GameSession): boolean {
  if (!DATE_FLOW_IMPLEMENTATION_READY || session.mode !== "conversation" || session.date) return false;
  const character = state.characters[session.interaction.primaryCharacterId];
  return !!character && character.existence !== "eliminated" && !character.daily.dated
    && !!getCharacterDialogue(character.characterId, "ConversationDialogue")?.dateInvitation
    && !session.conversation.initiative && !session.conversation.pendingDateInvitation && !session.conversation.dateStart
    && (!session.conversation.departure || session.conversation.departure === "extended");
}

export function beginPlayerDateInvitation(state: GameState, session: GameSession, atmosphere: Atmosphere) {
  if (!canInviteDate(state, session) || session.mode !== "conversation") throw new Error("Date invitation is not available.");
  const id = session.interaction.primaryCharacterId;
  return resolvePlayerDateInvitation(state, id, getCharacterDialogue(id, "ConversationDialogue")!, {
    escorted: !!session.date,
    atmosphere,
    // Source checked for the current 03/04 slice: Map102 E3-5 / Map105 E2-4.
    atHome: session.interaction.position?.atHome || isScheduleHomeLocation(characterScheduleDefinitions[id], session.interaction.sourceLocationId),
    refusedThisConversation: session.conversation.dateInvitationRefused === true,
  }, random);
}

export function queueDateStart(session: GameSession, pages: DialoguePageContent[], request: DateStartRequest): GameSession {
  if (session.mode !== "conversation" || session.interaction.primaryCharacterId !== request.characterId || session.date) throw new Error("Invalid accepted-date conversation.");
  const next = restartConversationSession(session, pages, { endAfterPages: true });
  if (next.mode !== "conversation") throw new Error("Expected acceptance conversation.");
  return { ...next, conversation: { ...next.conversation, dateStart: request } };
}

/** CE2 S107/V97: snapshot affection when the actual date companion enters common dialogue. */
export function beginDateCompanionConversation(state: GameState, session: GameSession): GameSession {
  if (session.mode !== "date" || !session.date) return session;
  const characterId = session.date.companion.primaryCharacterId;
  const character = state.characters[characterId];
  if (!character) throw new Error(`Unknown date companion ${characterId}`);
  return { ...session, date: { ...session.date, conversationAffectionBaseline: character.parameters.affection } };
}

/** The home building and the location whose venue enters it form the companion's home vicinity. */
export function isDateCompanionHomeVicinity(characterId: string, locationId: string): boolean {
  const schedule = characterScheduleDefinitions[characterId];
  if (!schedule) return false;
  const homeLocationIds = new Set([
    ...Object.values(schedule.base),
    ...(schedule.overrides ?? []).flatMap((override) => Object.values(override.slots)),
  ].flatMap((slot) => slot?.isHome ? [residenceHomeId(slot.locationId)] : []));
  locationId = residenceHomeId(locationId);
  if (homeLocationIds.has(locationId)) return true;
  return Object.values(locations).some((location) =>
    location.venues.some((venue) => venue.locationId && homeLocationIds.has(venue.locationId))
      && location.id === locationId);
}

/** S60 intent: remember whether this date has spent any time outside the home vicinity. */
export function recordDateLocation(session: GameSession, locationId: string): GameSession {
  if (!session.date || isDateCompanionHomeVicinity(session.date.companion.primaryCharacterId, locationId)
    || session.date.leftHomeArea) return session;
  return { ...session, date: { ...session.date, leftHomeArea: true } };
}

function dateEndingPages(state: GameState, characterId: string, key: DateEndingDialogueKey): DialoguePageContent[] {
  const dialogue = getCharacterDialogue(characterId, "ConversationDialogue");
  const entries = dialogue?.dateEnding?.[key];
  if (!dialogue || !entries?.length) throw new Error(`Missing original date ending dialogue: ${characterId}/${key}`);
  return entries.map((entry) => {
    const lines = entry.lines.map((line) => resolveCharacterDialogueVariables(line, state, characterId)
      .replaceAll("{{firstPerson}}", resolveCharacterFirstPerson(characterId)));
    const source = characterDialogueSource(dialogue.developerTextOwner, dialogue, entry.lines, `約會結束：${key}`);
    return withCharacterPortrait(withDeveloperTextSources({
      lines: lines.map((text) => [{ text }]),
      portraitExpression: entry.expression,
    }, [source]), source, "ConversationDialogue", "expression", entry.expression);
  });
}

function distributeDateHeat(state: GameState, session: GameSession): GameState {
  const date = session.date;
  const characterId = date?.companion.primaryCharacterId;
  const character = characterId ? state.characters[characterId] : undefined;
  if (!date || !characterId || !character || date.heat < 1) return state;
  let parameters = character.parameters;
  for (let point = 0; point < date.heat; point += 1) {
    const stat = point % 3;
    if (stat === 0) {
      if (!character.relationship.charmed) parameters = { ...parameters, affection: applyRelationshipDelta(parameters.affection, 1) };
    } else if (stat === 1) {
      parameters = { ...parameters, desire: applyRelationshipDelta(parameters.desire, 1) };
    } else {
      parameters = { ...parameters, submission: applyRelationshipDelta(parameters.submission, 1) };
    }
  }
  return { ...state, characters: { ...state.characters, [characterId]: { ...character, parameters } } };
}

function dateEndingKeys(state: GameState, session: GameSession, manual: boolean): DateEndingDialogueKey[] {
  const date = session.date;
  if (!date) return [];
  const characterId = date.companion.primaryCharacterId;
  const atHome = date.talkPosition?.atHome === true || isDateCompanionHomeVicinity(characterId, state.world.locationId);
  // CE123 cmd28 tests S69 only. The approved S59 vicinity mapping is for
  // the later escort branch and must not select the short home-conversation end.
  if (date.talkPosition?.atHome === true && date.heat < 5) return ["homeLowHeat"];
  const keys: DateEndingDialogueKey[] = [];
  if (!manual) keys.push("timeUp");
  if (date.heat < 5) {
    keys.push("lowHeat");
    return keys;
  }
  if (state.characters[characterId]?.relationship.allegiance !== "player" && date.leftHomeArea && atHome) {
    keys.push("homeEscort");
  }
  keys.push(date.heat < 10 ? "heat5To9" : date.heat < 15 ? "heat10To14" : "heat15Plus");
  return keys;
}

export function beginDateEnding(state: GameState, session: GameSession, manual: boolean): { gameState: GameState; session: GameSession } {
  if (session.mode !== "date" || !session.date) throw new Error("Date ending requires an active date.");
  session = restoreDateSceneOutfit(session);
  if (!session.date) throw new Error("Date ending lost its companion.");
  const characterId = session.date.companion.primaryCharacterId;
  const pages = dateEndingKeys(state, session, manual).flatMap((key) => dateEndingPages(state, characterId, key));
  const presence = dateCompanionPresence(session);
  if (!presence) throw new Error("Date ending requires its companion portrait.");
  const conversation = createConversationSessionWithin(session, session.date.companion, pages, presence, { endAfterPages: true });
  if (conversation.mode !== "conversation") throw new Error("Expected date ending conversation.");
  return { gameState: state, session: { ...conversation, conversation: { ...conversation.conversation, dateEnding: true } } };
}

export function dateDeadlineReached(state: GameState, session: GameSession): boolean {
  return !!session.date?.deadlineTimeBand && getWorldClockFromState(state).timeBand === session.date.deadlineTimeBand;
}

/** Shared normal arrival/teleport return, after the owning movement's cost. */
export function finishDateWorldAction(state:GameState,session:GameSession,originLocationId:string) {
  if(!session.date)return {gameState:state,session};
  const relocated=recordDateLocation(relocateDateRuntime(state,session,originLocationId),state.world.locationId);
  if(relocated.mode==="date"&&dateDeadlineReached(state,relocated))return beginDateEnding(state,relocated,false);
  if(residenceDoorArrival(originLocationId,state.world.locationId))return {gameState:state,session:relocated};
  return refreshDateWorld(state,relocated);
}

/** CE59 checks the captured deadline after every 15-minute step, not only after a multi-turn action. */
export function advanceDateInteractionTurns(
  state: GameState,
  session: GameSession,
  turns: number,
  randomSource: RandomSource = random,
): { gameState: GameState; session: GameSession; elapsedTurns: number } {
  if (session.mode !== "date" || !session.date) throw new Error("Date interaction requires an active date.");
  if (!Number.isInteger(turns) || turns < 0) throw new Error("Date interaction turns must be a non-negative integer.");
  let current = state;
  const companionId = session.date.companion.primaryCharacterId;
  for (let elapsedTurns = 1; elapsedTurns <= turns; elapsedTurns += 1) {
    current = advanceWorldTurns(current, 1, randomSource, companionId);
    if (dateDeadlineReached(current, session)) {
      return { ...beginDateEnding(current, session, false), elapsedTurns };
    }
  }
  return { gameState: current, session, elapsedTurns: turns };
}

function completeDateEnding(state: GameState, session: GameSession): { gameState: GameState; session: GameSession } {
  // CE123 has cleared S10 before the wrapper's post-CE57 map refresh.
  const completed = finishDateTalkPosition(state, session, false);
  const restored=restoreDateSceneLocation(completed.gameState,completed.session);
  const gameState = distributeDateHeat(restored.gameState, restored.session);
  return { gameState, session: endDateSession(restored.session) };
}

/** CE2 cmd304–312 / CE123 S107: settle one conversation's affection delta exactly once. */
export function finishDateCompanionConversation(state: GameState, session: GameSession): { gameState: GameState; session: GameSession } {
  if (session.privateInteraction) return finishPrivateInteraction(state, session);

  let date = session.date;
  const characterId = date?.companion.primaryCharacterId;
  const hasMatchingSnapshot = session.mode === "conversation" && date && characterId
    && session.interaction.primaryCharacterId === characterId
    && date.conversationAffectionBaseline != null;
  if (hasMatchingSnapshot && date && characterId) {
    const character = state.characters[characterId];
    if (!character) throw new Error(`Unknown date companion ${characterId}`);
    const heatDelta = Math.floor((character.parameters.affection - date.conversationAffectionBaseline!) / 3);
    date = { ...date, heat: date.heat + heatDelta, conversationAffectionBaseline: null };
  }
  const settled = session.date && date ? { ...session, date } : session;
  const underlying = resumeUnderlyingSession(settled);
  // CE123 runs inside CE57 while the selected wrapper's S69 is still ON;
  // run the wrapper cleanup after its ending pages, not before choosing them.
  if (underlying.mode === "date" && dateDeadlineReached(state, underlying)) {
    return beginDateEnding(state, underlying, false);
  }
  const completed = finishDateTalkPosition(state, settled);
  const resumed = resumeUnderlyingSession(completed.session);
  return dateWorldRefreshDue(completed.gameState,resumed)?refreshDateWorld(completed.gameState,resumed):{ gameState: completed.gameState, session: resumed };
}

/** Bridge common dialogue/choices to CE118. No bespoke dialogue renderer. */
export function commitDateInvitationResult(session: GameSession, result: DateInvitationResolution): { gameState: GameState; session: GameSession } {
  if (session.mode !== "conversation" || session.interaction.primaryCharacterId !== result.characterId) throw new Error("Date invitation target mismatch.");
  const pages = result.keepCurrentPage ? [session.conversation.pages[session.conversation.pageIndex]] : result.pages;
  let next = restartConversationSession(session, pages);
  if (next.mode !== "conversation") throw new Error("Expected invitation conversation.");
  next = { ...next, conversation: { ...next.conversation,
    dateInvitationRefused: result.refusedThisConversation,
    commandLayer: "invite", pendingDateInvitation: result.pending ?? undefined,
  } };
  if (result.start) return { gameState: result.gameState, session: queueDateStart(next, pages, result.start) };
  if (!result.finishRefusedCommand) return { gameState: result.gameState, session: next };

  const before = finishDateInvitationRefusal(result, random);
  // CE19 cmd163 excludes previous instruction 26. Do not draw another initiative.
  const after = advanceWorldTurns(before, 1, random, result.characterId);
  const finalPages = [...pages, ...charmExpiryPages(before, after, result.characterId, pages.at(-1))];
  next = restartConversationSession(next, finalPages);
  if (next.mode !== "conversation") throw new Error("Expected refused invitation conversation.");
  next = { ...next, conversation: { ...next.conversation,
    previousCommandId: getWorldClockFromState(before).timeBand === getWorldClockFromState(after).timeBand ? "invite:date" : null,
    ...(result.refusalMoodPending ? { excitement: 0 } : {}),
  } };
  const dialogue = getCharacterDialogue(result.characterId, "DepartureDialogue");
  if (dialogue && !session.privateInteraction) {
    const boundary = resolveDepartureBoundary(after, result.characterId, {
      extended: session.conversation.departure === "extended",
      departureReason: session.conversation.departureReason,
      extensionEndsAtTurn: session.conversation.departureExtensionEndsAtTurn,
      scheduleReason: resolveScheduleDepartureReason(before, after, result.characterId),
    });
    if (boundary?.kind === "offer" || boundary?.kind === "finalChoice") next = restartConversationSession(next,
      [...finalPages, resolveDepartureDialoguePage(dialogue, boundary.kind === "offer" ? boundary.reason : "extensionEnded")], {
        departure: boundary.kind, departureReason: boundary.reason, departureExtensionEndsAtTurn: undefined,
      });
    else if (boundary?.kind === "continueExempt") next = restartConversationSession(next, finalPages, {
      departure: "extended", departureExtensionEndsAtTurn: boundary.extensionEndsAtTurn,
    });
  }
  return { gameState: after, session: next };
}

/** The final acceptance page must be explicitly advanced before CE118/20 starts the date. */
export function advanceDateAwareConversation(state: GameState, session: GameSession): { gameState: GameState; session: GameSession } {
  if (session.mode === "conversation" && !session.conversation.commandReady
    && session.conversation.dateStart && session.conversation.pageIndex === session.conversation.pages.length - 1) {
    if (!DATE_FLOW_IMPLEMENTATION_READY) throw new Error("Date flow is not yet released.");
    const started = startAcceptedDate(state, session, session.conversation.dateStart);
    return refreshDateWorld(started.gameState,recordDateLocation(started.session,started.gameState.world.locationId));
  }
  const advanced = advanceConversationSession(session);
  if (session.mode === "conversation" && advanced.mode === "privateInteraction") {
    return finishPrivateInteraction(state, advanced);
  }
  if (session.mode === "conversation" && advanced.mode === "date") {
    if (session.conversation.dateEnding) return completeDateEnding(state, advanced);
    if (session.conversation.dateSpotTurns !== undefined) {
      return advanceDateInteractionTurns(state, advanced, session.conversation.dateSpotTurns);
    }
    return finishDateCompanionConversation(state, session);
  }
  return { gameState: state, session: advanced };
}

/** Presentation overlays the companion; normal WorldPresence still excludes them. */
export function dateCompanionPresence(session: GameSession): CharacterPresence | null {
  const companion = session.date?.companion;
  if (!companion) return null;
  const id = companion.primaryCharacterId;
  const profile = characterCatalog[id];
  if (!profile) throw new Error(`Unknown date companion ${id}`);
  const variant = dateScenePortraitVariant(session) ?? "0";
  return { id, name: profile.name, portraitLabel: profile.name.slice(0, 1), portraitVariant: variant,
    portraitImage: assetUrl(`assets/characters/${id}/portraits/${variant}/0_futuu.webp`),
  };
}
