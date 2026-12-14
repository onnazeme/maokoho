import type { ActiveEventRuntime } from "./eventEngine";
import { restoreDateSceneOutfit } from "./dateSceneOutfit";
import { pageFromPlainText, type DialoguePageContent } from "./dialogue";
import type { CharacterPresence } from "./locations";
import type { DepartureReason } from "./departure";
import type { ConversationCommandLayer } from "./conversationMenu";
import { getWorldClock } from "./time";
import type { TimeBandId } from "./time";
import type { CharacterPresenceContext } from "./schedule";
import type { InteractionPosition } from "./interactionPositions";
import type { GameState } from "./state";
import {
  type CharacterInitiativeChoice,
  type CharacterInitiativeRuntime,
  type CharacterInitiativeUsed,
} from "./characterInitiative";

export type AppMode =
  | "exploration"
  | "functionalNpc"
  | "specialEvent"
  | "encounter"
  | "conversation"
  | "date"
  | "privateInteraction"
  | "quickTraining"
  | "trainingRoom"
  | "saveLoad";

export interface RuntimeInteractionState {
  primaryCharacterId: string;
  secondaryCharacterIds: string[];
  sourceLocationId: string;
  /** Captured once at contact; independent of later schedule/outfit changes. */
  position?: InteractionPosition;
  /** Outfit fixed when the character was selected from the exploration presence. */
  portraitVariant?: string;
  /** CE2 S74; discarded when this interaction ends. */
  wokenDuringContact?: boolean;
}

/** Transient CE118/123 context. It is intentionally absent from GameState saves. */
export interface DateRuntimeState {
  companion: RuntimeInteractionState;
  /** Map068/061 exception only; the captured companion outfit stays unchanged. */
  temporarySceneOutfit?: {
    sceneId: "mixedBath";
    portraitVariant: "1";
  };
  startedAtTurn: number;
  deadlineTimeBand: TimeBandId | null;
  heat: number;
  /** CE2 S107/V97 snapshot for the current companion conversation only. */
  conversationAffectionBaseline?: number | null;
  usedDateInteractionIds: string[];
  usedDateTalkLocationIds: string[];
  /** Ephemeral CE26/map setup freshness; never serialized into GameState. */
  lastWorldRefreshTurn?: number;
  sceneReturnLocation?: {locationId:string;privacy:GameState["world"]["locationPrivacy"]};
  /** Source S68/S75/S113, valid only while the selected location conversation runs. */
  talkPosition?: {
    pointId?: string;
    privateSpace: boolean;
    atHome: boolean;
    secluded: boolean;
    stayHere: boolean;
    sceneOverlayIds: string[];
    returnPrivacy: GameState["world"]["locationPrivacy"];
    returnLocationId?: string;
    returnPosition?: import("./interactionPositions").InteractionPosition;
  };
  /** CE59 S60: once true it remains true until this date ends. */
  leftHomeArea: boolean;
  /** CE126 S80: the companion has already reacted to third-person contact. */
  reactedToThirdPersonContact: boolean;
  /** CE126 S82: the one-time retention attempt was already used. */
  usedThirdPersonRetention: boolean;
  /** Map096 S37 replacement; valid only for one location/source/turn. */
  companionBystanderLatch: {
    locationId: string;
    sourceId: string;
    turn: number;
  } | null;
}

/** Transient CE119/129 context; date secluded talk does not use this state. */
export interface PrivateInteractionRuntimeState {
  interaction: RuntimeInteractionState;
  sourceLocationId: string;
  privateSpotId: string;
  returnLocationId: string;
  forced: boolean;
  skipReturn: boolean;
  returnPosition?: InteractionPosition;
  returnPrivacy?: GameState["world"]["locationPrivacy"];
  clearAtHomeAfterReturn?: boolean;
  entryScore?: number;
}

export interface RuntimeFlowContext {
  date: DateRuntimeState | null;
  privateInteraction: PrivateInteractionRuntimeState | null;
}

function emptyRuntimeFlowContext(): RuntimeFlowContext {
  return { date: null, privateInteraction: null };
}

export interface ConversationRuntime {
  /** CE59 cost of a completed date spot, applied only after its result pages. */
  dateSpotTurns?: number;
  /** CE2 S57 resets only when a fresh conversation starts. */
  dateInvitationRefused?: boolean;
  pendingDateInvitation?: import("./dateInvitations").PendingDateInvitation;
  pendingPrivateInvitation?: import("./privateInvitations").PendingPrivateInvitation;
  privateStart?: number;
  /** Applied after the last acceptance page, never at choice selection. */
  dateStart?: import("./dateInvitations").DateStartRequest;
  /** CE123 ending pages are a closed, no-command conversation within the date session. */
  dateEnding?: boolean;
  pages: DialoguePageContent[];
  pageIndex: number;
  commandReady: boolean;
  endAfterPages?: boolean;
  /** CE19/20: a character is leaving the current location. */
  departure?: "offer" | "extended" | "finalChoice" | "angry";
  /** CE60 reason captured from the schedule boundary that started departure. */
  departureReason?: DepartureReason;
  /** CE20 V48: absolute turn when the one-time 12-turn extension expires. */
  departureExtensionEndsAtTurn?: number;
  /** CE20 State29 survives a later Charm without being newly granted by it. */
  retainedOnce?: boolean;
  commandLayer?: ConversationCommandLayer;
  previousCommandId?: import("./conversation").ConversationHistoryCommandId | null;
  excitement?: number;
  /** Legacy V41: temporary arousal of the current interaction target. */
  targetArousal: number;
  /** CE2/CE132 S125: location-specific conversation was already used this contact. */
  usedPlaceSpecific?: boolean;
  /** CE19/20 per-contact flags and the one pending actor turn. */
  initiativeUsed: CharacterInitiativeUsed;
  initiative?: CharacterInitiativeRuntime;
  initiativeChoices?: CharacterInitiativeChoice[];
}

type GameSessionPayload =
  | { mode: "exploration" }
  | {
      mode: "functionalNpc";
      activeEvent: ActiveEventRuntime;
    }
  | {
      mode: "specialEvent";
      activeEvent: ActiveEventRuntime;
    }
  | {
      mode: "encounter";
      interaction: RuntimeInteractionState;
      activeEvent: ActiveEventRuntime | null;
    }
  | {
      mode: "conversation";
      interaction: RuntimeInteractionState;
      character: CharacterPresence;
      conversation: ConversationRuntime;
    }
  | {
      mode: "date";
      interaction: RuntimeInteractionState;
    }
  | {
      mode: "privateInteraction";
      interaction: RuntimeInteractionState;
    }
  | {
      mode: "quickTraining";
      interaction: RuntimeInteractionState;
      character: CharacterPresence;
      training: import("./quickTrainingFlow").QuickTrainingRuntime;
    }
  | { mode: "trainingRoom"; releasedCharacterId?: string }
  | {
      mode: "saveLoad";
      panelMode: "save" | "load";
      returnMode: "exploration";
    };

export type GameSession = GameSessionPayload & RuntimeFlowContext;

export function createExplorationSession(): GameSession {
  return { mode: "exploration", ...emptyRuntimeFlowContext() };
}

export function createInteraction(
  primaryCharacterId: string,
  sourceLocationId: string,
  secondaryCharacterIds: string[] = [],
  portraitVariant?: string,
): RuntimeInteractionState {
  return {
    primaryCharacterId,
    secondaryCharacterIds: [...secondaryCharacterIds],
    sourceLocationId,
    wokenDuringContact: false,
    ...(portraitVariant ? { portraitVariant } : {}),
  };
}

export function createEncounterSession(
  interaction: RuntimeInteractionState,
  activeEvent: ActiveEventRuntime | null = null,
  flowContext: RuntimeFlowContext = emptyRuntimeFlowContext(),
): GameSession {
  return { mode: "encounter", interaction, activeEvent, ...flowContext };
}

export function createConversationSession(
  interaction: RuntimeInteractionState,
  pages: DialoguePageContent[] | string[],
  character: CharacterPresence,
  options: {
    endAfterPages?: boolean;
    departure?: ConversationRuntime["departure"];
    departureReason?: DepartureReason;
    departureExtensionEndsAtTurn?: number;
    flowContext?: RuntimeFlowContext;
  } = {},
): GameSession {
  const normalizedPages = normalizeConversationPages(pages);
  if (normalizedPages.length === 0) throw new Error("Conversation requires at least one page.");
  return {
    mode: "conversation",
    interaction,
    character,
    ...(options.flowContext ?? emptyRuntimeFlowContext()),
    conversation: {
      pages: normalizedPages,
      pageIndex: 0,
      commandReady: !options.endAfterPages && normalizedPages.length === 1,
      ...(options.endAfterPages ? { endAfterPages: true } : {}),
      ...(options.departure ? { departure: options.departure } : {}),
      ...(options.departure === "extended" ? { retainedOnce: true } : {}),
      ...(options.departureReason ? { departureReason: options.departureReason } : {}),
      ...(options.departureExtensionEndsAtTurn !== undefined
        ? { departureExtensionEndsAtTurn: options.departureExtensionEndsAtTurn }
        : {}),
      commandLayer: "root",
      previousCommandId: null,
      excitement: 0,
      targetArousal: 0,
      usedPlaceSpecific: false,
      initiativeUsed: {},
    },
  };
}

function normalizeConversationPages(pages: DialoguePageContent[] | string[]) {
  return pages.map((page) => typeof page === "string" ? pageFromPlainText(page) : page);
}

export function createDateSession(
  interaction: RuntimeInteractionState,
  startedAtTurn: number,
  deadlineTimeBand: TimeBandId | null = null,
): GameSession {
  if (!Number.isInteger(startedAtTurn) || startedAtTurn < 0) {
    throw new Error("Date start turn must be a non-negative integer.");
  }
  return {
    mode: "date",
    interaction,
    date: {
      companion: { ...interaction, secondaryCharacterIds: [...interaction.secondaryCharacterIds] },
      startedAtTurn,
      deadlineTimeBand,
      heat: 0,
      usedDateInteractionIds: [],
      usedDateTalkLocationIds: [],
      leftHomeArea: false,
      reactedToThirdPersonContact: false,
      usedThirdPersonRetention: false,
      companionBystanderLatch: null,
    },
    privateInteraction: null,
  };
}

export function createPrivateInteractionSession(
  interaction: RuntimeInteractionState,
  privateSpotId: string,
  returnLocationId: string,
  options: { forced?: boolean; skipReturn?: boolean; sourceLocationId?: string; returnPosition?: InteractionPosition; returnPrivacy?: GameState["world"]["locationPrivacy"]; clearAtHomeAfterReturn?: boolean; entryScore?: number } = {},
): GameSession {
  if (!privateSpotId || !returnLocationId) {
    throw new Error("Private interaction requires stable spot and return location IDs.");
  }
  return {
    mode: "privateInteraction",
    interaction,
    date: null,
    privateInteraction: {
      interaction: { ...interaction, secondaryCharacterIds: [...interaction.secondaryCharacterIds] },
      sourceLocationId: options.sourceLocationId ?? interaction.sourceLocationId,
      privateSpotId,
      returnLocationId,
      forced: options.forced ?? false,
      skipReturn: options.skipReturn ?? false,
      returnPosition: options.returnPosition,
      returnPrivacy: options.returnPrivacy,
      clearAtHomeAfterReturn: options.clearAtHomeAfterReturn,
      entryScore: options.entryScore,
    },
  };
}

export function createTrainingRoomSession(): GameSession {
  return { mode: "trainingRoom", ...emptyRuntimeFlowContext() };
}

export function createEventSession(
  runtime: ActiveEventRuntime,
  flowContext: RuntimeFlowContext = emptyRuntimeFlowContext(),
): GameSession {
  if (runtime.presentation === "functionalNpc") {
    return { mode: "functionalNpc", activeEvent: runtime, ...flowContext };
  }
  if (runtime.presentation === "specialEvent") {
    return { mode: "specialEvent", activeEvent: runtime, ...flowContext };
  }
  if (!runtime.primaryCharacterId) {
    throw new Error("Interaction events require a primary characterId.");
  }
  return {
    mode: "encounter",
    interaction: { ...createInteraction(
      runtime.primaryCharacterId,
      runtime.sourceLocationId,
      runtime.secondaryCharacterIds,
      runtime.portraitVariant,
    ), position: runtime.position, wokenDuringContact: runtime.wokenDuringContact ?? false },
    activeEvent: runtime,
    ...flowContext,
  };
}

export function updateEventSession(
  session: GameSession,
  runtime: ActiveEventRuntime,
): GameSession {
  if (
    session.mode !== "functionalNpc" &&
    session.mode !== "specialEvent" &&
    session.mode !== "encounter"
  ) {
    throw new Error(`Mode ${session.mode} cannot hold an event.`);
  }
  return session.mode === "functionalNpc"
    ? { ...session, mode: "functionalNpc", activeEvent: runtime }
    : session.mode === "specialEvent"
    ? { ...session, mode: "specialEvent", activeEvent: runtime }
    : { ...session, interaction: { ...session.interaction, wokenDuringContact: runtime.wokenDuringContact ?? false }, activeEvent: runtime };
}

export function advanceConversationSession(session: GameSession): GameSession {
  if (session.mode !== "conversation" || session.conversation.commandReady) {
    return session;
  }
  const { conversation } = session;
  if (conversation.pageIndex < conversation.pages.length - 1) {
    const pageIndex = conversation.pageIndex + 1;
    return {
      ...session,
      conversation: { ...conversation, pageIndex, commandReady: !conversation.endAfterPages && pageIndex === conversation.pages.length - 1 },
    };
  }
  if (conversation.endAfterPages) return resumeUnderlyingSession(session);
  return {
    ...session,
    conversation: { ...conversation, commandReady: true },
  };
}

export function restartConversationSession(
  session: GameSession,
  pages: DialoguePageContent[] | string[],
  options: {
    endAfterPages?: boolean;
    departure?: ConversationRuntime["departure"];
    departureReason?: DepartureReason;
    departureExtensionEndsAtTurn?: number;
  } = {},
): GameSession {
  if (session.mode !== "conversation") return session;
  const normalizedPages = normalizeConversationPages(pages);
  if (normalizedPages.length === 0) throw new Error("Conversation requires at least one page.");
  return {
    ...session,
    conversation: {
      ...session.conversation,
      pages: normalizedPages,
      pageIndex: 0,
      commandReady: !options.endAfterPages && normalizedPages.length === 1,
      ...(options.endAfterPages ? { endAfterPages: true } : { endAfterPages: undefined }),
      ...("departure" in options ? { departure: options.departure } : {}),
      ...(options.departure === "extended" ? { retainedOnce: true } : {}),
      ...("departureReason" in options ? { departureReason: options.departureReason } : {}),
      ...("departureExtensionEndsAtTurn" in options
        ? { departureExtensionEndsAtTurn: options.departureExtensionEndsAtTurn }
        : {}),
      initiative: undefined,
      initiativeChoices: undefined,
      pendingDateInvitation: undefined,
      pendingPrivateInvitation: undefined,
      privateStart: undefined,
      dateStart: undefined,
    },
  };
}

export function recordConversationCommand(
  session: GameSession,
  commandId: import("./conversation").ConversationHistoryCommandId | null,
  excitement: number,
  usedPlaceSpecific: boolean | undefined = undefined,
  targetArousalDelta = 0,
): GameSession {
  if (session.mode !== "conversation") return session;
  return {
    ...session,
    conversation: {
      ...session.conversation,
      previousCommandId: commandId,
      excitement,
      targetArousal: Math.max(0, session.conversation.targetArousal + targetArousalDelta),
      ...(usedPlaceSpecific === undefined ? {} : { usedPlaceSpecific }),
      ...(usedPlaceSpecific ? { initiativeUsed: { ...session.conversation.initiativeUsed, place: true } } : {}),
    },
  };
}

/** Clear CE148's consecutive-command memory when CE59 crosses a time band. */
export function conversationCommandAfterTimeBandReset(
  previousTurns: number,
  nextTurns: number,
  commandId: import("./conversation").ConversationHistoryCommandId,
) {
  return getWorldClock(previousTurns).timeBand === getWorldClock(nextTurns).timeBand
    ? commandId
    : null;
}

export function queueCharacterInitiative(
  session: GameSession,
  resultPages: DialoguePageContent[],
  beginning: import("./characterInitiative").CharacterInitiativeBeginning,
): GameSession {
  if (session.mode !== "conversation") return session;
  const pages = [...resultPages, ...beginning.pages];
  return {
    ...session,
    conversation: {
      ...session.conversation,
      pages,
      pageIndex: 0,
      commandReady: pages.length === 1,
      initiativeUsed: beginning.used,
      initiative: beginning.completedWithoutReply ? undefined : beginning.runtime,
      initiativeChoices: beginning.completedWithoutReply ? undefined : beginning.choices,
    },
  };
}

export function completeCharacterInitiative(
  session: GameSession,
  pages: DialoguePageContent[],
): GameSession {
  // Actor-initiated actions have their own `initiativeUsed` lifecycle. They
  // must not masquerade as player leaf commands for repeat/count gating.
  return restartConversationSession(session, pages);
}

export function setConversationCommandLayer(
  session: GameSession,
  commandLayer: NonNullable<ConversationRuntime["commandLayer"]>,
): GameSession {
  if (session.mode !== "conversation") return session;
  return { ...session, conversation: { ...session.conversation, commandLayer, commandReady: true } };
}

export function openSaveLoadSession(
  session: GameSession,
  panelMode: "save" | "load",
): GameSession {
  if (session.mode !== "exploration") {
    throw new Error("Save/load can only open from exploration.");
  }
  return { mode: "saveLoad", panelMode, returnMode: "exploration", ...emptyRuntimeFlowContext() };
}

export function getRuntimeFlowContext(session: GameSession): RuntimeFlowContext {
  return { date: session.date, privateInteraction: session.privateInteraction };
}

export function getWorldPresenceContext(session: GameSession): CharacterPresenceContext {
  return {
    dateCompanionCharacterId: session.date?.companion.primaryCharacterId ?? null,
    privateInteractionCharacterId:
      session.privateInteraction?.interaction.primaryCharacterId ?? null,
  };
}

export function createConversationSessionWithin(
  parentSession: GameSession,
  interaction: RuntimeInteractionState,
  pages: DialoguePageContent[] | string[],
  character: CharacterPresence,
  options: Omit<Parameters<typeof createConversationSession>[3], "flowContext"> = {},
) {
  return createConversationSession(interaction, pages, character, {
    ...options,
    flowContext: getRuntimeFlowContext(parentSession),
  });
}

/** Return from an embedded event/conversation without discarding its owner context. */
export function resumeUnderlyingSession(session: GameSession): GameSession {
  if (session.date) {
    const restored = restoreDateSceneOutfit(session);
    if (!restored.date) throw new Error("Date outfit restoration lost its owner.");
    return {
      mode: "date",
      interaction: restored.date.companion,
      date: restored.date,
      privateInteraction: null,
    };
  }
  if (session.privateInteraction) {
    return {
      mode: "privateInteraction",
      interaction: session.privateInteraction.interaction,
      date: null,
      privateInteraction: session.privateInteraction,
    };
  }
  return createExplorationSession();
}

/** CE123 completion and every date abort share one authoritative cleanup path. */
export function endDateSession(_session: GameSession): GameSession {
  return createExplorationSession();
}

/** CE129 completion/abort clears the non-date private context. */
export function endPrivateInteractionSession(_session: GameSession): GameSession {
  return createExplorationSession();
}

export function getActiveEventRuntime(session: GameSession) {
  if (session.mode === "functionalNpc") return session.activeEvent;
  if (session.mode === "specialEvent") return session.activeEvent;
  if (session.mode === "encounter") return session.activeEvent;
  return null;
}

export function getSaveEligibilityContext(session: GameSession) {
  const interaction =
    session.mode === "encounter" ||
    session.mode === "conversation" ||
    session.mode === "date" ||
    session.mode === "privateInteraction" ||
    session.mode === "quickTraining"
      ? session.interaction
      : null;
  return {
    mode: session.mode,
    returnMode: session.mode === "saveLoad" ? session.returnMode : null,
    datePartnerId: session.date?.companion.primaryCharacterId ?? null,
    escortedCharacterId:
      session.date?.companion.primaryCharacterId ??
      session.privateInteraction?.interaction.primaryCharacterId ??
      null,
    activeEventId: getActiveEventRuntime(session)?.eventId ?? null,
    primaryCharacterId: interaction?.primaryCharacterId ?? null,
  };
}

export function isEventMode(mode: AppMode) {
  return (
    mode === "functionalNpc" || mode === "specialEvent" || mode === "encounter"
  );
}
