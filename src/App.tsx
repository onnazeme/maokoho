import { lazy, Suspense, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import ConversationShell from "./components/ConversationShell";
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
  resolveCharacterEncounter,
} from "./game/encounters";
import {
  advanceEvent,
  cancelEvent,
  chooseEventChoice,
  startEvent,
  type EventContext,
  type EventDefinition,
  type EventEndReason,
  type EventEngineResult,
} from "./game/eventEngine";
import { spendMagicMp, travelToLocation } from "./game/explorationRules";
import {
  completeOpeningFlow,
  setProtagonistAppearance,
  setProtagonistName,
} from "./game/openingFlow";
import {
  locations,
  type CharacterPresence,
  type Destination,
  type FunctionalNpcPresence,
  type LocationDefinition,
  type Atmosphere,
} from "./game/locations";
import {
  createConversationSession,
  createEventSession,
  createExplorationSession,
  createInteraction,
  getActiveEventRuntime,
  getSaveEligibilityContext,
  openSaveLoadSession,
  restartConversationSession,
  advanceConversationSession,
  updateEventSession,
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
  type GameState,
} from "./game/state";
import {
  recordEncounteredCharacter,
  recordSearchedCharacter,
  resolveCharacterIdByName,
  resolveCharacterSearch,
  resolveLocationCharacters,
  resolveSearchCandidates,
} from "./game/searching";
import { getWorldClock } from "./game/time";
import { WorldPresence } from "./game/worldPresence";
import { resolveAtmosphere } from "./game/atmosphere";
import {
  clearBystanderRotation,
  createBystanderRotation,
  drawBystanderConversation,
  type BystanderConversation,
} from "./game/bystanders";
import { isLocalDeveloperTextAvailable } from "./developer-text/registry";

const DeveloperTextEditor = import.meta.env.DEV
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
  return runtime
    ? getOpeningEventDefinition(
        runtime.eventId,
        protagonistDisplayName,
      ) ?? getEventDefinition(runtime.eventId)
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
  const [notice, setNotice] = useState("");
  const [searchResult, setSearchResult] = useState<ReturnType<typeof resolveCharacterSearch>>(null);
  const [entryStage, setEntryStage] = useState<EntryStage>("title");
  const [titleLoadOpen, setTitleLoadOpen] = useState(false);
  const [optionOpen, setOptionOpen] = useState(false);
  const [debugAtmosphereOverride, setDebugAtmosphereOverride] = useState<{
    atmosphere: Atmosphere;
    gameState: GameState;
  } | null>(null);
  const [developerTextOpen, setDeveloperTextOpen] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState<LoadingPhase | null>(null);
  const loadingActionRef = useRef<(() => void) | null>(null);
  const crossfadeActiveRef = useRef(false);
  const bystanderRotationRef = useRef(createBystanderRotation());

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
    () => WorldPresence.refreshAll(gameState),
    [gameState],
  );
  const visibleCharacters = useMemo(
    () => resolveLocationCharacters(location.id, worldPresence),
    [location.id, worldPresence],
  );
  const primaryCharacterId = "interaction" in session
    ? session.interaction.primaryCharacterId
    : null;
  const resolvedAtmosphere = resolveAtmosphere(
    gameState,
    worldPresence,
    location.id,
    primaryCharacterId,
  );
  const debugAtmosphere = debugAtmosphereOverride?.gameState === gameState
    ? debugAtmosphereOverride.atmosphere
    : null;
  const atmosphere = debugAtmosphere ?? resolvedAtmosphere;
  const searchCandidates = useMemo(
    () => resolveSearchCandidates(gameState),
    [gameState.world.recentSearchedCharacterIds, gameState.world.recentEncounteredCharacterIds, gameState.characters],
  );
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
    gameState.protagonist.name || t("protagonist.defaultName", "主人公");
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
          return updateEventSession(current, result.runtime!);
        } catch {
          return createEventSession(result.runtime!);
        }
      });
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
            t("protagonist.defaultName", "主人公"),
        ),
        result.gameState,
      );
      return;
    }
    if (!result.error && endedEventId === PROLOGUE_EVENT_ID) {
      completeOpening(result.gameState, true);
      return;
    }
    setSession(createExplorationSession());
    setNotice(
      result.error
        ? t("event.notice.startFailed", "イベントを開始できません。")
        : endReasonMessage(result.endReason, t),
    );
  };

  const beginEvent = (
    event: EventDefinition,
    context: EventContext,
    sourceState: GameState = gameState,
  ) => {
    const result = startEvent(event, sourceState, context);
    if (!result.runtime) {
      setGameState(result.gameState);
      setSession(createExplorationSession());
      setNotice(
        result.error
          ? t("event.notice.startFailed", "イベントを開始できません。")
          : endReasonMessage(result.endReason, t),
      );
      return;
    }
    const applyEvent = () => {
      setGameState(result.gameState);
      setNotice("");
      setSession(createEventSession(result.runtime!));
    };
    if (event.presentation === "functionalNpc") applyEvent();
    else runCrossfade(applyEvent);
  };

  const selectDestination = (destination: Destination) => {
    if (!destination.locationId) {
      setNotice(t("exploration.notice.destinationUnavailable", "この移動先は準備中です。"));
      return;
    }
    const result = travelToLocation(gameState, destination.locationId);
    setGameState(result.gameState);
    setNotice(
      result.messageKey
        ? t(result.messageKey, result.japaneseMessage ?? "")
        : "",
    );
  };

  const beginFunctionalNpcEvent = (npc: FunctionalNpcPresence) => {
    const event = getEventDefinition(npc.storyEventId);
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

  const beginCharacterEncounter = (character: CharacterPresence) => {
    const encounteredState = recordEncounteredCharacter(gameState, character.id);
    const interaction = createInteraction(character.id, location.id);
    const event = resolveCharacterEncounter(character.id, gameState, location.id);
    if (event) {
      beginEvent(event, {
        primaryCharacterId: character.id,
        secondaryCharacterIds: interaction.secondaryCharacterIds,
        sourceLocationId: interaction.sourceLocationId,
      }, encounteredState);
      return;
    }
    setGameState(encounteredState);
    setNotice("");
    setSession(createConversationSession(interaction, ["……", "…………"]));
  };

  const openSearch = () => {
    setSearchResult(null);
    setNotice("");
  };

  const performSearch = (characterId: string) => {
    const result = spendMagicMp(gameState, "search", 5);
    if (result.messageKey === "magic.error.insufficientMp") {
      setNotice(t(result.messageKey, result.japaneseMessage ?? ""));
      return;
    }
    const search = resolveCharacterSearch(characterId, gameState, worldPresence);
    if (!search) {
      setNotice(t("magic.search.unavailable", "その人物の現在地は検索できないようだ。"));
      return;
    }
    setGameState(recordSearchedCharacter(result.gameState, characterId));
    setSearchResult(search);
    setNotice("");
  };

  const performSearchByName = (name: string) => {
    const characterId = resolveCharacterIdByName(name);
    if (!characterId) {
      setNotice(t("magic.search.notFound", "その名前の人物は見つからないようだ。"));
      return;
    }
    performSearch(characterId);
  };

  const commitEventResult = (
    event: EventDefinition,
    previousNodeId: string,
    result: EventEngineResult,
  ) => {
    const nextNode = result.runtime
      ? event.nodes[result.runtime.nodeId]
      : null;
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
    if (!result.runtime) {
      if (event.presentation === "functionalNpc") finishEvent(result, event.id);
      else runCrossfade(() => finishEvent(result, event.id));
      return;
    }
    finishEvent(result, event.id);
  };

  const advanceActiveEvent = () => {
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
      chooseEventChoice(event, runtime, gameState, choiceId),
    );
  };

  const abortActiveEvent = () => {
    const finish = () => finishEvent(cancelEvent(gameState));
    if (session.mode === "functionalNpc") finish();
    else runCrossfade(finish);
  };

  const useMagic = (magicId: string, cost: number) => {
    const result = spendMagicMp(gameState, magicId, cost);
    setGameState(result.gameState);
    setNotice(
      result.messageKey
        ? t(result.messageKey, result.japaneseMessage ?? "")
        : "",
    );
  };

  const chooseConversationCommand = (commandId: string) => {
    if (session.mode !== "conversation") return;
    if (commandId === "end") {
      const returnWithoutTransition =
        session.interaction.primaryCharacterId === "03";
      if (returnWithoutTransition) {
        setSession(createExplorationSession());
        setNotice("");
        return;
      }
      runCrossfade(() => {
        setSession(createExplorationSession());
        setNotice("");
      });
      return;
    }
    setSession(restartConversationSession(session, ["……"]));
  };

  const loadGame = (loadedState: GameState) => {
    runLoadingTransition(() => {
      clearBystanderRotation(bystanderRotationRef.current);
      setGameState(loadedState);
      setSession(createExplorationSession());
      setEntryStage("playing");
      setTitleLoadOpen(false);
      setNotice("");
    });
  };

  const returnToTitle = () => {
    setOptionOpen(false);
    runLoadingTransition(() => {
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
      characters={visibleCharacters}
      day={time.day}
      time={time.clock}
      mp={mp}
      notice={notice}
      saveEligibility={saveEligibility}
      onClearNotice={() => setNotice("")}
      onBystander={(): BystanderConversation | null =>
        drawBystanderConversation(
          location,
          gameState,
          bystanderRotationRef.current,
        )}
      onDestination={selectDestination}
      onFunctionalNpc={beginFunctionalNpcEvent}
      onCharacter={beginCharacterEncounter}
      onMagic={useMagic}
      onOpenSearch={openSearch}
      searchCandidates={searchCandidates}
      searchResult={searchResult}
      onSearchCharacter={performSearch}
      onSearchByName={performSearchByName}
      onCloseSearch={() => setSearchResult(null)}
      onOpenSaveLoad={(panelMode) => {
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
      ? visibleCharacters.find(
          (character) =>
            character.id === session.interaction.primaryCharacterId,
        ) ?? null
      : null;

  let content;
  if (entryStage === "title") {
    content = (
      <TitleScreen
        onNewGame={() => {
          runLoadingTransition(() => {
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
  } else if (session.mode === "exploration" || session.mode === "saveLoad") {
    content = renderExploration();
  } else if (
    session.mode === "functionalNpc" &&
    activeEvent &&
    activeDefinition
  ) {
    content = (
      <>
        <GameHud location={location} gameState={gameState} day={time.day} time={time.clock} mp={mp} />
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
        <GameHud location={location} gameState={gameState} day={time.day} time={time.clock} mp={mp} />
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
  } else if (session.mode === "conversation" && conversationCharacter) {
    content = (
      <ConversationShell
        location={location}
        gameState={gameState}
        day={time.day}
        time={time.clock}
        mp={mp}
        character={conversationCharacter}
        conversation={session.conversation}
        onAdvance={() => setSession(advanceConversationSession(session))}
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

  const developerTextAvailable = isLocalDeveloperTextAvailable();

  return (
    <main className="game-shell" data-atmosphere={atmosphere}>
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
      {developerTextOpen && developerTextAvailable && DeveloperTextEditor && (
        <Suspense fallback={null}>
          <DeveloperTextEditor onClose={() => setDeveloperTextOpen(false)} />
        </Suspense>
      )}
      </div>
    </main>
  );
}

export default App;
