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
  axisDelta: readonly [activityAxis: number, coldAxis: number];
}[] = [
  { id: "ordinary", label: "普通にナンパする", responseLabel: "普通に応じる", axisDelta: [0, 0] },
  { id: "assertive", label: "強気にナンパする", responseLabel: "しぶしぶ応じる", axisDelta: [2, 2] },
  { id: "cool", label: "クールにナンパする", responseLabel: "淡々と応じる", axisDelta: [-2, 2] },
  { id: "cheerful", label: "明るくナンパする", responseLabel: "明るく応じる", axisDelta: [2, -2] },
  { id: "gentle", label: "やさしくナンパする", responseLabel: "やさしく応じる", axisDelta: [-2, -2] },
];

export const contactIgnoreChoice = {
  id: "ignore",
  label: "無視",
  nextNodeId: "ignored",
} as const;

export const contactFollowUpChoices = {
  persist: { id: "persist", label: "食い下がる" },
  leave: { id: "leave", label: "あきらめる" },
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
