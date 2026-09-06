import type { EventPage } from "../../game/eventEngine";
import { parseDialogueSource } from "../../game/dialogue";
import type { CharacterProfileDefinition } from "./profileContract";

export function characterPortrait(
  profile: Pick<CharacterProfileDefinition, "characterId" | "name">,
  expression = 0,
) {
  return {
    kind: "characterExpression" as const,
    characterId: profile.characterId,
    expression,
    alt: profile.name,
  };
}

export function characterPage(
  profile: Pick<CharacterProfileDefinition, "characterId" | "name">,
  lines: readonly string[],
  expression = 0,
  speaker: string | null = profile.name,
): EventPage {
  return {
    ...(speaker ? { speaker } : {}),
    lines: lines.map((line) => [{ text: line }]),
    portrait: characterPortrait(profile, expression),
  };
}

export function narrationPage(lines: readonly string[]): EventPage {
  return {
    lines: lines.map((line) => [{ text: line, emphasis: "narration" as const }]),
  };
}

export function specialNarrationPage(lines: readonly string[]): EventPage {
  return {
    lines: lines.map(parseDialogueSource),
    dialogueStyle: "specialNarration",
  };
}
