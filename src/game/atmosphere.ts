import type { Atmosphere } from "./locations";
import type { GameState, CharacterMood } from "./state";
import type { WorldPresence } from "./worldPresence";

const positiveMoods = new Set<CharacterMood>(["happy", "fluttered"]);
const negativeMoods = new Set<CharacterMood>(["sad", "displeased"]);

export function resolveAtmosphere(
  gameState: GameState,
  presence: WorldPresence,
  locationId: string,
  primaryCharacterId: string | null = null,
): Atmosphere {
  const occupantIds = presence.getCharactersAt(locationId);
  const activeIds = occupantIds.filter(
    (characterId) => !gameState.characters[characterId]?.activity.sleeping,
  );
  const primaryId = primaryCharacterId && activeIds.includes(primaryCharacterId)
    ? primaryCharacterId
    : null;
  const moods = activeIds
    .map((characterId) => gameState.characters[characterId]?.mood)
    .filter((mood): mood is CharacterMood => mood !== undefined);

  // CE22 cmd16–57: fear overrides every other local mood.
  if (moods.some((mood) => mood === "fear")) return "fear";

  // CE22 cmd66–156: an all-erotic location has its own atmosphere.
  if (moods.length > 0 && moods.every((mood) => mood === "erotic")) return "desire";

  const primaryMood = primaryId ? gameState.characters[primaryId]?.mood : undefined;
  const positiveCount = moods.filter((mood) => positiveMoods.has(mood)).length;
  const negativeCount = moods.filter((mood) => negativeMoods.has(mood)).length;

  // CE22 cmd171–321: first select a positive/negative local majority. A tie
  // is negative when it contains a negative mood; the speaking character only
  // selects the concrete atmosphere after that group has won.
  if (positiveCount > negativeCount) {
    if (primaryMood === "happy") return "happy";
    if (primaryMood === "fluttered") return "romantic";
    if (primaryMood === "erotic") return "desire";
    const flutteredCount = moods.filter((mood) => mood === "fluttered").length;
    const happyCount = moods.filter((mood) => mood === "happy").length;
    return flutteredCount > happyCount ? "romantic" : "happy";
  }
  if (negativeCount > 0) return "sad";
  return "normal";
}
