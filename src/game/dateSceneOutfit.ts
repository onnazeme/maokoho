import type { GameSession } from "./runtime";

/**
 * Author-approved Map068 E29 -> Map061 exception. Never modify GameState's
 * outfit or the companion outfit captured when this date started. Keeping the
 * override in the owning transient context makes an aborted date discard it.
 */
export function beginMixedBathOutfit(session: GameSession): GameSession {
  if (!session.date || session.date.temporarySceneOutfit) {
    throw new Error("Mixed bath requires a date without an active outfit override.");
  }
  const date = { ...session.date, temporarySceneOutfit: {
    sceneId: "mixedBath" as const, portraitVariant: "1" as const,
  } };
  if (session.mode === "specialEvent") {
    return { ...session, date, activeEvent: { ...session.activeEvent, portraitVariant: "1" } };
  }
  return { ...session, date };
}

export function dateScenePortraitVariant(session: GameSession): string | undefined {
  return session.date?.temporarySceneOutfit?.portraitVariant ?? session.date?.companion.portraitVariant;
}

/** Completed/cancelled scene or date deadline: expose the original outfit again. */
export function restoreDateSceneOutfit(session: GameSession): GameSession {
  if (!session.date?.temporarySceneOutfit) return session;
  const { temporarySceneOutfit: _temporarySceneOutfit, ...date } = session.date;
  if (session.mode === "specialEvent") {
    return { ...session, date, activeEvent: { ...session.activeEvent, portraitVariant: date.companion.portraitVariant } };
  }
  return { ...session, date };
}
