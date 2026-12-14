export type ContactApproachId =
  | "ordinary"
  | "assertive"
  | "cool"
  | "cheerful"
  | "gentle";

export const contactApproaches: readonly {
  id: ContactApproachId;
  label: string;
  responseLabel: string;
  sleepLabel: string;
  axisDelta: readonly [activityAxis: number, coldAxis: number];
}[] = [
  { id: "ordinary", label: "普通にナンパする", sleepLabel: "普通に話しかける", responseLabel: "普通に応じる", axisDelta: [0, 0] },
  { id: "assertive", label: "強気にナンパする", sleepLabel: "強気に話しかける", responseLabel: "しぶしぶ応じる", axisDelta: [2, 2] },
  { id: "cool", label: "クールにナンパする", sleepLabel: "クールに話しかける", responseLabel: "淡々と応じる", axisDelta: [-2, 2] },
  { id: "cheerful", label: "明るくナンパする", sleepLabel: "明るく話しかける", responseLabel: "明るく応じる", axisDelta: [2, -2] },
  { id: "gentle", label: "やさしくナンパする", sleepLabel: "やさしく話しかける", responseLabel: "やさしく応じる", axisDelta: [-2, -2] },
];

export const contactIgnoreChoice = {
  id: "ignore",
  label: "無視",
  nextNodeId: "ignored",
} as const;

export const contactFollowUpChoices = {
  persist: { id: "persist", label: "食い下がる" },
  leave: { id: "leave", label: "あきらめる" },
  force: { id: "first-contact-force", label: "強制調教に切り替える", quickTraining: "firstContact" },
} as const;

/** CE2's common post-refusal choices after CE15 says the target is busy. */
export const busyContactChoices = {
  understood: { id: "understood", label: "了解する" },
  charm: { id: "charm", label: "チャーム\nMP:50" },
  force: { id: "busy-force", label: "強制調教に切り替える", quickTraining: "force" },
} as const;

export const barrierContactChoices = {
  breakBarrier: { id: "breakBarrier", label: "バリアを破る　MP:30" },
  leave: { id: "barrier-leave", label: "やめとく" },
} as const;

/** CE2 cmd7/31/88. */
export const sleepContactChoices = {
  wake: { id: "wake", label: "起こして話しかける" },
  leave: { id: "sleep-leave", label: "やめる" },
  apologize: { id: "apologize", label: "謝って、話をやめる" },
  force: { id: "sleep-force", label: "強制調教に切り替える", quickTraining: "force" },
} as const;

/** CE115 choices shared by awake and sleeping avoidance contact. */
export const avoidanceContactChoices = {
  harassment: {
    prostrate: { id: "avoid-prostrate", label: "土下座する勢いで謝る" },
    sincere: { id: "avoid-sincere", label: "真剣に謝る" },
    casual: { id: "avoid-casual", label: "とりあえず謝る" },
    force: { id: "avoid-force", label: "強制調教に切り替える", quickTraining: "force" },
    eraseMemory: { id: "avoid-erase-memory", label: "その記憶を消す　MP:30" },
    leave: { id: "avoid-leave", label: "やめておく" },
  },
  awkward: {
    gentle: { id: "awkward-gentle", label: "普段より優しく話す" },
    cheerful: { id: "awkward-cheerful", label: "普段より明るく話す" },
    cool: { id: "awkward-cool", label: "何事もなかったのように話す" },
    assertive: { id: "awkward-assertive", label: "セクハラしながら話す" },
    leave: { id: "awkward-leave", label: "なにもしない" },
  },
  resentment: {
    force: { id: "resentment-force", label: "調教をはじめる", quickTraining: "force" },
    eraseMemory: { id: "resentment-erase-memory", label: "その記憶を消す　MP:30" },
    leave: { id: "resentment-leave", label: "やめておく" },
  },
} as const;

export function contactApproachAxisEffects(approachId: ContactApproachId): EventEffect[] {
  const approach = contactApproaches.find(({ id }) => id === approachId);
  if (!approach) return [];
  const [activityDelta, coldDelta] = approach.axisDelta;
  return [
    ...(activityDelta === 0
      ? []
      : [{ type: "adjustProtagonistAxis" as const, axis: "activityAxis" as const, delta: activityDelta }]),
    ...(coldDelta === 0
      ? []
      : [{ type: "adjustProtagonistAxis" as const, axis: "coldAxis" as const, delta: coldDelta }]),
  ];
}

/** CE126 cmd10 / cmd25. */
export const dateThirdPersonChoices = {
  pickup: { id: "date-third-pickup", label: "ナンパする" },
  cancel: { id: "date-third-cancel", label: "やめる" },
  retain: { id: "date-third-retain", label: "引き止めて謝る" },
  leave: { id: "date-third-let-leave", label: "なにもしない" },
  charm: { id: "date-third-charm", label: "チャームを掛ける\nMP:50" },
} as const;

export function stateAfterContactApproach(gameState: GameState, approachId: ContactApproachId): GameState {
  const approach = contactApproaches.find(({ id }) => id === approachId);
  if (!approach) return gameState;
  const [activityDelta, coldDelta] = approach.axisDelta;
  return {
    ...gameState,
    protagonist: {
      ...gameState.protagonist,
      activityAxis: gameState.protagonist.activityAxis + activityDelta,
      coldAxis: gameState.protagonist.coldAxis + coldDelta,
    },
  };
}
import type { EventEffect } from "../game/eventEngine";
import type { GameState } from "../game/state";
