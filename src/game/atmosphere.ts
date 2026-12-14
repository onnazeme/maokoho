import type { Atmosphere } from "./locations";
import type { GameState, CharacterMood } from "./state";
import type { WorldPresence } from "./worldPresence";
import { isCharacterSleeping } from "./sleeping";
import { hasBystanderPresenceAtLocation } from "./bystanders";

const positiveMoods = new Set<CharacterMood>(["happy", "fluttered"]);
const negativeMoods = new Set<CharacterMood>(["sad", "displeased"]);

export function resolveAtmosphere(
  gameState: GameState,
  presence: WorldPresence,
  locationId: string,
  primaryCharacterId: string | null = null,
  retainedConversationCharacterIds: readonly string[] = [],
  previousAtmosphere: Atmosphere = gameState.world.atmosphere,
  context: { ambientBystanders?: boolean; isolated?: boolean } = {},
): Atmosphere {
  const occupantIds = context.isolated ? [] : presence.getCharactersAt(locationId);
  const activeIds = [...new Set([
    ...occupantIds.filter(
      (characterId) => !isCharacterSleeping(gameState, characterId),
    ),
    ...retainedConversationCharacterIds.filter(
      (characterId) => gameState.characters[characterId] !== undefined,
    ),
    ...(context.isolated && primaryCharacterId ? [primaryCharacterId] : []),
  ])];
  const primaryId = primaryCharacterId && activeIds.includes(primaryCharacterId)
    ? primaryCharacterId
    : null;
  const moods = activeIds
    .map((characterId) => gameState.characters[characterId]?.mood)
    .filter((mood): mood is CharacterMood => mood !== undefined);

  // CE22 cmd16–57: fear overrides every other local mood.
  if (moods.some((mood) => mood === "fear")) return "fear";

  // CE22 cmd66–134: S116 blocks the ambient all-erotic result. It does not
  // block the separate current-conversation-character branch below.
  const hasBystanders = context.ambientBystanders ?? hasBystanderPresenceAtLocation(locationId, gameState, presence);
  if (moods.length > 0 && moods.every((mood) => mood === "erotic") && !hasBystanders) return "desire";

  const primaryMood = primaryId ? gameState.characters[primaryId]?.mood : undefined;
  // CE22 cmd136–169 tests the previously equipped scene atmosphere before counting moods.
  if (primaryMood === "erotic" && !["sad", "awkward", "fear"].includes(previousAtmosphere)) return "desire";
  const positiveCount = moods.filter((mood) => positiveMoods.has(mood)).length;
  const negativeCount = moods.filter((mood) => negativeMoods.has(mood)).length;

  // CE22 cmd230 uses >=0, so a positive/negative tie enters the positive branch.
  if (positiveCount >= negativeCount) {
    if (primaryMood === "happy") return "happy";
    if (primaryMood === "fluttered") return "romantic";
    if (primaryMood === "erotic") return "desire";
    const flutteredCount = moods.filter((mood) => mood === "fluttered").length;
    const happyCount = moods.filter((mood) => mood === "happy").length;
    return flutteredCount > happyCount ? "romantic" : happyCount > 0 ? "happy" : "normal";
  }
  if (negativeCount > 0) {
    if (primaryMood === "sad") return "sad";
    if (primaryMood === "displeased") return "awkward";
    const displeasedCount = moods.filter((mood) => mood === "displeased").length;
    const sadCount = moods.filter((mood) => mood === "sad").length;
    return displeasedCount > sadCount ? "awkward" : "sad";
  }
  return "normal";
}
