import type { GameState, PreferredProtagonistType } from "./state";

const protagonistPersonalityLabels: Record<PreferredProtagonistType, string> = {
  dom: "鬼畜",
  cool: "冷淡",
  bright: "快活",
  gentle: "紳士",
};

export function resolveProtagonistPersonalityType(
  gameState: GameState,
): PreferredProtagonistType | null {
  const { activityAxis, coldAxis } = gameState.protagonist;
  // CE13: 動=0 belongs to the non-negative branch; 冷=0 belongs to the
  // non-positive branch. Therefore a skipped opening starts as 快活, not null.
  if (activityAxis >= 0) return coldAxis > 0 ? "dom" : "bright";
  return coldAxis >= 0 ? "cool" : "gentle";
}

export function formatProtagonistPersonalityType(
  type: PreferredProtagonistType | null,
): string {
  return type ? `${type}（${protagonistPersonalityLabels[type]}）` : "未確定";
}
