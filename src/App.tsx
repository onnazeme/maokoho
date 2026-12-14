import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import ConversationShell from "./components/ConversationShell";
import TrainingRoomShell from "./components/TrainingRoomShell";
import { beginQuickTraining, chooseTrainingSetup, nextTrainingOpeningStage, nextTrainingResultStage, normalTrainingOpeningStage, quickTrainingStage, type QuickTrainingRuntime } from "./game/quickTrainingFlow";
import { canBeginTraining, confineTrainingCharacter, refreshTrainingRoomMood, releaseTrainingRoomOccupant, trainingConfinementAvailable, trainingRoomOccupant } from "./game/quickTraining";
import { applyDateSpotProtagonistChoice } from "./game/dateSpotCommonRules";
import { characterCatalog } from "./game/characterCatalog";
import { assetUrl } from "./game/assets";
import { captureInteractionPosition, interactionLocationName, resolveInteractionScene } from "./game/interactionPositions";
import { applyWitnesses } from "./game/dateWitness";
import { beginPrivateInvitation, resolvePrivateApproach, resolvePrivateInvitationReply, type PrivateInvitationResolution } from "./game/privateInvitations";
import { startPrivateInteraction, finishPrivateInteraction } from "./game/privateInteractionFlow";
import { isCharacterOnDuty } from "./game/working";
import { advanceAfterConversationCommand } from "./game/conversation";
import FunctionalNpcDialogue from "./components/FunctionalNpcDialogue";
import EventDialogue from "./components/EventDialogue";
import ExplorationShell from "./components/ExplorationShell";
import GameHud from "./components/GameHud";
import {
  NameEntryScreen,
  PrologueChoiceScreen,
  ProtagonistSetupScreen,
} from "./components/OpeningSetup";
import SaveLoadPanel from "./components/SaveLoadPanel";
import TitleScreen from "./components/TitleScreen";
import OptionPanel from "./components/OptionPanel";
import LoadingScreen, {
  type LoadingPhase,
} from "./components/LoadingScreen";
import { useI18n, type TranslationParams } from "./i18n";
import {
  PROLOGUE_EVENT_ID,
  TOURNAMENT_INTRODUCTION_EVENT_ID,
  WORLD_INTRODUCTION_EVENT_ID,
  createPrologueEvent,
  createTournamentIntroductionEvent,
  getOpeningEventDefinition,
  worldIntroductionEvent,
} from "./content/story/opening";
import {
  getEventDefinition,
  prepareCharacterConversation,
  resolveCharacterGreeting,
  resolveCharacterEncounter,
} from "./game/encounters";
import { getCharacterDialogue } from "./content/characters/interactionRegistry";
import { getDateSpotEvent, dateSpotEventId } from "./content/dateSpotEvents";
import { dateSpotIds, resolveDateSpotChoice } from "./game/dateSpotRules";
import { beginDateScene, advanceDateScene, cancelDateScene, getDateSceneBinding, getDateSceneDisplayEvent } from "./game/dateSceneFlow";
import { isConversationCommandAvailable, resolveConversationCommand } from "./game/conversation";
import {
  beginCharacterInitiative,
  resolveCharacterInitiativeReply,
  resolveCharacterInitiativeSelection,
  applyConsumedWitnessMemory,
} from "./game/characterInitiative";
import { parentConversationLayer } from "./game/conversationMenu";
import { advanceDateAwareConversation, beginDateCompanionConversation, beginDateEnding, beginPlayerDateInvitation, canInviteDate, commitDateInvitationResult, dateCompanionPresence, dateDeadlineReached, finishDateCompanionConversation, finishDateWorldAction, queueDateStart, recordDateLocation } from "./game/dateConversationFlow";
import { beginDateSecludedTalk, dateSeclusionEntry, directDateTalkInteraction, finishDateTalkPosition, resolveDateTalkPositionChoices } from "./game/dateTalkPositions";
import { dateAdmissionEventId, dateAdmissionRequired, getDateAdmissionEvent, isDateOnlyWarehouse } from "./game/dateAdmissions";
import { resolveDateInvitationReply } from "./game/dateInvitations";
import { DATE_FLOW_IMPLEMENTATION_READY } from "./game/dateFlowGate";
import { angryDeparturePage, completeAngryDeparture } from "./game/departure";
import {
  DEPARTURE_EXTENSION_TURNS,
  canOfferDepartureChoice,
  resolveDepartureBoundary,
  resolveDepartureRetentionAttempt,
  resolveDepartureDialoguePage,
  resolveScheduleDepartureReason,
} from "./game/departure";
import {
  advanceEvent,
  cancelEvent,
  chooseEventChoice,
  getEventPages,
  getAvailableEventChoices,
  startEvent,
  type EventContext,
  type EventDefinition,
  type EventEndReason,
  type EventEngineResult,
} from "./game/eventEngine";
import { spendMagicMp, teleportToDestination, travelToLocation, waitWorldTurns } from "./game/explorationRules";
import {
  completeOpeningFlow,
  setProtagonistAppearance,
  setProtagonistName,
} from "./game/openingFlow";
import {
  locations,
  TRAINING_ROOM_LOCATION_ID,
  resolveLocationDisplayName,
  type CharacterPresence,
  type Destination,
  type FunctionalNpcPresence,
  type LocationDefinition,
  type Atmosphere,
} from "./game/locations";
import {
  createConversationSessionWithin,
  createEventSession,
  createExplorationSession,
  createTrainingRoomSession,
  createInteraction,
  getActiveEventRuntime,
  getSaveEligibilityContext,
  getRuntimeFlowContext,
  getWorldPresenceContext,
  openSaveLoadSession,
  completeCharacterInitiative,
  restartConversationSession,
  recordConversationCommand,
  conversationCommandAfterTimeBandReset,
  queueCharacterInitiative,
  setConversationCommandLayer,
  updateEventSession,
  resumeUnderlyingSession,
  type GameSession,
} from "./game/runtime";
import {
  canSave,
  type SaveEligibilityContext,
  type SaveSummary,
} from "./game/saveStore";
import {
  createInitialGameState,
  getTotalMinutes,
  applyRelationshipDelta,
  systemRandom,
  type GameState,
} from "./game/state";
import {
  recordEncounteredCharacter,
  recordSearchedCharacter,
  clearEliminatedSearchCandidates,
  SEARCH_MP_COST,
  canOpenCharacterSearch,
  resolveCharacterIdByName,
  resolveCharacterSearch,
  resolveLocationCharacters,
  resolveSearchCandidates,
} from "./game/searching";
import {
  resolveTeleportAvailability,
  resolveTeleportCategories,
  teleportDestinationDefinitions,
  type TeleportDestinationId,
} from "./game/teleportTargets";
import { getWorldClock } from "./game/time";
import { WorldPresence } from "./game/worldPresence";
import { relocateDateRuntime } from "./game/dateWorldRefresh";
import { resolveAtmosphere } from "./game/atmosphere";
import { castCharacterMagic, characterMagicUnavailableReason, magicRequestForCommand } from "./game/characterMagic";
import { characterMagicPage, charmExpiryPages } from "./game/characterMagicEvents";
import { DEFAULT_PROTAGONIST_NAME } from "./config/gameDefaults";
import { dateFlowPages, dateThirdPersonEventId, getDateThirdPersonEvent, syncDateThirdPersonResult } from "./game/dateThirdPersonFlow";
import {
  applyBystanderConversationEffects,
  applyBystanderFlowEffects,
  bystanderFlowContext,
  clearBystanderRotation,
  createBystanderRotation,
  drawBystanderConversation,
  type BystanderConversation,
} from "./game/bystanders";
import { developerTextBuildAvailable, isLocalDeveloperTextAvailable } from "./developer-text/registry";

const DeveloperTextEditor = developerTextBuildAvailable
  ? lazy(() => import("./developer-text/DeveloperTextEditor"))
  : null;

type Translate = (key: string, japanese: string, params?: TranslationParams) => string;

function endReasonMessage(reason: EventEndReason | null, t: Translate) {
  if (reason === "cancelled") return t("event.notice.cancelled", "イベントを中止しました。");
  if (reason === "ineligible") return t("event.notice.ineligible", "今はこのイベントを実行できません。");
  if (reason === "noAvailableChoice") {
    return t("event.notice.noChoice", "選べる行動がないため、イベントを終了しました。");
  }
  return "";
}

function eventForSession(
  session: GameSession,
  gameState: GameState,
  protagonistDisplayName: string,
) {
  const runtime = getActiveEventRuntime(session);
  if (runtime?.dateScene) {
    const voice = getDateSceneDisplayEvent(runtime);
    if (voice) return voice;
  }
  return runtime
    ? getOpeningEventDefinition(
        runtime.eventId,
        protagonistDisplayName,
    ) ?? getDateSpotEvent(runtime.eventId) ?? getDateThirdPersonEvent(runtime.eventId, gameState)
      ?? getDateAdmissionEvent(runtime.eventId, gameState, runtime.atmosphereOverride)
      ?? getEventDefinition(runtime.eventId, gameState, runtime.sourceLocationId)
    : null;
}

type EntryStage =
  | "title"
  | "openingEvent"
  | "appearance"
  | "name"
  | "prologueChoice"
  | "playing";

function App() {
  const { t } = useI18n();
  const [gameState, setGameState] = useState(createInitialGameState);
  const [session, setSession] = useState<GameSession>(createExplorationSession);
  const [atmosphereInputs, setAtmosphereInputs] = useState<{
    gameState: GameState;
    primaryCharacterId: string | null;
    retained: boolean;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const [searchResult, setSearchResult] = useState<ReturnType<typeof resolveCharacterSearch> | "notFound">(null);
  useEffect(() => { setSearchResult(null); }, [session.mode, gameState.world.locationId]);
  const [entryStage, setEntryStage] = useState<EntryStage>("title");
  const [titleLoadOpen, setTitleLoadOpen] = useState(false);
  const [optionOpen, setOptionOpen] = useState(false);
  const [debugAtmosphereOverride, setDebugAtmosphereOverride] = useState<{
    atmosphere: Atmosphere;
    gameState: GameState;
  } | null>(null);
  const [previousAtmosphere, setPreviousAtmosphere] = useState<Atmosphere | null>(null);
  const [atmosphereTransitioning, setAtmosphereTransitioning] = useState(false);
  const [developerTextOpen, setDeveloperTextOpen] = useState(false);
  const [developerMonitorEpoch, setDeveloperMonitorEpoch] = useState(0);
  const [loadingPhase, setLoadingPhase] = useState<LoadingPhase | null>(null);
  const loadingActionRef = useRef<(() => void) | null>(null);
  const crossfadeActiveRef = useRef(false);
  const bystanderRotationRef = useRef(createBystanderRotation());
  const developerTextAvailable = isLocalDeveloperTextAvailable();

  const runLoadingTransition = (action: () => void) => {
    if (loadingPhase || crossfadeActiveRef.current) return;
    loadingActionRef.current = action;
    setLoadingPhase("entering");
  };

  const runCrossfade = (action: () => void) => {
    if (loadingPhase || crossfadeActiveRef.current) return;
    const currentScreen = document.querySelector<HTMLElement>(".screen-content");
    const gameFrame = document.querySelector<HTMLElement>(".game-frame");
    if (!currentScreen || !gameFrame) {
      action();
      return;
    }
    crossfadeActiveRef.current = true;
    const oldScreen = currentScreen.cloneNode(true) as HTMLElement;
    oldScreen.className = "crossfade-old-layer";
    oldScreen.setAttribute("aria-hidden", "true");
    const screenRect = currentScreen.getBoundingClientRect();
    oldScreen.style.top = `${screenRect.top}px`;
    oldScreen.style.left = `${screenRect.left}px`;
    oldScreen.style.width = `${screenRect.width}px`;
    oldScreen.style.height = `${Math.max(
      screenRect.height,
      gameFrame.clientHeight,
    )}px`;
    document.body.appendChild(oldScreen);
    flushSync(action);

    const finishCrossfade = () => {
      oldScreen.remove();
      crossfadeActiveRef.current = false;
    };
    oldScreen.addEventListener("animationend", finishCrossfade, { once: true });
    requestAnimationFrame(() => {
      oldScreen.classList.add("is-fading");
    });
  };

  const handleLoadingAnimationEnd = () => {
    if (loadingPhase === "entering") {
      loadingActionRef.current?.();
      loadingActionRef.current = null;
      setLoadingPhase("holding");
      return;
    }
    if (loadingPhase === "holding") {
      setLoadingPhase("leaving");
      return;
    }
    setLoadingPhase(null);
  };


  const locationId = gameState.world.locationId;
  const location: LocationDefinition =
    locations[locationId] ?? locations.castleFront;
  const worldPresence = useMemo(
    () => WorldPresence.refreshAll(gameState, getWorldPresenceContext(session)),
    [gameState, session],
  );
  const visibleCharacters = useMemo(
    () => resolveLocationCharacters(location.id, worldPresence),
    [location.id, worldPresence],
  );
  const primaryCharacterId = "interaction" in session
    ? session.interaction.primaryCharacterId
    : session.date?.companion.primaryCharacterId ?? null;
  const atmosphereTargetId = primaryCharacterId ?? session.date?.companion.primaryCharacterId ?? null;
  const usesCompanionFallback = !("interaction" in session) || session.mode === "date";
  const atmospherePosition = "interaction" in session ? session.interaction.position : undefined;

  const resetDeveloperMonitor = () => {
    setDeveloperMonitorEpoch((current) => current + 1);
  };
  const retained = session.mode === "conversation";
  const atmosphereLocked = session.mode === "quickTraining";
  const atmosphereInputsChanged = !atmosphereLocked && (atmosphereInputs?.gameState !== gameState
    || atmosphereInputs.primaryCharacterId !== atmosphereTargetId
    || atmosphereInputs.retained !== retained);
  const resolvedAtmosphere = getActiveEventRuntime(session)?.atmosphereOverride ?? (atmosphereInputsChanged
    ? resolveAtmosphere(gameState, worldPresence, location.id, atmosphereTargetId,
      (retained || usesCompanionFallback || primaryCharacterId === null) && atmosphereTargetId ? [atmosphereTargetId] : [],
      gameState.world.atmosphere,
      atmospherePosition ? resolveInteractionScene(gameState, location.id, getWorldPresenceContext(session), atmospherePosition) : {})
    : gameState.world.atmosphere);
  if (atmosphereInputsChanged) {
    // Commit once per domain-input change, not again on animation / menu renders.
    // Store the resulting state identity so this write cannot feed back into CE22.
    const nextState = resolvedAtmosphere === gameState.world.atmosphere ? gameState
      : { ...gameState, world: { ...gameState.world, atmosphere: resolvedAtmosphere } };
    setAtmosphereInputs({ gameState: nextState, primaryCharacterId: atmosphereTargetId, retained });
    if (nextState !== gameState) setGameState(nextState);
  }
  const debugAtmosphere = debugAtmosphereOverride?.gameState === gameState
    ? debugAtmosphereOverride.atmosphere
    : null;
  const atmosphere = debugAtmosphere ?? resolvedAtmosphere;
  const atmosphereRef = useRef(atmosphere);

  useLayoutEffect(() => {
    const previous = atmosphereRef.current;
    if (previous === atmosphere) return;
    atmosphereRef.current = atmosphere;
    setPreviousAtmosphere(previous);
    setAtmosphereTransitioning(true);
    const timeout = window.setTimeout(() => {
      setPreviousAtmosphere((current) => (current === previous ? null : current));
      setAtmosphereTransitioning(false);
    }, 760);
    return () => window.clearTimeout(timeout);
  }, [atmosphere]);
  const searchCandidates = useMemo(
    () => resolveSearchCandidates(gameState),
    [gameState.world.searchCandidateCharacterIds, gameState.characters],
  );
  const teleportAvailability = useMemo(
    () => resolveTeleportAvailability(gameState, getWorldPresenceContext(session)),
    [gameState, session],
  );
  const teleportCategories = useMemo(() => resolveTeleportCategories(gameState, getWorldPresenceContext(session)), [gameState, session]);
  const activeFlowCharacterIds = [
    session.date?.companion.primaryCharacterId,
    session.privateInteraction?.interaction.primaryCharacterId,
  ].filter((characterId): characterId is string => Boolean(characterId));
  const totalMinutes = getTotalMinutes(gameState);
  const time = useMemo(() => {
    const clock = getWorldClock(gameState.world.totalTurns);
    return {
      day: clock.day,
      clock: `${clock.hour.toString().padStart(2, "0")}:${clock.minute
        .toString()
        .padStart(2, "0")}`,
    };
  }, [gameState.world.totalTurns]);
  const mp = gameState.protagonist.currentMp;
  const protagonistDisplayName =
    gameState.protagonist.name || DEFAULT_PROTAGONIST_NAME;
  const saveContext: SaveEligibilityContext = getSaveEligibilityContext(session);
  const saveEligibility = canSave(saveContext);
  const saveSummary: SaveSummary = {
    day: time.day,
    time: time.clock,
    locationId,
    locationName: t(`location.${location.id}.name`, location.name),
  };

  const completeOpening = (state: GameState, prologueViewed: boolean) => {
    const completedState = completeOpeningFlow(state, prologueViewed);
    clearBystanderRotation(bystanderRotationRef.current);
    setGameState(completedState);
    setSession(createExplorationSession());
    setEntryStage("playing");
    setNotice("");
  };

  const startOpeningEvent = (event: EventDefinition, state: GameState) => {
    const result = startEvent(event, state, {
      primaryCharacterId: null,
      secondaryCharacterIds: [],
      sourceLocationId: "opening",
    });
    setGameState(result.gameState);
    if (!result.runtime) {
      setSession(createExplorationSession());
      setEntryStage("playing");
      setNotice(
        t("opening.notice.startFailed", "オープニングを開始できませんでした。"),
      );
      return;
    }
    setNotice("");
    setEntryStage("openingEvent");
    setSession(createEventSession(result.runtime));
  };

  const finishEvent = (
    result: EventEngineResult,
    endedEventId: string | null = null,
  ) => {
    setGameState(result.gameState);
    if (result.runtime) {
      setSession((current) => {
        try {
          return recordDateLocation(updateEventSession(current, result.runtime!), result.gameState.world.locationId);
        } catch {
          return recordDateLocation(createEventSession(result.runtime!, getRuntimeFlowContext(current)), result.gameState.world.locationId);
        }
      });
      return;
    }
    const admission = endedEventId?.startsWith("date-admission:") && !result.error && result.endReason === "completed"
      ? dateSeclusionEntry(result.gameState, resumeUnderlyingSession(session)) : null;
    if (admission && endedEventId === dateAdmissionEventId(admission.admissionId, session.date!.companion.primaryCharacterId)) {
      enterDateSeclusion(result.gameState, resumeUnderlyingSession(session), admission);
      return;
    }
    if (session.privateInteraction) {
      const completed = finishPrivateInteraction(result.gameState, session);
      setGameState(completed.gameState);
      setSession(completed.session);
      setNotice(result.error ? t("event.notice.startFailed", "イベントを開始できません。") : "");
      return;
    }
    if (session.date?.talkPosition) {
      const completed = finishDateTalkPosition(result.gameState, session);
      setGameState(completed.gameState);
      setSession(resumeUnderlyingSession(completed.session));
      setNotice(result.error ? t("event.notice.startFailed", "イベントを開始できません。") : "");
      return;
    }
    if (!result.error && endedEventId === WORLD_INTRODUCTION_EVENT_ID) {
      setSession(createExplorationSession());
      setEntryStage("appearance");
      setNotice("");
      return;
    }
    if (!result.error && endedEventId === TOURNAMENT_INTRODUCTION_EVENT_ID) {
      startOpeningEvent(
        createPrologueEvent(
          result.gameState.protagonist.name ||
            DEFAULT_PROTAGONIST_NAME,
        ),
        result.gameState,
      );
      return;
    }
    if (!result.error && endedEventId === PROLOGUE_EVENT_ID) {
      completeOpening(result.gameState, true);
      return;
    }
    setSession((current) => recordDateLocation(resumeUnderlyingSession(current), result.gameState.world.locationId));
    setNotice(
      result.error
        ? t("event.notice.startFailed", "イベントを開始できません。")
        : endedEventId?.startsWith("date-third-person:") && result.endReason === "cancelled"
          ? "" : endReasonMessage(result.endReason, t),
    );
  };

  const commitDateSceneAction = (
    action: () => {gameState:GameState;session:GameSession},
    sourceState:GameState=gameState,
    sourceSession:GameSession=session,
  ) => {
    try {
      const outcome=action();
      setGameState(outcome.gameState); setSession(outcome.session); setNotice("");
    } catch {
      const restored=cancelDateScene(sourceState,sourceSession);
      setGameState(restored.gameState); setSession(restored.session);
      setNotice(t("event.notice.startFailed", "イベントを開始できません。"));
    }
  };

  const beginEvent = (
    event: EventDefinition,
    context: EventContext,
    sourceState: GameState = gameState,
    flowSession: GameSession = session,
  ) => {
    const result = startEvent(event, sourceState, context);
    if (!result.runtime) {
      if (flowSession.privateInteraction) {
        const completed = finishPrivateInteraction(result.gameState, flowSession);
        setGameState(completed.gameState);
        setSession(completed.session);
        return;
      }
      if (flowSession.date?.talkPosition) {
        const completed = finishDateTalkPosition(result.gameState, flowSession);
        setGameState(completed.gameState);
        setSession(resumeUnderlyingSession(completed.session));
        setNotice(result.error ? t("event.notice.startFailed", "イベントを開始できません。") : "");
        return;
      }
      setGameState(result.gameState);
      setSession((current) => resumeUnderlyingSession(current));
      setNotice(
        result.error
          ? t("event.notice.startFailed", "イベントを開始できません。")
          : endReasonMessage(result.endReason, t),
      );
      return;
    }
    const applyEvent = () => {
      if (getDateSceneBinding(event.id)) {
        commitDateSceneAction(()=>beginDateScene(result.gameState, flowSession, result.runtime!),result.gameState,flowSession);
        return;
      }
      setGameState(result.gameState);
      setNotice("");
      setSession(createEventSession(result.runtime!, getRuntimeFlowContext(flowSession)));
    };
    if (event.presentation === "specialEvent") runCrossfade(applyEvent);
    else applyEvent();
  };

  const selectDestination = (destination: Destination) => {
    if (destination.id === "master-bed-training") {
      const presence = dateCompanionPresence(session);
      if (location.id !== "haremMasterChamber" || session.mode !== "date" || !session.date || !presence
        || !canBeginTraining(gameState, presence.id)) return;
      const interaction = { ...session.date.companion, position: {
        id: "harem-master-bed", locationId: location.id, position: { x: 2, y: 4 },
        privateSpace: true, atHome: false, isolation: "room" as const,
      } };
      openQuickTraining(gameState, session, interaction, presence, "bed", false);
      return;
    }
    if (destination.locationId === TRAINING_ROOM_LOCATION_ID) {
      if (session.mode !== "exploration" || location.id !== "haremGreatHall") return;
      clearBystanderRotation(bystanderRotationRef.current);
      setGameState(refreshTrainingRoomMood(travelToLocation(gameState, TRAINING_ROOM_LOCATION_ID).gameState));
      setSession(createTrainingRoomSession());
      setNotice("");
      return;
    }
    if (session.mode === "date" && session.date) {
      const id = dateSpotEventId(location.id, destination.id);
      if (id && getDateSceneBinding(id)) {
        if (session.date.usedDateInteractionIds.includes(id)) return;
        const event = getDateSpotEvent(id);
        if (event) beginEvent(event, { ...session.date.companion, sourceLocationId: location.id, sourceObjectId: destination.id });
        return;
      }
    }
    if (!destination.locationId) {
      setNotice(t("exploration.notice.destinationUnavailable", "この移動先は準備中です。"));
      return;
    }
    if (isDateOnlyWarehouse(destination.locationId)) return;
    clearBystanderRotation(bystanderRotationRef.current);
    const result = travelToLocation(gameState, destination.locationId, activeFlowCharacterIds);
    const completed = finishDateWorldAction(result.gameState,session,gameState.world.locationId);
    setGameState(completed.gameState);
    setSession(completed.session);
    setNotice(
      result.messageKey
        ? t(result.messageKey, result.japaneseMessage ?? "")
        : "",
    );
  };

  const beginFunctionalNpcEvent = (npc: FunctionalNpcPresence) => {
    const event = getEventDefinition(npc.storyEventId, gameState);
    if (!event) {
      setNotice(t("exploration.notice.eventPreparing", "このイベントは準備中です。"));
      return;
    }
    beginEvent(event, {
      primaryCharacterId: null,
      secondaryCharacterIds: [],
      sourceLocationId: location.id,
    });
  };

  const beginCharacterInteraction = (
    character: CharacterPresence,
    interaction: ReturnType<typeof createInteraction>,
    sourceState: GameState,
    flowSession: GameSession = session,
  ) => {
    interaction = { ...interaction, position: interaction.position ?? captureInteractionPosition(
      sourceState, character.id, interaction.sourceLocationId, getWorldPresenceContext(flowSession),
    ) };
    const dateCompanionContact = flowSession.mode === "date"
      && flowSession.date?.companion.primaryCharacterId === character.id;
    if (flowSession.date && !dateCompanionContact && !sourceState.characters[character.id].relationship.rivalBarrier) {
      const id = dateThirdPersonEventId(sourceState, flowSession, character.id);
      if (!id) return;
      const thirdPersonEvent = getDateThirdPersonEvent(id, sourceState);
      if (thirdPersonEvent) beginEvent(thirdPersonEvent, { ...interaction,
        secondaryCharacterIds: [flowSession.date.companion.primaryCharacterId],
        secondaryPortraitVariants: { [flowSession.date.companion.primaryCharacterId]: flowSession.date.companion.portraitVariant ?? "0" },
      }, sourceState);
      return;
    }
    const presenceContext = getWorldPresenceContext(flowSession);
    const contactScene = resolveInteractionScene(sourceState, interaction.sourceLocationId, presenceContext, interaction.position);
    const contactAtmosphere = contactScene.isolated
      ? resolveAtmosphere(sourceState, WorldPresence.refreshAll(sourceState, presenceContext), interaction.sourceLocationId,
          character.id, [character.id], atmosphere, contactScene)
      : atmosphere;
    if (dateCompanionContact) presenceContext.dateConversationCharacterId = character.id;
    const event = resolveCharacterEncounter(
      character.id,
      sourceState,
      interaction.sourceLocationId,
      presenceContext,
    );
    if (event) {
      beginEvent(event, interaction, sourceState, flowSession);
      return;
    }
    const witnessedState = sourceState.characters[character.id].relationship.acquainted
      ? applyWitnesses(sourceState, "conversation", character.id, contactScene.slots, {
          ...contactScene, privateSpace: interaction.position?.privateSpace
            ?? (sourceState.world.locationPrivacy === "secluded" || locations[interaction.sourceLocationId]?.spaceType === "private"),
          privateInteraction: !!flowSession.privateInteraction,
        }) : sourceState;
    let conversationState = prepareCharacterConversation(
      witnessedState,
      character.id,
    );
    const conversationDialogue = getCharacterDialogue(character.id, "ConversationDialogue");
    const alreadyTalkedToday = sourceState.characters[character.id]?.daily.talked === true;
    const remainsAtLocation = dateCompanionContact || !!flowSession.privateInteraction || resolveLocationCharacters(
      interaction.sourceLocationId,
      WorldPresence.refreshAll(conversationState, getWorldPresenceContext(flowSession)),
    ).some((presentCharacter) => presentCharacter.id === character.id);
    const departureDialogue = getCharacterDialogue(character.id, "DepartureDialogue");
    const departureReason = resolveScheduleDepartureReason(sourceState, conversationState, character.id);
    const departureRequired = !flowSession.date && departureDialogue !== undefined
      && departureReason !== null
      && canOfferDepartureChoice(conversationState, character.id);
    const selection = conversationDialogue && !departureRequired && remainsAtLocation
      ? resolveCharacterInitiativeSelection(sourceState, character.id, { atmosphere: contactAtmosphere, used: {}, inEscortedInteraction: !!flowSession.date || !!flowSession.privateInteraction, privateSpace: interaction.position?.privateSpace })
      : null;
    const initiativeDecision = selection?.decision ?? null;
    if (selection) conversationState = applyConsumedWitnessMemory(conversationState, selection.gameState, character.id);
    const privateEntryScore = flowSession.privateInteraction?.entryScore;
    const greetingPages = departureRequired
      ? [resolveDepartureDialoguePage(
          departureDialogue,
          departureReason,
        )]
      : privateEntryScore !== undefined
      ? dateFlowPages(conversationState, character.id, privateEntryScore < 200 ? "914" : "915")
      : dateCompanionContact
      ? dateFlowPages(conversationState, character.id, flowSession.date?.talkPosition?.secluded ? "dateTalkSecluded" : "dateTalkOrdinary")
      : resolveCharacterGreeting(character.id, conversationState, !remainsAtLocation, {
          alreadyTalkedToday,
          locationId: interaction.sourceLocationId,
        });
    const baseSession = createConversationSessionWithin(
      dateCompanionContact ? beginDateCompanionConversation(conversationState, flowSession) : flowSession,
      interaction,
      greetingPages,
      character,
      departureRequired ? { departure: "offer", departureReason } : { endAfterPages: !remainsAtLocation },
    );
    const initiativeBeginning = initiativeDecision && conversationDialogue && !departureRequired && remainsAtLocation
      ? beginCharacterInitiative(
          conversationState,
          character.id,
          character.name,
          conversationDialogue,
          initiativeDecision,
          {},
          {
            locationId: interaction.sourceLocationId,
            locationName: interactionLocationName(conversationState, interaction.sourceLocationId, interaction.position),
          },
        )
      : null;
    setGameState(initiativeBeginning?.gameState ?? conversationState);
    setNotice("");
    setSession(initiativeBeginning
      ? queueCharacterInitiative(baseSession, greetingPages, initiativeBeginning)
      : baseSession);
  };

  function enterDateSeclusion(state: GameState, dateSession: GameSession, entry: NonNullable<ReturnType<typeof dateSeclusionEntry>>, forced = false) {
    if (dateSession.mode !== "date" || !dateSession.date) return;
    let current = { gameState: state, session: dateSession as GameSession };
    const returnPosition = dateSession.date.companion.position;
    let pointId = entry.pointId;
    if (entry.destinationId) {
      const moved = travelToLocation(state, entry.destinationId, dateSession.date.companion.primaryCharacterId);
      const relocated = relocateDateRuntime(moved.gameState, dateSession, state.world.locationId);
      if (dateDeadlineReached(moved.gameState, relocated)) {
        const ending = beginDateEnding({ ...moved.gameState, world: { ...moved.gameState.world, locationId: state.world.locationId, locationPrivacy: state.world.locationPrivacy } }, dateSession, false);
        setGameState(ending.gameState);
        setSession(ending.session);
        setNotice("");
        return;
      }
      current = { gameState: moved.gameState, session: relocated };
      pointId = resolveDateTalkPositionChoices(current.gameState, current.session)[0]?.id;
    }
    if (entry.destinationId && !pointId) throw new Error("Missing sourced warehouse conversation point");
    const started = beginDateSecludedTalk(current.gameState, current.session, pointId, state, returnPosition);
    const presence = dateCompanionPresence(started.session);
    if (!presence || !started.session.date) throw new Error("Date talk companion is missing");
    if (forced) {
      openQuickTraining(started.gameState, started.session, started.session.date.companion, presence, "dateAdmission", true);
      return;
    }
    beginCharacterInteraction(presence, started.session.date.companion, started.gameState, started.session);
  }

  const beginCharacterEncounter = (character: CharacterPresence) => {
    if (session.mode === "date" && session.date?.companion.primaryCharacterId === character.id) {
      const interaction = directDateTalkInteraction(gameState, session);
      if (interaction) beginCharacterInteraction(character, interaction, gameState, session);
      return;
    }
    const encounteredState = recordEncounteredCharacter(gameState, character.id);
    beginCharacterInteraction(
      character,
      createInteraction(character.id, location.id, [], character.portraitVariant),
      encounteredState,
    );
  };

  const resumeCharacterEncounter = (
    interaction: ReturnType<typeof createInteraction>,
    sourceState: GameState,
  ) => {
    const character = resolveLocationCharacters(
      interaction.sourceLocationId,
      WorldPresence.refreshAll(sourceState, getWorldPresenceContext(session)),
    ).find((presentCharacter) => presentCharacter.id === interaction.primaryCharacterId);
    if (character) beginCharacterInteraction(character, interaction, sourceState);
    else {
      setGameState(sourceState);
      setSession(createExplorationSession());
      setNotice(t("event.notice.startFailed", "イベントを開始できません。"));
    }
  };

  const openSearch = () => {
    if (!canOpenCharacterSearch(gameState.protagonist.currentMp)) return false;
    setGameState((current) => clearEliminatedSearchCandidates(current));
    setSearchResult(null);
    setNotice("");
    return true;
  };

  const performSearch = (characterId: string) => {
    const search = resolveCharacterSearch(characterId, gameState, worldPresence);
    if (!search) return;
    const result = spendMagicMp(gameState, "search", SEARCH_MP_COST);
    if (result.messageKey === "magic.error.insufficientMp") {
      setNotice(t(result.messageKey, result.japaneseMessage ?? ""));
      return;
    }
    setGameState(recordSearchedCharacter(result.gameState, characterId));
    setSearchResult(search);
    setNotice("");
  };

  const performSearchByName = (name: string) => {
    if (!canOpenCharacterSearch(gameState.protagonist.currentMp)) return;
    const characterId = resolveCharacterIdByName(name);
    if (!characterId) {
      setSearchResult("notFound");
      setNotice("");
      return;
    }
    performSearch(characterId);
  };

  const performTeleport = (targetId: TeleportDestinationId) => {
    const target = teleportDestinationDefinitions.find((entry) => entry.id === targetId);
    const currentlyVisible = teleportCategories.some((category) =>
      category.destinations.some((entry) => entry.id === targetId),
    );
    if (!target || !currentlyVisible || !teleportAvailability.allowed || gameState.protagonist.currentMp < 1) {
      setNotice(t("magic.teleport.unavailable", "今はテレポートを使えません。"));
      return;
    }
    clearBystanderRotation(bystanderRotationRef.current);
    if (targetId === "quickTraining" && session.mode !== "exploration") return;
    const result = teleportToDestination(gameState, target, activeFlowCharacterIds);
    if (targetId === "quickTraining" && result.messageKey === "magic.notice.used.teleport") {
      setGameState(refreshTrainingRoomMood(result.gameState));
      setSession(createTrainingRoomSession());
      setNotice("");
      return;
    }
    const completed = finishDateWorldAction(result.gameState,session,gameState.world.locationId);
    setGameState(completed.gameState);
    setSession(completed.session);
    setNotice(result.messageKey ? t(result.messageKey, result.japaneseMessage ?? "") : "");
  };

  const performWait = (turns: number) => {
    if (session.date) return;
    const result = waitWorldTurns(gameState, turns, activeFlowCharacterIds);
    setGameState(result.gameState);
    setNotice(result.messageKey ? t(result.messageKey, result.japaneseMessage ?? "") : "");
  };

  const commitEventResult = (
    event: EventDefinition,
    previousNodeId: string,
    result: EventEngineResult,
  ) => {
    setSession((current) => syncDateThirdPersonResult(current, event.id, previousNodeId, result));
    const expiryPages = charmExpiryPages(gameState, result.gameState,
      "interaction" in session ? session.interaction.primaryCharacterId : null);
    if (result.runtime && expiryPages.length) {
      result = { ...result, runtime: { ...result.runtime, lineIndex: 0, leadingPages: expiryPages } };
    }
    const nextNode = result.runtime
      ? event.nodes[result.runtime.nodeId]
      : null;
    if (result.runtime && nextNode?.startConversation && session.mode === "encounter") {
      // The wake cost was already paid by CE2. Retain the original presence
      // and outfit even if that cost crossed a schedule boundary.
      const character = resolveLocationCharacters(
        session.interaction.sourceLocationId,
        WorldPresence.refreshAll(gameState, getWorldPresenceContext(session)),
      ).find((entry) => entry.id === session.interaction.primaryCharacterId);
      if (character) {
        setGameState(result.gameState);
        setNotice("");
        setSession(createConversationSessionWithin(
          beginDateCompanionConversation(result.gameState, session),
          { ...session.interaction, wokenDuringContact: result.runtime.wokenDuringContact ?? false },
          getEventPages(nextNode, result.runtime), character,
        ));
        return;
      }
    }
    const entersLoadingScene =
      result.runtime !== null &&
      result.runtime.nodeId !== previousNodeId &&
      nextNode?.transitionOnEnter === "loading";
    const eventBoundaryNeedsLoading =
      result.runtime === null &&
      !result.error &&
      event.id === TOURNAMENT_INTRODUCTION_EVENT_ID;

    if (entersLoadingScene || eventBoundaryNeedsLoading) {
      runLoadingTransition(() => finishEvent(result, event.id));
      return;
    }
    if (
      !result.runtime &&
      !result.error &&
      event.resumeCharacterEncounterOnComplete === true &&
      session.mode === "encounter" &&
      result.gameState.characters[session.interaction.primaryCharacterId]?.relationship.rivalBarrier === false
    ) {
      resumeCharacterEncounter(session.interaction, result.gameState);
      return;
    }
    if (!result.runtime) {
      if (event.presentation === "specialEvent") runCrossfade(() => finishEvent(result, event.id));
      else finishEvent(result, event.id);
      return;
    }
    finishEvent(result, event.id);
  };

  const advanceActiveEvent = () => {
    if (session.mode === "specialEvent" && session.activeEvent.dateScene) {
      commitDateSceneAction(()=>advanceDateScene(gameState, session)); return;
    }
    const runtime = getActiveEventRuntime(session);
    const event = eventForSession(session, gameState, protagonistDisplayName);
    if (!runtime || !event) {
      finishEvent({
        gameState,
        runtime: null,
        endReason: "error",
        error: "イベント定義が見つかりません。",
      });
      return;
    }
    commitEventResult(
      event,
      runtime.nodeId,
      advanceEvent(event, runtime, gameState),
    );
  };

  const chooseActiveEvent = (choiceId: string) => {
    if (session.mode === "specialEvent" && session.activeEvent.dateScene) {
      commitDateSceneAction(()=>advanceDateScene(gameState, session, choiceId)); return;
    }
    const runtime = getActiveEventRuntime(session);
    const event = eventForSession(session, gameState, protagonistDisplayName);
    if (!runtime || !event) {
      finishEvent({
        gameState,
        runtime: null,
        endReason: "error",
        error: "イベント定義が見つかりません。",
      });
      return;
    }
    if (choiceId === "date-admission-force" && event.id.startsWith("date-admission:") && session.date
      && canBeginTraining(gameState, session.date.companion.primaryCharacterId)
      && event.nodes[runtime.nodeId]?.choices?.some(choice => choice.id === choiceId && !choice.disabled)) {
      const dateSession = resumeUnderlyingSession(session);
      const entry = dateSeclusionEntry(gameState, dateSession);
      if (entry) enterDateSeclusion(gameState, dateSession, entry, true);
      return;
    }
    if (session.mode === "encounter" && (getEventPages(event.nodes[runtime.nodeId], runtime).length - 1 <= runtime.lineIndex)) {
      const choice = getAvailableEventChoices(event, runtime, gameState).find(entry => entry.id === choiceId);
      if (choice?.quickTraining && !choice.disabled) {
        const interaction = session.interaction;
        const id = interaction.primaryCharacterId;
        const profile = characterCatalog[id];
        const character = gameState.characters[id];
        const variant = interaction.portraitVariant ?? character.outfitId;
        const delta = choiceId === "avoid-force" ? -5 : choiceId === "resentment-force" ? -4 : 0;
        const next = delta ? applyDateSpotProtagonistChoice({
          ...gameState, characters: { ...gameState.characters, [id]: { ...character,
            parameters: { ...character.parameters, affection: applyRelationshipDelta(character.parameters.affection, delta) },
          } },
        }, { activityDelta: 2, coldDelta: 2 }) : gameState;
        openQuickTraining(next, session, interaction, {
          id, name: profile.name, portraitLabel: profile.name.slice(0, 1), portraitVariant: variant,
          portraitImage: assetUrl(`assets/characters/${id}/portraits/${variant}/0_futuu.webp`),
        }, "contact", true);
        return;
      }
    }
    if (session.date && dateSpotIds.some((id) => id === event.id)) {
      const outcome = resolveDateSpotChoice(gameState, session, event.id as typeof dateSpotIds[number], choiceId);
      const presence = dateCompanionPresence(outcome.session);
      if (!presence || !outcome.session.date) throw new Error("Date companion portrait is missing.");
      const conversation = createConversationSessionWithin(outcome.session, outcome.session.date.companion,
        outcome.pages, presence, { endAfterPages: true });
      if (conversation.mode !== "conversation") throw new Error("Expected date spot result conversation.");
      setGameState(outcome.gameState);
      setSession({ ...conversation, conversation: { ...conversation.conversation, dateSpotTurns: outcome.turns } });
      return;
    }
    commitEventResult(
      event,
      runtime.nodeId,
      chooseEventChoice(event, runtime, gameState, choiceId),
    );
  };

  const abortActiveEvent = () => {
    if (session.mode === "specialEvent" && session.activeEvent.dateScene) {
      const result = cancelDateScene(gameState, session);
      setGameState(result.gameState);
      setSession(result.session);
      return;
    }
    const finish = () => finishEvent(cancelEvent(gameState));
    const activeEvent = getActiveEventRuntime(session);
    const event = activeEvent
      ? eventForSession(session, gameState, protagonistDisplayName)
      : null;
    if (!event || event.presentation !== "specialEvent") finish();
    else runCrossfade(finish);
  };

  const commitConversationCommandResult = (result: Omit<import("./game/conversation").ConversationResolution, "commandId" | "outcome"> & {commandId: import("./game/conversation").ConversationHistoryCommandId; outcome: string}, resolvedCommandId: string) => {
    if(session.mode !== "conversation") return;
    const dialogue = getCharacterDialogue(session.interaction.primaryCharacterId, "ConversationDialogue");
    if(!dialogue) return;
    const departureDialogue = getCharacterDialogue(session.interaction.primaryCharacterId, "DepartureDialogue");
    result.pages.push(...charmExpiryPages(gameState, result.gameState, session.interaction.primaryCharacterId, result.pages.at(-1)));
    setGameState(result.gameState);
    let resultSession = recordConversationCommand(
      restartConversationSession(session, result.pages),
      conversationCommandAfterTimeBandReset(
        gameState.world.totalTurns,
        result.gameState.world.totalTurns,
        result.commandId,
      ),
      result.excitement,
      result.usedPlaceSpecific,
      result.targetArousalDelta,
    );
    if (resultSession.mode !== "conversation") return;
    if (result.angryDeparture) {
      setSession(restartConversationSession(resultSession, [
        ...result.pages,
        angryDeparturePage(session.interaction.primaryCharacterId, result.pages.at(-1)?.portraitExpression),
      ], { departure: "angry" }));
      return;
    }
    if (session.date && dateDeadlineReached(result.gameState, session)) {
      // Present the completed leaf's result before the shared return checks
      // settle its affection delta and start CE123. No further initiative.
      setSession(restartConversationSession(resultSession, result.pages, {endAfterPages:true}));
      return;
    }
    const scheduleDepartureReason = departureDialogue
      ? resolveScheduleDepartureReason(gameState, result.gameState, session.interaction.primaryCharacterId)
      : null;
    const departureBoundary = !session.date && departureDialogue
      ? resolveDepartureBoundary(result.gameState, session.interaction.primaryCharacterId, {
          extended: session.conversation.departure === "extended",
          departureReason: session.conversation.departureReason,
          extensionEndsAtTurn: session.conversation.departureExtensionEndsAtTurn,
          scheduleReason: scheduleDepartureReason,
        })
      : null;
    if (departureDialogue && departureBoundary?.kind === "finalChoice") {
      setSession(restartConversationSession(
        resultSession,
        [...result.pages, resolveDepartureDialoguePage(departureDialogue, "extensionEnded")],
        { departure: "finalChoice", departureReason: departureBoundary.reason, departureExtensionEndsAtTurn: undefined },
      ));
      return;
    }
    if (departureDialogue && departureBoundary?.kind === "offer") {
      setSession(restartConversationSession(
        resultSession,
        [...result.pages, resolveDepartureDialoguePage(departureDialogue, departureBoundary.reason)],
        { departure: "offer", departureReason: departureBoundary.reason, departureExtensionEndsAtTurn: undefined },
      ));
      return;
    }
    if (departureBoundary?.kind === "continueExempt") {
      resultSession = restartConversationSession(resultSession, result.pages, {
        departure: "extended",
        departureReason: session.conversation.departureReason,
        departureExtensionEndsAtTurn: departureBoundary.extensionEndsAtTurn,
      });
    }
    if (resultSession.mode !== "conversation") return;
    const initiativeSnapshot = result.gameStateBeforeAdvance ?? result.gameState;
    const initiativeAtmosphere = resolveAtmosphere(
      initiativeSnapshot,
      WorldPresence.refreshAll(initiativeSnapshot, getWorldPresenceContext(session)),
      session.interaction.sourceLocationId,
      session.interaction.primaryCharacterId,
      [session.interaction.primaryCharacterId],
      atmosphere,
      resolveInteractionScene(initiativeSnapshot, session.interaction.sourceLocationId, getWorldPresenceContext(session), session.interaction.position),
    );
    const selection = resolveCharacterInitiativeSelection(
      initiativeSnapshot,
      session.interaction.primaryCharacterId,
      {
        inEscortedInteraction: !!session.date || !!session.privateInteraction,
        privateSpace: session.interaction.position?.privateSpace,
        previousCommandId: result.commandId,
        previousOutcome: result.outcome,
        atmosphere: initiativeAtmosphere,
        used: {
          ...resultSession.conversation.initiativeUsed,
          ...(result.usedPlaceSpecific ? { place: true as const } : {}),
        },
      },
    );
    const initiativeDecision = selection.decision;
    const selectedState = applyConsumedWitnessMemory(result.gameState, selection.gameState, session.interaction.primaryCharacterId);
    setGameState(selectedState);
    if (initiativeDecision) {
      const beginning = beginCharacterInitiative(
        selectedState,
        session.interaction.primaryCharacterId,
        session.character.name,
        dialogue,
        initiativeDecision,
        resultSession.conversation.initiativeUsed,
        {
          locationId: session.interaction.sourceLocationId,
          locationName: interactionLocationName(result.gameState, session.interaction.sourceLocationId, session.interaction.position),
          usedPlaceSpecific: result.usedPlaceSpecific,
        },
      );
      setGameState(beginning.gameState);
      setSession(queueCharacterInitiative(resultSession, result.pages, beginning));
      return;
    }
    // CE24 V28=112: after the third love-expression use, the child menu is
    // exhausted and the next visible choices are the parent 口説く menu.
    if (resolvedCommandId.startsWith("love:")) {
      const loveTotal = (["hint", "joking", "pressure", "straight", "passionate"] as const)
        .reduce((sum, id) => sum + (result.gameState.characters[session.interaction.primaryCharacterId].daily.commandCounts[`love:${id}`] ?? 0), 0);
      if (loveTotal >= 3) {
        setSession(setConversationCommandLayer(resultSession, "approach"));
        return;
      }
    }
    setSession(resultSession);
  };

  const enterPrivateInteraction = (sourceState: GameState, entryScore: number) => {
    if (session.mode !== "conversation") return;
    const started = startPrivateInteraction(sourceState, session, entryScore);
    if (started.session.mode !== "privateInteraction") throw new Error("Expected private interaction context.");
    const interaction = started.session.interaction;
    const context = getWorldPresenceContext(started.session);
    const nextAtmosphere = resolveAtmosphere(started.gameState, WorldPresence.refreshAll(started.gameState, context),
      interaction.sourceLocationId, interaction.primaryCharacterId, [interaction.primaryCharacterId], atmosphere,
      resolveInteractionScene(started.gameState, interaction.sourceLocationId, context, interaction.position));
    const nextState = { ...started.gameState, world: { ...started.gameState.world, atmosphere: nextAtmosphere } };
    beginCharacterInteraction(session.character, interaction, nextState, started.session);
  };

  const commitPrivateInvitationResult = (result: PrivateInvitationResolution) => {
    if (session.mode !== "conversation") return;
    if (result.accepted && result.pages.length === 0) {
      enterPrivateInteraction(result.gameState, result.score);
      return;
    }
    if (result.accepted || result.pending) {
      const next = restartConversationSession(session, result.pages, result.accepted ? { endAfterPages: true } : {});
      if (next.mode !== "conversation") throw new Error("Expected private invitation dialogue.");
      setGameState(result.gameState);
      setSession({ ...next, conversation: { ...next.conversation,
        ...(result.pending ? { pendingPrivateInvitation: result.pending } : { privateStart: result.score }),
      } });
      return;
    }
    if (result.finishCommand) {
      const id = session.interaction.primaryCharacterId;
      const before = result.gameState;
      commitConversationCommandResult({ gameState: advanceAfterConversationCommand(before, id), gameStateBeforeAdvance: before,
        pages: result.pages.length ? result.pages : [session.conversation.pages[session.conversation.pageIndex]],
        commandId: "invite:private", outcome: "refused", excitement: result.score,
        mood: before.characters[id].mood,
      }, "invite:private");
    }
  };

  function openQuickTraining(
    state: GameState, parent: GameSession, interaction: Parameters<typeof beginQuickTraining>[2],
    character: CharacterPresence, source: QuickTrainingRuntime["source"], forced: boolean,
  ) {
    const next = beginQuickTraining(state, parent, interaction, character, source, forced);
    if (!next) return;
    setGameState(state);
    setSession(next);
    setNotice("");
  }

  function returnFromTraining(state: GameState, trainingSession: Extract<GameSession, { mode: "quickTraining" }>) {
    if (trainingSession.training.source === "room") {
      setGameState(state);
      setSession(createTrainingRoomSession());
      return;
    }
    if (trainingSession.privateInteraction) {
      const completed = finishPrivateInteraction(state, trainingSession);
      setGameState(completed.gameState);
      setSession(completed.session);
      return;
    }
    if (trainingSession.date) {
      const retained = !trainingSession.training.force || trainingSession.training.force.accepted;
      const completed = finishDateTalkPosition(state, trainingSession, false);
      if (retained) {
        const resumed = finishDateWorldAction(completed.gameState, resumeUnderlyingSession(completed.session), completed.gameState.world.locationId);
        setGameState(resumed.gameState);
        setSession(resumed.session);
      } else {
        setGameState(completed.gameState);
        setSession(createExplorationSession());
      }
      return;
    }
    setGameState(state);
    setSession(createExplorationSession());
  }

  function advanceTraining() {
    if (session.mode !== "quickTraining") return;
    const { training } = session;
    if (training.stage === "opening" || training.stage === "openingFollowup") {
      setSession({ ...session, training: { ...training, stage: nextTrainingOpeningStage(session, gameState) } });
    } else if (training.stage === "result" || training.stage === "summary") {
      setSession({ ...session, training: { ...training, stage: nextTrainingResultStage(training) } });
    } else if (training.stage === "ending" && training.settlement) {
      const state = training.settlement.gameState;
      const available = training.force ? trainingConfinementAvailable(state, session.character.id, training.force.accepted, false) : null;
      if (available === null) returnFromTraining(state, session);
      else {
        setGameState(state);
        setSession({ ...session, training: { ...training, stage: "confinement", confinementAvailable: available } });
      }
    }
  }

  function chooseTraining(commandId: string) {
    if (session.mode !== "quickTraining") return;
    const { training, character, interaction } = session;
    if (training.stage === "confirmBed") {
      if (commandId === "back") returnFromTraining(gameState, session);
      if (commandId === "train") {
        const approach = resolvePrivateApproach(gameState, character.id, { atHome: false, atmosphere }, systemRandom);
        setSession({ ...session, date: session.date && (approach.accepted ? session.date : {
          ...session.date, heat: Math.max(0, session.date.heat - 1),
        }), training: { ...training, stage: approach.accepted ? normalTrainingOpeningStage(gameState) : "refusal", approachScore: approach.score } });
      }
      return;
    }
    if (training.stage === "confinement") {
      if (commandId === "decline") returnFromTraining(gameState, session);
      if (commandId === "confine" && training.confinementAvailable && gameState.protagonist.currentMp >= 2) {
        returnFromTraining(confineTrainingCharacter(gameState, character.id), session);
      }
      return;
    }
    if (training.stage === "refusal") {
      if (training.source === "bed") {
        if (commandId === "back") returnFromTraining(gameState, session);
        else if (commandId === "bedForce") {
          const next = applyDateSpotProtagonistChoice(gameState, { activityDelta: 2, coldDelta: 2 });
          openQuickTraining(next, session, interaction, character, "bed", true);
        }
        if (commandId !== "charm") return;
      }
      if (commandId === "charm") {
        const request = { magicId: "charm", characterId: character.id, charmEntry: "deferred" } as const;
        if (characterMagicUnavailableReason(gameState, request)) return;
        const next = castCharacterMagic(gameState, request);
        setGameState(next);
        setSession({ ...session, training: { ...training, stage: normalTrainingOpeningStage(next),
          charmAffectionBaseline: gameState.characters[character.id].parameters.affection } });
      } else if (commandId === "insist" && (training.approachScore ?? 0) >= 100 && !interaction.position?.atHome
        && gameState.characters[character.id].history.hasReachedPeakWithProtagonist) {
        setSession({ ...session, training: { ...training, stage: normalTrainingOpeningStage(gameState) } });
      } else if (commandId === "back" || commandId === "insist") {
        const next = advanceAfterConversationCommand(gameState, character.id);
        returnFromTraining(next, session);
      }
      return;
    }
    setSession(chooseTrainingSetup(gameState, session, commandId));
  }

  const chooseConversationCommand = (commandId: string) => {
    if (session.mode !== "conversation") return;
    if (!session.conversation.commandReady) return;
    if (session.conversation.pendingPrivateInvitation) {
      if (commandId === "private-invitation-force" && canBeginTraining(gameState, session.character.id)) {
        const next = applyDateSpotProtagonistChoice(gameState, { activityDelta: 2, coldDelta: 2 });
        const started = startPrivateInteraction(next, session, session.conversation.pendingPrivateInvitation.score);
        if (started.session.mode === "privateInteraction") {
          openQuickTraining(started.gameState, started.session, started.session.interaction, session.character, "privateTransfer", true);
        }
        return;
      }
      if (!["private-invitation-persuade", "private-invitation-cancel"].includes(commandId)) return;
      commitPrivateInvitationResult(resolvePrivateInvitationReply(gameState, session.conversation.pendingPrivateInvitation,
        commandId === "private-invitation-persuade" ? "persuade" : "cancel"));
      return;
    }
    if (session.conversation.pendingDateInvitation) {
      if (!DATE_FLOW_IMPLEMENTATION_READY || !["date-invitation-persist", "date-invitation-acknowledge"].includes(commandId)) return;
      const dialogue = getCharacterDialogue(session.interaction.primaryCharacterId, "ConversationDialogue");
      if (!dialogue) return;
      const result = commitDateInvitationResult(session, resolveDateInvitationReply(gameState, dialogue,
        session.conversation.pendingDateInvitation, commandId as "date-invitation-persist" | "date-invitation-acknowledge"));
      setGameState(result.gameState);
      setSession(result.session);
      return;
    }
    if (session.conversation.initiative) {
      if (session.conversation.initiative.actionId === 26 && commandId === "initiative-reply-0"
        && (!DATE_FLOW_IMPLEMENTATION_READY || session.date || session.privateInteraction)) return;
      const dialogue = getCharacterDialogue(session.interaction.primaryCharacterId, "ConversationDialogue");
      if (!dialogue) return;
      const reply = resolveCharacterInitiativeReply(
        gameState,
        session.interaction.primaryCharacterId,
        session.character.name,
        dialogue,
        session.conversation.initiative,
        commandId,
        atmosphere,
        session.conversation.pages[session.conversation.pageIndex],
      );
      setGameState(reply.gameState);
      setSession(reply.dateStart ? queueDateStart(session, reply.pages, reply.dateStart) : completeCharacterInitiative(session, reply.pages));
      return;
    }
    const secluded = session.interaction.position?.privateSpace ?? gameState.world.locationPrivacy === "secluded";
    if (secluded && canBeginTraining(gameState, session.character.id)) {
      if (commandId === "approach-undress-hold" && session.conversation.commandLayer === "approach"
        && (!session.conversation.departure || session.conversation.departure === "extended")) {
        openQuickTraining(gameState, session, session.interaction, session.character, "conversation", false);
        return;
      }
      if (commandId === "departure-force" && session.conversation.departure === "finalChoice"
        || commandId === "angry-departure-force" && session.conversation.departure === "angry") {
        openQuickTraining(gameState, session, session.interaction, session.character, "conversation", true);
        return;
      }
    }
    const magicRequest = magicRequestForCommand(commandId, session.interaction.primaryCharacterId);
    if (magicRequest) {
      const departure = session.conversation.departure;
      if (commandId === "departure-charm" ? departure !== "finalChoice"
        : commandId === "angry-departure-charm" ? departure !== "angry"
        : session.conversation.commandLayer !== "magic" || departure === "angry" || departure === "offer" || departure === "finalChoice") return;
      if (characterMagicUnavailableReason(gameState, magicRequest)) return;
      const departureDialogue = getCharacterDialogue(magicRequest.characterId, "DepartureDialogue");
      if (commandId === "departure-charm" && !departureDialogue) return;
      const nextState = castCharacterMagic(gameState, magicRequest);
      setGameState(nextState);
      if (magicRequest.magicId === "absorb" || magicRequest.magicId === "eraseExistence") {
        const ownsUnderlyingFlow = session.date?.companion.primaryCharacterId === magicRequest.characterId
          || session.privateInteraction?.interaction.primaryCharacterId === magicRequest.characterId;
        setSession(ownsUnderlyingFlow ? createExplorationSession() : resumeUnderlyingSession(session));
        setNotice("");
        return;
      }
      const page = commandId === "departure-charm" && departureDialogue
        ? resolveDepartureDialoguePage(departureDialogue, "retainAccepted")
        : characterMagicPage(nextState, magicRequest.characterId,
          commandId === "angry-departure-charm" ? "angryCharm" : magicRequest.magicId === "barrier" ? "barrier" : "charm",
          magicRequest.magicId === "barrier" || commandId === "angry-departure-charm" ? 0 : 5);
      // Casting does not use a conversation leaf, repeat counter or actor-initiative turn.
      const magicSession = restartConversationSession(session, [page],
        commandId === "departure-charm" || commandId === "angry-departure-charm"
          ? { departure: session.conversation.retainedOnce ? "extended" : undefined } : {});
      if (magicSession.mode === "conversation") {
        magicSession.conversation.previousCommandId = null;
        if (commandId === "angry-departure-charm") magicSession.conversation.excitement = 100;
      }
      setSession(setConversationCommandLayer(magicSession, "root"));
      return;
    }
    if (commandId === "magic" && (!session.conversation.departure || session.conversation.departure === "extended")) {
      setSession(setConversationCommandLayer(session, "magic"));
      return;
    }
    if (session.conversation.departure === "angry") {
      if (commandId === "angry-departure-leave") {
        const angryState = completeAngryDeparture(gameState, session.interaction.primaryCharacterId);
        const completed = session.privateInteraction ? finishPrivateInteraction(angryState,session)
          : finishDateTalkPosition(angryState,session,false);
        setGameState(completed.gameState);
        setSession(createExplorationSession());
      }
      return;
    }
    const departureDialogue = getCharacterDialogue(session.interaction.primaryCharacterId, "DepartureDialogue");
    if ((session.conversation.departure === "offer" || session.conversation.departure === "finalChoice") && departureDialogue) {
      if (commandId === "departure-farewell") {
        setSession(restartConversationSession(session, [resolveDepartureDialoguePage(departureDialogue, "farewell")], { endAfterPages: true }));
        return;
      }
      if (session.conversation.departure === "offer" && commandId === "departure-retain") {
        const attempt = resolveDepartureRetentionAttempt(
          gameState,
          session.interaction.primaryCharacterId,
          session.conversation.departureReason ?? "otherDestination",
          session.conversation.targetArousal,
          atmosphere,
        );
        setGameState(attempt.gameState);
        setSession(restartConversationSession(
          session,
          [resolveDepartureDialoguePage(departureDialogue, attempt.accepted ? "retainAccepted" : "retainRefused")],
          attempt.accepted
            ? {
                departure: "extended",
                departureReason: session.conversation.departureReason,
                departureExtensionEndsAtTurn: gameState.world.totalTurns + DEPARTURE_EXTENSION_TURNS,
              }
            : { departure: "finalChoice", departureReason: session.conversation.departureReason },
        ));
      }
      return;
    }
    if (commandId === "end") {
      if (session.conversation.departure === "extended" && departureDialogue) {
        setSession(restartConversationSession(
          session,
          [resolveDepartureDialoguePage(departureDialogue, "retainRefused")],
          { departure: "finalChoice", departureReason: session.conversation.departureReason },
        ));
        return;
      }
      const resumed = finishDateCompanionConversation(gameState, session);
      setGameState(resumed.gameState);
      setSession(resumed.session);
      setNotice("");
      return;
    }
    if (commandId === "invite" && (!session.date && !session.privateInteraction || canInviteDate(gameState, session))) {
      setSession(setConversationCommandLayer(session, "invite"));
      return;
    }
    if (commandId === "invite-date" && session.conversation.commandLayer === "invite" && canInviteDate(gameState, session)) {
      const result = commitDateInvitationResult(session, beginPlayerDateInvitation(gameState, session, atmosphere));
      setGameState(result.gameState);
      setSession(result.session);
      return;
    }
    // Shared P7 acceptance gate; forced training remains a separate Phase8 handoff.
    if (commandId === "invite-private" && DATE_FLOW_IMPLEMENTATION_READY && session.conversation.commandLayer === "invite"
      && !session.date && !session.privateInteraction && !(session.interaction.position?.privateSpace ?? gameState.world.locationPrivacy === "secluded")) {
      commitPrivateInvitationResult(beginPrivateInvitation(gameState, session.interaction.primaryCharacterId, {
        atmosphere, atHome: session.interaction.position?.atHome ?? false, onDuty: isCharacterOnDuty(gameState, session.interaction.primaryCharacterId),
      }, { nextIntInclusive: (min, max) => Math.floor(Math.random() * (max - min + 1)) + min }));
      return;
    }
    if (commandId === "compliment") {
      setSession(setConversationCommandLayer(session, "compliment"));
      return;
    }
    if (commandId === "talk") {
      setSession(setConversationCommandLayer(session, "talk"));
      return;
    }
    if (commandId === "approach") {
      setSession(setConversationCommandLayer(session, "approach"));
      return;
    }
    if (commandId === "love") {
      setSession(setConversationCommandLayer(session, "love"));
      return;
    }
    if (commandId === "tease") {
      setSession(setConversationCommandLayer(session, "tease"));
      return;
    }
    if (commandId === "back") {
      setSession(setConversationCommandLayer(
        session,
        parentConversationLayer(session.conversation.commandLayer),
      ));
      return;
    }
    const dialogue = getCharacterDialogue(session.interaction.primaryCharacterId, "ConversationDialogue");
    const resolvedCommandId = commandId.startsWith("compliment-")
      ? `compliment:${commandId.slice("compliment-".length)}`
      : commandId.startsWith("talk-") ? `talk:${commandId.slice("talk-".length)}`
      : commandId.startsWith("touch-") ? `touch:${commandId.slice("touch-".length)}`
      : commandId.startsWith("love-") ? `love:${commandId.slice("love-".length)}`
      : commandId.startsWith("tease-") ? `tease:${commandId.slice("tease-".length)}` : commandId;
    if (!dialogue || ![
      "talk:place", "talk:trend", "talk:hobby", "talk:love", "talk:erotic",
      "touch:subtle", "touch:gentle", "touch:hug", "touch:kiss",
      "love:hint", "love:joking", "love:pressure", "love:straight", "love:passionate",
      "tease:light", "tease:scold", "tease:hurt", "tease:eroticCommand", "tease:humiliatingCommand",
      "compliment:cute", "compliment:kind", "compliment:cool", "compliment:beautiful", "compliment:effort",
    ].includes(resolvedCommandId)) {
      return;
    }
    const selectedCharacter = gameState.characters[session.interaction.primaryCharacterId];
    if (!selectedCharacter || !isConversationCommandAvailable(selectedCharacter, resolvedCommandId as import("./game/conversation").ConversationCommandId)) return;
    const intimacyScene = resolveInteractionScene(gameState, session.interaction.sourceLocationId, getWorldPresenceContext(session), session.interaction.position);
    // CE24/35 calls CE124 before the selected action's effects, regardless of
    // acceptance. Gentle/subtle touch and other teasing do not set S78.
    const commandState = ["touch:hug", "touch:kiss", "tease:eroticCommand"].includes(resolvedCommandId)
      ? applyWitnesses(gameState, "intimacy", session.interaction.primaryCharacterId, intimacyScene.slots, {
          ...intimacyScene, privateSpace: session.interaction.position?.privateSpace ?? gameState.world.locationPrivacy === "secluded", privateInteraction: !!session.privateInteraction,
        }) : gameState;
    const result = resolveConversationCommand(
      commandState,
      session.interaction.primaryCharacterId,
      resolvedCommandId as import("./game/conversation").ConversationCommandId,
      dialogue,
      {
        previousCommandId: session.conversation.previousCommandId,
        previousPage: session.conversation.pages[session.conversation.pageIndex],
        usedPlaceSpecific: session.conversation.usedPlaceSpecific,
        excitement: session.conversation.excitement,
        atmosphere,
        locationId: session.interaction.sourceLocationId,
        locationName: interactionLocationName(gameState, session.interaction.sourceLocationId, session.interaction.position),
        locationPrivacy: session.privateInteraction || session.interaction.position?.privateSpace ? "secluded" : gameState.world.locationPrivacy,
      },
    );
    commitConversationCommandResult(result, resolvedCommandId);
  };

  const loadGame = (loadedState: GameState) => {
    runLoadingTransition(() => {
      resetDeveloperMonitor();
      clearBystanderRotation(bystanderRotationRef.current);
      const inTrainingRoom = loadedState.world.locationId === TRAINING_ROOM_LOCATION_ID;
      setGameState(inTrainingRoom ? refreshTrainingRoomMood(loadedState) : loadedState);
      setSession(inTrainingRoom ? createTrainingRoomSession() : createExplorationSession());
      setEntryStage("playing");
      setTitleLoadOpen(false);
      setNotice("");
    });
  };

  const returnToTitle = () => {
    setOptionOpen(false);
    runLoadingTransition(() => {
      resetDeveloperMonitor();
      clearBystanderRotation(bystanderRotationRef.current);
      setGameState(createInitialGameState());
      setSession(createExplorationSession());
      setEntryStage("title");
      setTitleLoadOpen(false);
      setNotice("");
    });
  };

  const renderExploration = () => (
    <ExplorationShell
      location={location}
      gameState={gameState}
      characters={dateCompanionPresence(session)
        ? [dateCompanionPresence(session)!, ...visibleCharacters.filter((character) => character.id !== session.date?.companion.primaryCharacterId)]
        : visibleCharacters}
      day={time.day}
      time={time.clock}
      mp={mp}
      notice={notice}
      saveEligibility={saveEligibility}
      onClearNotice={() => setNotice("")}
      onBystander={(): BystanderConversation | null => {
        const conversation = drawBystanderConversation(
          location,
          gameState,
          bystanderRotationRef.current,
          Math.random,
          bystanderFlowContext(gameState, session),
        );
        if (conversation) {
          setGameState((current) => applyBystanderConversationEffects(current, conversation));
          setSession((current) => applyBystanderFlowEffects(gameState, current, conversation));
        }
        return conversation;
      }}
      onDestination={selectDestination}
      disabledDestinationIds={[...(session.mode === "date" ? [...location.travelDestinations, ...location.venues]
        .filter((destination) => {
          const id = dateSpotEventId(location.id, destination.id);
          return destination.locationId === TRAINING_ROOM_LOCATION_ID || !!id && !!session.date?.usedDateInteractionIds.includes(id);
        }).map((destination) => destination.id) : []),
        ...(!session.date || !canBeginTraining(gameState, session.date.companion.primaryCharacterId) ? ["master-bed-training"] : []),
      ]}
      onFunctionalNpc={beginFunctionalNpcEvent}
      availableDateObjectIds={session.mode === "date" ? location.objects
        .filter((object) => {
          const spotId = dateSpotEventId(location.id, object.id);
          return !!spotId && !session.date?.usedDateInteractionIds.includes(spotId)
            && !!getCharacterDialogue(session.date!.companion.primaryCharacterId, "ConversationDialogue")?.initiative;
        }).map((object) => object.id) : []}
      onDateObject={(object) => {
        if (session.mode !== "date" || !session.date) return;
        const spotId = dateSpotEventId(location.id, object.id);
        const event = spotId ? getDateSpotEvent(spotId) : null;
        if (!event || session.date.usedDateInteractionIds.includes(spotId!)) return;
        beginEvent(event, {
          sourceObjectId: object.id,
          primaryCharacterId: session.date.companion.primaryCharacterId,
          secondaryCharacterIds: [],
          sourceLocationId: location.id,
          portraitVariant: session.date.companion.portraitVariant,
        });
      }}
      onCharacter={beginCharacterEncounter}
      dateCompanionId={session.mode === "date" ? session.date?.companion.primaryCharacterId : undefined}
      canEnterDateSeclusion={!!dateSeclusionEntry(gameState, session)}
      onEnterDateSeclusion={() => {
        const entry = dateSeclusionEntry(gameState, session);
        if (!entry || !session.date) return;
        const companion = session.date.companion;
        if (dateAdmissionRequired(gameState, companion.primaryCharacterId, entry.admissionId,
          { nextIntInclusive: (min, max) => Math.floor(Math.random() * (max - min + 1)) + min })) {
          const event = getDateAdmissionEvent(dateAdmissionEventId(entry.admissionId, companion.primaryCharacterId), gameState, atmosphere);
          if (event) beginEvent(event, { ...companion, sourceLocationId: location.id });
          return;
        }
        enterDateSeclusion(gameState, session, entry);
      }}
      onOpenSearch={openSearch}
      searchCandidates={searchCandidates}
      searchResult={searchResult}
      onSearchCharacter={performSearch}
      onSearchByName={performSearchByName}
      onCloseSearch={() => setSearchResult(null)}
      teleportAvailability={teleportAvailability}
      teleportCategories={teleportCategories}
      onTeleport={performTeleport}
      canWait={!session.date}
      onWait={performWait}
      canEndDate={session.mode === "date"}
      onEndDate={() => {
        if (session.mode !== "date") return;
        const ending = beginDateEnding(gameState, session, true);
        setGameState(ending.gameState);
        setSession(ending.session);
        setNotice("");
      }}
      onOpenSaveLoad={(panelMode) => {
        if (session.date) {
          setNotice("save.reason.duringDate");
          return;
        }
        try {
          setSession(openSaveLoadSession(session, panelMode));
        } catch (error) {
          setNotice(t("save.error.open", "開けませんでした。"));
        }
      }}
      onOpenOption={() => setOptionOpen(true)}
    />
  );

  const activeEvent = getActiveEventRuntime(session);
  const activeDefinition = eventForSession(
    session,
    gameState,
    protagonistDisplayName,
  );
  const conversationCharacter =
    session.mode === "conversation"
      ? session.character
      : null;
  const trainingStage = session.mode === "quickTraining" ? quickTrainingStage(session, gameState) : null;
  const roomOccupant = session.mode === "trainingRoom" ? trainingRoomOccupant(gameState) : undefined;

  let content;
  if (entryStage === "title") {
    content = (
      <TitleScreen
        onNewGame={() => {
          runLoadingTransition(() => {
            resetDeveloperMonitor();
            const newGame = createInitialGameState();
            setTitleLoadOpen(false);
            startOpeningEvent(worldIntroductionEvent, newGame);
          });
        }}
        onContinue={() => setTitleLoadOpen(true)}
        onOption={() => setOptionOpen(true)}
      />
    );
  } else if (entryStage === "appearance") {
    content = (
      <ProtagonistSetupScreen
        onConfirm={(appearance) => {
          runCrossfade(() => {
            setGameState((current) =>
              setProtagonistAppearance(current, appearance),
            );
            setEntryStage("name");
          });
        }}
      />
    );
  } else if (entryStage === "name") {
    content = (
      <NameEntryScreen
        onConfirm={(name) => {
          runCrossfade(() => {
            setGameState((current) => setProtagonistName(current, name));
            setEntryStage("prologueChoice");
          });
        }}
      />
    );
  } else if (entryStage === "prologueChoice") {
    content = (
      <PrologueChoiceScreen
        onWatch={() =>
          runLoadingTransition(() =>
            startOpeningEvent(
              createTournamentIntroductionEvent(protagonistDisplayName),
              gameState,
            ),
          )
        }
        onSkip={() =>
          runLoadingTransition(() => completeOpening(gameState, false))
        }
      />
    );
  } else if (session.mode === "exploration" || session.mode === "saveLoad" || session.mode === "date") {
    content = renderExploration();
  } else if (
    session.mode === "functionalNpc" &&
    activeEvent &&
    activeDefinition
  ) {
    content = (
      <>
        <GameHud location={location} gameState={gameState} day={time.day} time={time.clock} mp={mp} position={activeEvent.position} />
        <FunctionalNpcDialogue
          event={activeDefinition}
          runtime={activeEvent}
          gameState={gameState}
          onAdvance={advanceActiveEvent}
          onChoose={chooseActiveEvent}
        />
      </>
    );
  } else if (
    session.mode === "specialEvent" &&
    activeEvent &&
    activeDefinition
  ) {
    content = (
      <EventDialogue
        event={activeDefinition}
        runtime={activeEvent}
        gameState={gameState}
        location={location}
        specialEvent
        onAdvance={advanceActiveEvent}
        onChoose={chooseActiveEvent}
        onCancel={abortActiveEvent}
      />
    );
  } else if (
    session.mode === "encounter" &&
    activeEvent &&
    activeDefinition
  ) {
    content = (
      <>
        <GameHud location={location} gameState={gameState} day={time.day} time={time.clock} mp={mp} position={activeEvent.position} />
        <EventDialogue
        event={activeDefinition}
        runtime={activeEvent}
        gameState={gameState}
        location={location}
        specialEvent={false}
          onAdvance={advanceActiveEvent}
          onChoose={chooseActiveEvent}
          onCancel={abortActiveEvent}
        />
      </>
    );
  } else if (session.mode === "trainingRoom") {
    content = <TrainingRoomShell location={location} gameState={gameState} day={time.day} time={time.clock} mp={mp}
      occupant={roomOccupant} releasedCharacterId={session.releasedCharacterId}
      onAdvance={() => setSession(createTrainingRoomSession())}
      onChoice={(choice) => {
        if (choice === "leave") {
          setGameState(travelToLocation(gameState, "haremGreatHall").gameState);
          setSession(createExplorationSession());
        } else if (choice === "release" && roomOccupant) {
          setGameState(releaseTrainingRoomOccupant(gameState));
          setSession({ ...session, releasedCharacterId: roomOccupant.characterId });
        } else if (choice === "train" && roomOccupant) {
          const id = roomOccupant.characterId;
          const name = characterCatalog[id].name;
          const variant = roomOccupant.outfitId;
          openQuickTraining(gameState, session, createInteraction(id, location.id, [], variant),
            { id, name, portraitLabel: name.slice(0, 1), portraitVariant: variant,
              portraitImage: assetUrl(`assets/characters/${id}/portraits/${variant}/0_futuu.webp`) }, "room", true);
        }
      }} />;
  } else if (session.mode === "quickTraining" && trainingStage) {
    content = <ConversationShell location={location} position={session.interaction.position}
      gameState={gameState} day={time.day} time={time.clock} mp={mp} character={session.character}
      conversation={{
        pages: [trainingStage.page], pageIndex: 0, commandReady: trainingStage.choices.length > 0,
        targetArousal: 0, initiativeUsed: {},
      }}
      choicesOverride={trainingStage.choices} dialogueVariables={trainingStage.variables}
      onAdvance={advanceTraining} onCommand={chooseTraining} />;
  } else if (session.mode === "conversation" && conversationCharacter) {
    content = (
      <ConversationShell
        location={location}
        position={session.interaction.position}
        gameState={gameState}
        day={time.day}
        time={time.clock}
        mp={mp}
        character={conversationCharacter}
        conversation={session.conversation}
        escorted={!!session.date || !!session.privateInteraction}
        canInviteDate={canInviteDate(gameState, session)}
        onAdvance={() => {
          if (!session.conversation.commandReady && session.conversation.privateStart
            && session.conversation.pageIndex === session.conversation.pages.length - 1) {
            enterPrivateInteraction(gameState, session.conversation.privateStart);
            return;
          }
          const result = advanceDateAwareConversation(gameState, session);
          setGameState(result.gameState);
          setSession(result.session);
        }}
        onCommand={chooseConversationCommand}
      />
    );
  } else {
    content = (
      <section className="runtime-error" role="alert">
        <p>{t("event.error.safeMode", "現在のモードを安全に表示できません。")}</p>
        <button
          onClick={() => {
            setSession(createExplorationSession());
            setNotice(t("event.notice.recovered", "実行中の状態を破棄して探索へ戻りました。"));
          }}
        >
          {t("event.backToExploration", "探索へ戻る")}
        </button>
      </section>
    );
  }

  return (
    <main
      className="game-shell"
      data-atmosphere={atmosphere}
      data-atmosphere-previous={previousAtmosphere ?? "none"}
      data-atmosphere-transition={atmosphereTransitioning ? "true" : "false"}
    >
      <div className={`developer-workspace${developerTextOpen ? " is-open" : ""}`}>
      <section className="game-frame" aria-label={t("game.screen", "ゲーム画面")}>
        <div className="screen-content">
          {content}
        </div>
        {session.mode === "saveLoad" && (
          <SaveLoadPanel
            mode={session.panelMode}
            gameState={gameState}
            summary={saveSummary}
            saveContext={saveContext}
            onClose={() => setSession(createExplorationSession())}
            onLoad={loadGame}
          />
        )}
        {entryStage === "title" && titleLoadOpen && (
          <SaveLoadPanel
            mode="load"
            gameState={gameState}
            summary={saveSummary}
            saveContext={saveContext}
            onClose={() => setTitleLoadOpen(false)}
            onLoad={loadGame}
          />
        )}
        {optionOpen && (
          <OptionPanel
            onClose={() => setOptionOpen(false)}
            showReturnToTitle={entryStage === "playing"}
            onReturnToTitle={returnToTitle}
            showDeveloperTextEditor={developerTextAvailable}
            onOpenDeveloperTextEditor={() => {
              setOptionOpen(false);
              setDeveloperTextOpen(true);
            }}
            showDebugControls={developerTextAvailable && entryStage === "playing"}
            debugAtmosphere={debugAtmosphere}
            onDebugAtmosphereChange={(nextAtmosphere) =>
              setDebugAtmosphereOverride({ atmosphere: nextAtmosphere, gameState })}
          />
        )}
        {loadingPhase && (
          <LoadingScreen
            phase={loadingPhase}
            onPhaseAnimationEnd={handleLoadingAnimationEnd}
          />
        )}
      </section>
      {developerTextAvailable && DeveloperTextEditor && (
        <Suspense fallback={null}>
          <DeveloperTextEditor
            open={developerTextOpen}
            monitorEpoch={developerMonitorEpoch}
            gameState={gameState}
            session={session}
            onGameStateChange={(nextGameState) => setGameState(nextGameState)}
            onClose={() => setDeveloperTextOpen(false)}
          />
        </Suspense>
      )}
      </div>
    </main>
  );
}

export default App;
