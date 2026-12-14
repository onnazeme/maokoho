import expressionNames from "../content/portraitExpressions.json";
import { assetUrl } from "./assets";
import type { DialoguePageContent, DialogueSourcePathPart, DialogueTextSource } from "./dialogue";

export type CharacterPortraitSource = {
  characterId: string;
  exportName: "ContactDialogue" | "GreetingDialogue" | "ConversationDialogue";
  path: DialogueSourcePathPart[];
  field: "trainingOpeningExpressions" | "portraitByPage" | "expression";
  context?: string;
};

export type CharacterPortraitEntry = {
  source: CharacterPortraitSource;
  sourceLines: readonly string[];
  /** Null means the character data has no override at this address. */
  stored: number | null;
};

export type PortraitByPage = Readonly<Record<string, number>>;

export function dialoguePortraitImage(characterId: string, variant: string, expression: number) {
  return assetUrl(`assets/characters/${characterId}/portraits/${variant}/${expression}_${expressionNames[expression] ?? "futuu"}.webp`);
}

export function dialoguePortraitSourceKey(source: CharacterPortraitSource) {
  return JSON.stringify(source.context === undefined ? source.path : [...source.path, source.context]);
}

export function portraitEditorEntryId(source: CharacterPortraitSource) {
  return `portrait:${source.characterId}:${source.exportName}:${dialoguePortraitSourceKey(source)}`;
}

export function withCharacterPortrait(
  page: DialoguePageContent,
  textSource: DialogueTextSource | null | undefined,
  exportName: CharacterPortraitSource["exportName"],
  field: CharacterPortraitSource["field"],
  authored: PortraitByPage | number | undefined,
  context?: string,
): DialoguePageContent {
  if (page.portraitExpression === undefined || page.speaker === ""
    || textSource?.kind !== "characterDialogue" || textSource.exportName !== exportName) return page;
  const source = { characterId: textSource.characterId, exportName, path: textSource.path, field, ...(context ? { context } : {}) };
  const stored = (typeof authored === "number" ? authored : authored?.[dialoguePortraitSourceKey(source)]) ?? null;
  return {
    ...page,
    portraitExpression: stored ?? page.portraitExpression,
    developerPortrait: { source, sourceLines: textSource.lines, stored },
  };
}
