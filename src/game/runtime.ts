import type { ActiveEventRuntime } from "./eventEngine";
import { pageFromPlainText, type DialoguePageContent } from "./dialogue";

export type AppMode =
  | "exploration"
  | "functionalNpc"
  | "specialEvent"
  | "encounter"
  | "conversation"
  | "date"
  | "quickTraining"
  | "saveLoad";

export interface RuntimeInteractionState {
  primaryCharacterId: string;
  secondaryCharacterIds: string[];
  sourceLocationId: string;
}

export interface ConversationRuntime {
  pages: DialoguePageContent[];
  pageIndex: number;
  commandReady: boolean;
}

export type GameSession =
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
      conversation: ConversationRuntime;
    }
  | {
      mode: "date";
      interaction: RuntimeInteractionState;
      startedAtTurn: number;
    }
  | {
      mode: "quickTraining";
      interaction: RuntimeInteractionState;
      forced: boolean;
    }
  | {
      mode: "saveLoad";
      panelMode: "save" | "load";
      returnMode: "exploration";
    };

export function createExplorationSession(): GameSession {
  return { mode: "exploration" };
}

export function createInteraction(
  primaryCharacterId: string,
  sourceLocationId: string,
  secondaryCharacterIds: string[] = [],
): RuntimeInteractionState {
  return {
    primaryCharacterId,
    secondaryCharacterIds: [...secondaryCharacterIds],
    sourceLocationId,
  };
}

export function createEncounterSession(
  interaction: RuntimeInteractionState,
  activeEvent: ActiveEventRuntime | null = null,
): GameSession {
  return { mode: "encounter", interaction, activeEvent };
}

export function createConversationSession(
  interaction: RuntimeInteractionState,
  pages: DialoguePageContent[] | string[],
): GameSession {
  const normalizedPages = normalizeConversationPages(pages);
  if (normalizedPages.length === 0) throw new Error("Conversation requires at least one page.");
  return {
    mode: "conversation",
    interaction,
    conversation: { pages: normalizedPages, pageIndex: 0, commandReady: false },
  };
}

function normalizeConversationPages(pages: DialoguePageContent[] | string[]) {
  return pages.map((page) => typeof page === "string" ? pageFromPlainText(page) : page);
}

export function createDateSession(
  interaction: RuntimeInteractionState,
  startedAtTurn: number,
): GameSession {
  if (!Number.isInteger(startedAtTurn) || startedAtTurn < 0) {
    throw new Error("Date start turn must be a non-negative integer.");
  }
  return { mode: "date", interaction, startedAtTurn };
}

export function createQuickTrainingSession(
  interaction: RuntimeInteractionState,
  forced: boolean,
): GameSession {
  return { mode: "quickTraining", interaction, forced };
}

export function createEventSession(runtime: ActiveEventRuntime): GameSession {
  if (runtime.presentation === "functionalNpc") {
    return { mode: "functionalNpc", activeEvent: runtime };
  }
  if (runtime.presentation === "specialEvent") {
    return { mode: "specialEvent", activeEvent: runtime };
  }
  if (!runtime.primaryCharacterId) {
    throw new Error("Interaction events require a primary characterId.");
  }
  return {
    mode: "encounter",
    interaction: createInteraction(
      runtime.primaryCharacterId,
      runtime.sourceLocationId,
      runtime.secondaryCharacterIds,
    ),
    activeEvent: runtime,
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
    ? { mode: "functionalNpc", activeEvent: runtime }
    : session.mode === "specialEvent"
    ? { mode: "specialEvent", activeEvent: runtime }
    : { ...session, activeEvent: runtime };
}

export function advanceConversationSession(session: GameSession): GameSession {
  if (session.mode !== "conversation" || session.conversation.commandReady) {
    return session;
  }
  const { conversation } = session;
  if (conversation.pageIndex < conversation.pages.length - 1) {
    return {
      ...session,
      conversation: { ...conversation, pageIndex: conversation.pageIndex + 1 },
    };
  }
  return {
    ...session,
    conversation: { ...conversation, commandReady: true },
  };
}

export function restartConversationSession(
  session: GameSession,
  pages: DialoguePageContent[] | string[],
): GameSession {
  if (session.mode !== "conversation") return session;
  const normalizedPages = normalizeConversationPages(pages);
  if (normalizedPages.length === 0) throw new Error("Conversation requires at least one page.");
  return {
    ...session,
    conversation: { pages: normalizedPages, pageIndex: 0, commandReady: false },
  };
}

export function openSaveLoadSession(
  session: GameSession,
  panelMode: "save" | "load",
): GameSession {
  if (session.mode !== "exploration") {
    throw new Error("Save/load can only open from exploration.");
  }
  return { mode: "saveLoad", panelMode, returnMode: "exploration" };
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
    session.mode === "quickTraining"
      ? session.interaction
      : null;
  return {
    mode: session.mode,
    returnMode: session.mode === "saveLoad" ? session.returnMode : null,
    datePartnerId:
      session.mode === "date" ? session.interaction.primaryCharacterId : null,
    escortedCharacterId:
      session.mode === "date" ? session.interaction.primaryCharacterId : null,
    activeEventId: getActiveEventRuntime(session)?.eventId ?? null,
    primaryCharacterId: interaction?.primaryCharacterId ?? null,
  };
}

export function isEventMode(mode: AppMode) {
  return (
    mode === "functionalNpc" || mode === "specialEvent" || mode === "encounter"
  );
}
