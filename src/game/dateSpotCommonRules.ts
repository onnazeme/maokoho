import type { GameState, PreferredProtagonistType } from "./state";
import { resolveProtagonistPersonalityType } from "./protagonistPersonality";

export type DateSpotProtagonistStyle = PreferredProtagonistType | "neutral";

export const DateSpotStyleAxisDeltas = {
  dom: [2, 2], cool: [-2, 2], bright: [2, -2], gentle: [-2, -2],
} as const;
export const DateSpotOpposingStyles = {
  dom: "gentle", gentle: "dom", cool: "bright", bright: "cool",
} as const;
export const DateSpotCharmProtectedExpressions = [2, 3, 4] as const;

/** CE16, independent of the scene score. Explicit axis changes cancel a style. */
export function applyDateSpotProtagonistChoice(
  state: GameState,
  choice: { activityDelta?: number; coldDelta?: number; style?: DateSpotProtagonistStyle },
): GameState {
  const activityDelta = choice.activityDelta ?? 0;
  const coldDelta = choice.coldDelta ?? 0;
  let activityAxis = state.protagonist.activityAxis + activityDelta;
  let coldAxis = state.protagonist.coldAxis + coldDelta;
  const style = activityDelta || coldDelta ? undefined : choice.style;
  if (style && style !== "neutral") {
    const [activity, cold] = DateSpotStyleAxisDeltas[style];
    activityAxis += activity;
    coldAxis += cold;
  }
  if (style === "neutral") {
    activityAxis -= Math.sign(activityAxis);
    coldAxis -= Math.sign(coldAxis);
  }
  // CE16 upper bound 201 minus the protagonist-specific zero 101.
  // MV paramMin for these parameters is 1, hence the effective lower bound -100.
  return { ...state, protagonist: { ...state.protagonist,
    activityAxis: Math.max(-100, Math.min(100, activityAxis)),
    coldAxis: Math.max(-100, Math.min(100, coldAxis)),
  } };
}

/** CE14 uses the existing common CE13 resolver unless a style is pending. */
export function evaluateDateSpotPreference(
  state: GameState,
  characterId: string,
  pendingStyle?: DateSpotProtagonistStyle,
): { matches: boolean; opposes: boolean } {
  const character = state.characters[characterId];
  if (!character) throw new Error(`Unknown date companion ${characterId}`);
  const style = pendingStyle ?? resolveProtagonistPersonalityType(state);
  return { matches: style === character.preferredProtagonistType,
    opposes: style !== null && style !== "neutral" && DateSpotOpposingStyles[style] === character.preferredProtagonistType };
}

/** CE127 cmd10207–10212: only expressions 2, 3 and 4 suppress Charm's blush. */
export function resolveDateSpotReactionExpression(expression: number, charmed: boolean): number {
  return charmed && !DateSpotCharmProtectedExpressions.some((protectedExpression) => protectedExpression === expression) ? 5 : expression;
}
