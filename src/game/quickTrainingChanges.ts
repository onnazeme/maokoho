import type { CharacterParameters } from "./state";

const axes = ["p", "b", "a", "m"] as const;

export function quickTrainingChanges(
  before: CharacterParameters,
  after: CharacterParameters,
  withoutClock = after,
) {
  const retained = (key: "affection" | "desire" | "submission" | "initiative") => {
    const direct = withoutClock[key] - before[key];
    const persisted = after[key] - before[key];
    // Count the effect of training that survived midnight, never unrelated background movement.
    return direct > 0 ? Math.max(0, Math.min(direct, persisted)) : Math.min(0, Math.max(direct, persisted));
  };
  return {
    affection: retained("affection"),
    desire: retained("desire"),
    submission: retained("submission"),
    initiative: retained("initiative"),
    // These are the persisted development values. The restored current A/M gauges are separate.
    development: axes.reduce((sum, axis) => sum + after.development[axis] - before.development[axis], 0),
  };
}

export type QuickTrainingChanges = ReturnType<typeof quickTrainingChanges>;

type ChangeKey = keyof QuickTrainingChanges;

const summaryOrder = ["affection", "desire", "submission", "initiative", "development"] as const;

const changeCutoffs: Record<ChangeKey, readonly [small: number, plain: number, large: number]> = {
  affection: [3, 5, 8],
  desire: [4, 9, 20],
  submission: [4, 9, 20],
  initiative: [3, 7, 12],
  development: [5, 12, 25],
};

export function rankQuickTrainingChanges(changes: QuickTrainingChanges) {
  return summaryOrder.filter(key => changes[key] !== 0)
    // Stable sort keeps the original item order when both level and magnitude tie.
    .sort((a, b) => quickTrainingChangeLevel(b, changes[b]) - quickTrainingChangeLevel(a, changes[a])
      || Math.abs(changes[b]) - Math.abs(changes[a]))
    .slice(0, 4);
}

export function quickTrainingChangeLevel(key: ChangeKey, delta: number) {
  const magnitude = Math.abs(delta);
  const [small, plain, large] = key === "affection" && delta < 0 ? [4, 13, 45] : changeCutoffs[key];
  return magnitude >= large ? 3 : magnitude >= plain ? 2 : magnitude >= small ? 1 : 0;
}
