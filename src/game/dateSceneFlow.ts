import { DateSceneBindings } from "../content/dateScenes/registry";
import { getCharacterDialogue } from "../content/characters/interactionRegistry";
import { characterCatalog } from "./characterCatalog";
import { characterDialogueSource, resolveCharacterDialogueVariables, resolveGreetingRelationshipType, withDeveloperTextSources } from "./dialogue";
import { applyDateSpotProtagonistChoice, evaluateDateSpotPreference, resolveDateSpotReactionExpression, DateSpotOpposingStyles, type DateSpotProtagonistStyle } from "./dateSpotCommonRules";
import { isDateSpotChoiceAvailable } from "./dateSpotChoiceAvailability";
import { advanceDateInteractionTurns } from "./dateConversationFlow";
import { resumeUnderlyingSession, type GameSession } from "./runtime";
import { getWorldClockFromState } from "./time";
import type { GameState, RandomSource } from "./state";
import type { DateSceneRuntime, DateSceneStep, DateSceneValue } from "./dateSceneContract";
import type { ActiveEventRuntime, EventPage } from "./eventEngine";
import { CharacterEventModules } from "../content/characters/characterEventManifest.generated";
import type { CharacterEventModule } from "../content/characters/eventContract";
import { beginMixedBathOutfit, restoreDateSceneOutfit } from "./dateSceneOutfit";
import { applyRelationshipDelta } from "./state";
import { WorldPresence } from "./worldPresence";
import { getWorldPresenceContext } from "./runtime";
import { refreshDateWorld, restoreDateSceneLocation } from "./dateWorldRefresh";
import { resolveAtmosphere } from "./atmosphere";

const random: RandomSource = { nextIntInclusive: (min, max) => min + Math.floor(Math.random() * (max - min + 1)) };
function chosenManner(value: unknown): DateSpotProtagonistStyle | undefined {
  return typeof value === "string" && ["neutral", "dom", "cool", "bright", "gentle"].includes(value) ? value as DateSpotProtagonistStyle : undefined;
}

export function getDateSceneBinding(id: string) {
  return DateSceneBindings.find((binding) => binding.id === id);
}

function evaluate(value: DateSceneValue, state: GameState, session: GameSession, frame: DateSceneRuntime, source: RandomSource): string | number | boolean {
  if (typeof value !== "object") return value;
  const companionId = session.date?.companion.primaryCharacterId;
  if (!companionId) throw new Error("A date scene requires its companion.");
  const companion = state.characters[companionId], profile = characterCatalog[companionId];
  const clock = getWorldClockFromState(state);
  if ("local" in value) return frame.locals[value.local] ?? 0;
  if ("random" in value) return source.nextIntInclusive(value.random[0], value.random[1]);
  if ("field" in value) {
    switch (value.field) {
      case "companionActor": return companionId;
      case "hour": return clock.hour;
      case "hotSpringTickets": return state.protagonist.hotSpringTickets;
      case "stayingAtInn": return state.world.stayingAtInn;
      case "dailyRandom": return state.world.dailyRandom;
      case "timeBand": return ["00-06", "06-09", "09-12", "12-15", "15-18", "18-21", "21-24"].indexOf(clock.timeBand);
      case "personality": return profile.speechProfileId.split("-")[0];
      case "speech": return profile.speechProfileId.split("-")[1];
      case "relationshipType": return frame.locals.relationshipType ?? resolveGreetingRelationshipType(companion);
      case "preferredManner": return companion.preferredProtagonistType;
      case "pendingMannerOpposition": {
        const manner = chosenManner(frame.locals.manner);
        return !!manner && manner !== "neutral" && DateSpotOpposingStyles[manner] === companion.preferredProtagonistType;
      }
      case "preferenceMatch": return frame.preferenceMatch;
      case "preferenceOpposition": return frame.preferenceOpposition;
      case "evening": return clock.timeBand === "15-18";
      case "night": return ["18-21", "21-24", "00-06"].includes(clock.timeBand);
      case "heat": return session.date!.heat;
      case "monday": return clock.weekdayId === "mon";
      case "tuesday": return clock.weekdayId === "tue";
      case "wednesday": return clock.weekdayId === "wed";
      case "thursday": return clock.weekdayId === "thu";
      case "friday": return clock.weekdayId === "fri";
      default: throw new Error(`Unknown date-scene fact ${value.field}`);
    }
  }
  if ("character" in value) {
    const id = value.character === "companion" ? companionId : value.character;
    const character = state.characters[id];
    if (!character) throw new Error(`Unknown date-scene character ${id}`);
    if ("stat" in value) return character.parameters[value.stat] + (value.legacyOffset ? 101 : 0);
    if (value.trait === "kinkType") return character.kinkType;
    if (value.trait === "preferredProtagonistType") return character.preferredProtagonistType;
    if (value.trait === "ageCategory") return characterCatalog[id].ageCategory;
    if (value.trait === "eliminated") return character.existence === "eliminated";
    if (value.trait === "servant") return character.relationship.allegiance === "player";
    if (value.trait === "charmed") return character.relationship.charmed;
    if (value.trait === "acquainted") return character.relationship.acquainted;
    if (value.trait === "idolDebut") return character.eventProgress.idolDebut === true;
    throw new Error(`Unknown date-scene character fact ${value.trait}`);
  }
  const left = evaluate(value.left, state, session, frame, source);
  if (value.operator === "not") return !left;
  if (value.operator === "negate") return -Number(left);
  // Short-circuiting matters for source conditions containing a random draw.
  if (value.operator === "&&" && !left) return false;
  if (value.operator === "||" && left) return true;
  if (value.right === undefined) throw new Error("Date-scene binary condition is incomplete.");
  const right = evaluate(value.right, state, session, frame, source);
  switch (value.operator) {
    case "&&": return !!right;
    case "||": return !!right;
    case "==": case "===": return left === right;
    case "!=": case "!==": return left !== right;
    case ">=": return Number(left) >= Number(right);
    case "<=": return Number(left) <= Number(right);
    case ">": return Number(left) > Number(right);
    case "<": return Number(left) < Number(right);
    case "+": return Number(left) + Number(right);
    case "-": return Number(left) - Number(right);
    case "*": return Number(left) * Number(right);
    case "/": return Number(left) / Number(right);
    case "%": return Number(left) % Number(right);
    default: throw new Error(`Unknown date-scene comparison ${value.operator}`);
  }
}

function updatePortrait(runtime: ActiveEventRuntime, expression: number): ActiveEventRuntime {
  const id = runtime.primaryCharacterId;
  if (!id) throw new Error("Date scene lost its portrait owner.");
  return { ...runtime, portrait: { kind: "characterExpression", characterId: id, expression, alt: characterCatalog[id].name } };
}

/** Every scene goes through this one resolver and the existing shared event UI. */
function run(state: GameState, session: GameSession, source: RandomSource): { gameState: GameState; session: GameSession } {
  if (session.mode !== "specialEvent" || !session.date || !session.activeEvent.dateScene) throw new Error("Date-scene context is absent.");
  const binding = getDateSceneBinding(session.activeEvent.eventId);
  if (!binding) throw new Error("Date-scene definition is absent.");
  let runtime = { ...session.activeEvent }, frame = { ...runtime.dateScene!, remaining: [...runtime.dateScene!.remaining], locals: { ...runtime.dateScene!.locals } };
  let current = state, currentSession: GameSession = session;
  frame.reactionPages = undefined;
  frame.companionSpeaker = false;
  frame.voiceCharacterId = undefined;
  frame.allowedChoiceIds = [];
  frame.choiceBranches = undefined;
  runtime.leadingPages = undefined;
  const consume = () => {
    const date = currentSession.date!;
    currentSession = { ...currentSession, date: { ...date, usedDateInteractionIds: [...new Set([...date.usedDateInteractionIds, ...binding.usedInteractionIds])] } };
  };
  const emit = (nodeId: string, pages?: EventPage[]) => {
    runtime = { ...runtime, nodeId, lineIndex: 0, dateScene: { ...frame,
      reactionPages: pages?.map((page) => ({ ...page, portrait: runtime.portrait })),
    } };
    return { gameState: current, session: { ...currentSession, mode: "specialEvent" as const, activeEvent: runtime } };
  };
  while (frame.remaining.length) {
    const step = frame.remaining.shift()!;
    const value = (expression: DateSceneValue) => evaluate(expression, current, currentSession, frame, source);
    switch (step.kind) {
      case "branch": frame.remaining.unshift(...(value(step.when) ? step.yes : step.no)); break;
      case "local": {
        const result = value(step.value);
        frame.locals[step.name] = typeof result === "number" ? Math.floor(result) : result;
        if (step.name === "sceneDetail" && typeof result === "string") frame.sceneDetail = result;
        if (step.name === "expression") runtime = updatePortrait(runtime, Number(result));
        break;
      }
      case "heat": {
        const date: NonNullable<GameSession["date"]> = currentSession.date!;
        currentSession = { ...currentSession, date: { ...date, heat: date.heat + Number(value(step.delta)) } }; break;
      }
      case "relationship": {
        const id = step.characterId === "companion" ? currentSession.date!.companion.primaryCharacterId : step.characterId;
        const character = current.characters[id];
        current = { ...current, characters: { ...current.characters, [id]: { ...character,
          parameters: { ...character.parameters, [step.stat]: applyRelationshipDelta(character.parameters[step.stat], step.delta) },
        } } }; break;
      }
      case "characterVoice": {
        const module = (CharacterEventModules as Readonly<Record<string, CharacterEventModule>>)[step.characterId];
        const pages = module?.EventDialogue?.nodes[step.nodeId]?.pages;
        if (!pages?.length) throw new Error(`Unmigrated event voice ${step.characterId}/${step.nodeId}`);
        frame.voiceCharacterId = step.characterId;
        runtime = { ...runtime, portrait: pages[0].portrait,
          secondaryPortraitVariants: { ...runtime.secondaryPortraitVariants, [step.characterId]: "0" } };
        return emit(step.nodeId);
      }
      case "consumeBathTicket": {
        if (current.protagonist.hotSpringTickets > 0) current = { ...current, protagonist: { ...current.protagonist, hotSpringTickets: current.protagonist.hotSpringTickets - 1 } };
        break;
      }
      case "beginMixedBath": {
        currentSession = beginMixedBathOutfit({ ...currentSession, mode: "specialEvent", activeEvent: runtime });
        if (currentSession.mode !== "specialEvent") throw new Error("Mixed-bath context is invalid.");
        runtime = currentSession.activeEvent;
        current = { ...current, world: { ...current.world, locationId: "snowviewOpenAirBath" } };
        frame.sceneId = "snowviewOpenAirBath"; break;
      }
      case "restoreBathOutfit": {
        currentSession = restoreDateSceneOutfit({ ...currentSession, mode: "specialEvent", activeEvent: runtime });
        if (currentSession.mode !== "specialEvent") throw new Error("Mixed-bath return context is invalid.");
        runtime = currentSession.activeEvent;
        current = { ...current, world: { ...current.world, locationId: binding.locationId } };
        frame.sceneId = undefined; break;
      }
      case "enterLiveTheater": case "returnFromLiveTheater": {
        const locationId = step.kind === "enterLiveTheater" ? "liveTheater" : binding.locationId;
        current = { ...current, world: { ...current.world, locationId, locationPrivacy: "public" } };
        frame.sceneId = locationId;
        break;
      }
      case "refreshLiveTheater": case "leaveLiveTheater": {
        const locationId = current.world.locationId;
        let presence = WorldPresence.refreshAll(current, getWorldPresenceContext(currentSession));
        if (step.kind === "leaveLiveTheater") {
          const refreshed=refreshDateWorld(current,currentSession);
          current = refreshed.gameState; currentSession=refreshed.session;
          frame.pendingMapRefresh = false;
          presence = WorldPresence.refreshAll(current, getWorldPresenceContext(currentSession));
        }
        current = { ...current, world: { ...current.world,
          atmosphere: resolveAtmosphere(current, presence, locationId, currentSession.date!.companion.primaryCharacterId, [currentSession.date!.companion.primaryCharacterId]),
        } }; break;
      }
      case "applyManner": {
        const activityDelta = Number(frame.locals.activityDelta ?? 0), coldDelta = Number(frame.locals.coldDelta ?? 0);
        current = applyDateSpotProtagonistChoice(current, { activityDelta, coldDelta,
          style: chosenManner(frame.locals.manner) });
        if (activityDelta || coldDelta) frame.locals.manner = "none";
        frame.locals.activityDelta = 0; frame.locals.coldDelta = 0; break;
      }
      case "comparePreference": {
        const preference = evaluateDateSpotPreference(current, runtime.primaryCharacterId!);
        frame.preferenceMatch = preference.matches; frame.preferenceOpposition = preference.opposes; break;
      }
      case "selectReaction": {
        const id = runtime.primaryCharacterId!, dialogue = getCharacterDialogue(id, "ConversationDialogue");
        const reactionId = Number(frame.locals.reaction ?? 0), reaction = dialogue?.initiative?.reactions[reactionId];
        if (reactionId === 0) break; // CE127 exits before changing text or expression.
        if (!dialogue || !reaction) throw new Error(`Unmigrated CE127 dialogue ${id}/${reactionId}`);
        const expression = resolveDateSpotReactionExpression(reaction.expression, current.characters[id].relationship.charmed);
        runtime = updatePortrait(runtime, expression); frame.locals.expression = expression;
        frame.selectedReaction = reaction.lines.length ? [withDeveloperTextSources({
          lines: reaction.lines.map((line) => [{ text: resolveCharacterDialogueVariables(line, current, id) }]),
          speaker: characterCatalog[id].name,
        }, [characterDialogueSource(dialogue.developerTextOwner, dialogue, reaction.lines, `CE127 ${reactionId}`)])] : [];
        frame.locals.reaction = 0; break;
      }
      case "reactionPage": {
        frame.companionSpeaker = step.companionSpeaker;
        if (step.companionSpeaker) runtime = updatePortrait(runtime, Number(frame.locals.expression ?? 0));
        if (frame.selectedReaction !== undefined) {
          if (frame.selectedReaction.length) return emit(runtime.nodeId, frame.selectedReaction);
        } else if (frame.narrationNodeId) return emit(frame.narrationNodeId);
        else throw new Error("Date-scene message has no sourced text.");
        break;
      }
      case "narration": frame.narrationNodeId = step.nodeId; frame.selectedReaction = undefined; break;
      case "page": {
        frame.companionSpeaker = step.companionSpeaker;
        if (step.companionSpeaker) runtime = updatePortrait(runtime, Number(frame.locals.expression ?? 0));
        return emit(step.nodeId);
      }
      case "choices": {
        frame.allowedChoiceIds = (binding.event.nodes[step.nodeId].choices ?? []).filter((choice) => {
          const first = step.branches[choice.id]?.[0];
          return (!first || first.kind !== "availability" || value(first.when))
            && isDateSpotChoiceAvailable(binding.id, choice.id, runtime.primaryCharacterId);
        }).map((choice) => choice.id);
        frame.choiceBranches = step.branches;
        if (!frame.allowedChoiceIds.length) throw new Error(`No available date-scene choice at ${binding.id}/${step.nodeId}`);
        return emit(step.nodeId);
      }
      case "consume": consume(); break;
      case "time": {
        const turns = Number(frame.locals.duration ?? 0) || 1;
        frame.locals.duration = 0;
        const dateSession: GameSession = { mode: "date", interaction: currentSession.date!.companion, date: currentSession.date, privateInteraction: currentSession.privateInteraction };
        const beforeBand=getWorldClockFromState(current).timeBand;
        const result = advanceDateInteractionTurns(current, dateSession, turns, source);
        if(beforeBand!==getWorldClockFromState(result.gameState).timeBand)frame.pendingMapRefresh=true;
        current = result.gameState; currentSession = result.session;
        if (result.session.mode !== "date") return { gameState: current, session: currentSession };
        break;
      }
      case "refreshCompanion": case "compareRelationship":
        frame.locals.relationshipType = resolveGreetingRelationshipType(current.characters[currentSession.date!.companion.primaryCharacterId]); break;
      case "returnToLocation": case "availability": break;
      case "deferredCharacterDialogue": throw new Error(`Character-specific scene dialogue awaits Phase 11: ${step.source}`);
      case "requestMapRefresh": frame.pendingMapRefresh=true; break;
      case "stop": {
        const restored=restoreDateSceneLocation(current,resumeUnderlyingSession(restoreDateSceneOutfit(currentSession)));
        return frame.pendingMapRefresh?refreshDateWorld(restored.gameState,restored.session):restored;
      }
    }
  }
  const restored=restoreDateSceneLocation(current,resumeUnderlyingSession(restoreDateSceneOutfit(currentSession)));
  return frame.pendingMapRefresh?refreshDateWorld(restored.gameState,restored.session):restored;
}

export function beginDateScene(state: GameState, session: GameSession, runtime: ActiveEventRuntime, source: RandomSource = random) {
  const binding = getDateSceneBinding(runtime.eventId);
  if (!binding || session.mode !== "date" || !session.date || state.world.locationId !== binding.locationId) throw new Error("Date-scene entry is unavailable.");
  if (binding.usedInteractionIds.some((id) => session.date!.usedDateInteractionIds.includes(id))) throw new Error("Date-scene entry is already consumed.");
  const scenario = binding.entranceScenarios?.[runtime.sourceObjectId ?? ""] ?? binding.scenario ?? 0;
  const frame: DateSceneRuntime = { remaining: [...binding.program.steps], locals: { scenario, expression: 0, manner: "none" }, preferenceMatch: false, preferenceOpposition: false, allowedChoiceIds: [], sceneDetail: "" };
  const captured={...session.date,sceneReturnLocation:{locationId:binding.locationId,privacy:state.world.locationPrivacy}};
  const date = binding.program.activatedByWrapper ? { ...captured, usedDateInteractionIds: [...new Set([...session.date.usedDateInteractionIds, ...binding.usedInteractionIds])] } : captured;
  return run(state, { ...session, mode: "specialEvent", date, activeEvent: updatePortrait({ ...runtime, dateScene: frame }, 0) }, source);
}

/** CE65 generic nouns are not the character's mutable protagonist address. */
export function dateSceneTextVariables(state: GameState, runtime: ActiveEventRuntime): Record<string, string> {
  if (!runtime.dateScene || !runtime.primaryCharacterId) return {};
  const profile = characterCatalog[runtime.primaryCharacterId];
  const [personality, speech] = profile.speechProfileId.split("-");
  const boy = profile.ageCategory === "shota" || profile.ageCategory === "young";
  let genderNoun = boy ? "女の人" : "女の子";
  if (!boy) {
    if (personality === "cool") genderNoun = "女性";
    if (speech === "na") genderNoun = "女";
    if (["timid", "stern"].includes(personality) || speech === "polite") genderNoun = "女性";
  }
  if (["24", "38"].includes(profile.characterId)) genderNoun = "女子";
  return {
    targetAgeNoun: boy ? "男の子" : ["ne", "polite", "ssu"].includes(speech) ? "男性" : "男",
    protagonistGenderNoun: genderNoun,
    protagonistAddress: state.characters[profile.characterId].protagonistAddress,
    sceneDetail: runtime.dateScene.sceneDetail,
    ...Object.fromEntries(Object.entries(characterCatalog).map(([id, character]) => [`characterName.${id}`, character.name])),
  };
}

export function advanceDateScene(state: GameState, session: GameSession, choiceId?: string, source: RandomSource = random) {
  if (session.mode !== "specialEvent" || !session.activeEvent.dateScene) throw new Error("No active date scene.");
  const runtime = session.activeEvent, frame = runtime.dateScene!;
  if (choiceId) {
    if (!frame.allowedChoiceIds.includes(choiceId) || !isDateSpotChoiceAvailable(runtime.eventId, choiceId, runtime.primaryCharacterId)) throw new Error("Unavailable date-scene choice.");
    const steps = frame.choiceBranches?.[choiceId]; if (!steps) throw new Error("Missing date-scene branch.");
    return run(state, { ...session, activeEvent: { ...runtime, dateScene: { ...frame, remaining: [...steps, ...frame.remaining] } } }, source);
  }
  if (frame.allowedChoiceIds.length) return { gameState: state, session };
  const binding = getDateSceneBinding(runtime.eventId)!;
  const display = getDateSceneDisplayEvent(runtime) ?? binding.event;
  const pages = frame.reactionPages ?? display.nodes[runtime.nodeId]?.pages ?? [];
  if (runtime.lineIndex < pages.length - 1) return { gameState: state, session: { ...session, activeEvent: { ...runtime, lineIndex: runtime.lineIndex + 1 } } };
  return run(state, session, source);
}

export function getDateSceneDisplayEvent(runtime: ActiveEventRuntime) {
  const id = runtime.dateScene?.voiceCharacterId;
  const event = id ? (CharacterEventModules as Readonly<Record<string, CharacterEventModule>>)[id]?.EventDialogue : undefined;
  return event ? { ...event, defaultSceneId: getDateSceneBinding(runtime.eventId)?.locationId } : null;
}

/** Return from a cancelled cross-location scene without undoing committed effects. */
export function cancelDateScene(state: GameState, session: GameSession) {
  if (session.mode !== "specialEvent" || !session.activeEvent.dateScene) return { gameState: state, session };
  const pending=session.activeEvent.dateScene.pendingMapRefresh;
  const restored=restoreDateSceneLocation(state,resumeUnderlyingSession(restoreDateSceneOutfit(session)));
  return pending?refreshDateWorld(restored.gameState,restored.session):restored;
}
