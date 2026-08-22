import type { Atmosphere } from "./locations";
import type { GameState, CharacterMood } from "./state";
import type { WorldPresence } from "./worldPresence";

const negativeMoods = new Set<CharacterMood>(["sad", "displeased"]);

function moodAtmosphere(mood: CharacterMood): Atmosphere {
  switch (mood) {
    case "fear":
      return "fear";
    case "erotic":
      return "desire";
    case "fluttered":
      return "romantic";
    case "happy":
      return "happy";
    case "sad":
    case "displeased":
      return "sad";
    default:
      return "normal";
  }
}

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
  const orderedIds = primaryId
    ? [primaryId, ...activeIds.filter((characterId) => characterId !== primaryId)]
    : activeIds;
  const moods = orderedIds
    .map((characterId) => gameState.characters[characterId]?.mood)
    .filter((mood): mood is CharacterMood => mood !== undefined);

  if (moods.some((mood) => mood === "fear")) return "fear";

  const primaryMood = primaryId ? gameState.characters[primaryId]?.mood : undefined;
  const hasNegativeMood = moods.some((mood) => negativeMoods.has(mood));
  if (primaryMood === "erotic") return hasNegativeMood ? "sad" : "desire";
  if (moods.length > 0 && moods.every((mood) => mood === "erotic")) return "desire";

  if (primaryMood) return moodAtmosphere(primaryMood);
  if (moods.some((mood) => negativeMoods.has(mood))) return "sad";
  if (moods.some((mood) => mood === "fluttered")) return "romantic";
  if (moods.some((mood) => mood === "happy")) return "happy";
  return "normal";
}
