import { characterCatalog } from "./characterCatalog";
import { locations } from "./locations";
import { getWorldClockFromState } from "./time";
import type { CharacterRuntimeState, GameState } from "./state";
import { DEFAULT_PROTAGONIST_NAME } from "../config/gameDefaults";
import { withCharacterPortrait, type CharacterPortraitEntry, type PortraitByPage } from "./dialoguePortrait";

/** Resolve authored character-address tokens only at display time. */
export function resolveCharacterDialogueVariables(line: string, state: GameState, characterId: string): string {
  const address = state.characters[characterId]?.protagonistAddress;
  if (!address) throw new Error(`Missing protagonist address for character ${characterId}`);
  return line
    .replaceAll("{{protagonistAddress}}", address)
    .replaceAll("{{protagonist}}", state.protagonist.name);
}

export type DialogueEmphasis = "redBold" | "goldBold" | "narration";

export interface DialogueTextRun {
  text: string;
  emphasis?: DialogueEmphasis;
  scale?: number;
}

export type DialogueSourcePathPart = string | number;

/**
 * Stable developer-editor address for authored dialogue.  Runtime pages keep
 * this separately from portrait/expression state so the common display can
 * register text without guessing its owner from the rendered sentence.
 */
interface DialogueTextSourceBase {
  exportName: string;
  path: DialogueSourcePathPart[];
  /** Formal source text, before runtime variable substitution. */
  lines: readonly string[];
  /** Optional per-line display style retained by the developer editor. */
  lineEmphasis?: readonly (DialogueEmphasis | undefined)[];
  label?: string;
}

export type DialogueTextSource =
  | (DialogueTextSourceBase & { kind: "characterDialogue"; characterId: string })
  | (DialogueTextSourceBase & { kind: "commonDialogue" });

export interface DialoguePageContent {
  systemMessageAlign?: "center" | "left";
  /** Each nested entry is one authored display line. */
  lines: DialogueTextRun[][];
  /** Empty string is a narrator page; omitted keeps the current speaker. */
  speaker?: string;
  /** Legacy V10 portrait expression for this page, when the source supplied one. */
  portraitExpression?: number;
  /** One entry per independently writable source segment shown on this page. */
  developerTextSources?: readonly DialogueTextSource[];
  /** Formal source for a non-profile speaker, such as CE126's unknown name. */
  developerSpeakerSource?: DialogueTextSource;
  developerPortrait?: CharacterPortraitEntry;
}

export interface CharacterDialogueSourceOwner {
  characterId: string;
  exportName: string;
}

export interface CommonDialogueSourceOwner {
  exportName: string;
}

export function findDialogueSourcePath(
  root: unknown,
  target: readonly string[],
): DialogueSourcePathPart[] | null {
  const seen = new Set<unknown>();
  const visit = (value: unknown, path: DialogueSourcePathPart[]): DialogueSourcePathPart[] | null => {
    if (value === target) return path;
    if (!value || typeof value !== "object" || seen.has(value)) return null;
    seen.add(value);
    if (Array.isArray(value)) {
      for (let index = 0; index < value.length; index += 1) {
        const found = visit(value[index], [...path, index]);
        if (found) return found;
      }
      return null;
    }
    for (const [key, child] of Object.entries(value)) {
      if (key === "developerTextOwner") continue;
      const found = visit(child, [...path, key]);
      if (found) return found;
    }
    return null;
  };
  return visit(root, []);
}

export function characterDialogueSource(
  owner: CharacterDialogueSourceOwner,
  root: unknown,
  lines: readonly string[],
  label?: string,
): DialogueTextSource | null {
  const path = findDialogueSourcePath(root, lines);
  return path ? { kind: "characterDialogue", ...owner, path, lines, ...(label ? { label } : {}) } : null;
}

export function commonDialogueSource(
  owner: CommonDialogueSourceOwner,
  root: unknown,
  lines: readonly string[],
  label?: string,
  lineEmphasis?: readonly (DialogueEmphasis | undefined)[],
): DialogueTextSource | null {
  const path = findDialogueSourcePath(root, lines);
  return path ? {
    kind: "commonDialogue",
    ...owner,
    path,
    lines,
    ...(lineEmphasis ? { lineEmphasis } : {}),
    ...(label ? { label } : {}),
  } : null;
}

export function withDeveloperTextSources(
  page: DialoguePageContent,
  sources: readonly (DialogueTextSource | null | undefined)[],
): DialoguePageContent {
  const developerTextSources = sources.filter((source): source is DialogueTextSource => Boolean(source));
  return developerTextSources.length > 0 ? { ...page, developerTextSources } : page;
}

/** UI-only comparison for an intentional redraw of two consecutive identical pages. */
export function areDialoguePagesIdentical(
  previous: DialoguePageContent | null | undefined,
  next: DialoguePageContent | null | undefined,
) {
  if (
    !previous
    || !next
    || previous.speaker !== next.speaker
    || previous.portraitExpression !== next.portraitExpression
    || previous.lines.length !== next.lines.length
  ) return false;
  return previous.lines.every((previousLine, lineIndex) => {
    const nextLine = next.lines[lineIndex];
    return nextLine !== undefined
      && previousLine.length === nextLine.length
      && previousLine.every((previousRun, runIndex) => {
        const nextRun = nextLine[runIndex];
        return nextRun !== undefined
          && previousRun.text === nextRun.text
          && previousRun.emphasis === nextRun.emphasis
          && previousRun.scale === nextRun.scale;
      });
  });
}

/** CE3/CE128 relationship-type branch.  The text itself lives in each
 * character's dialogue file; this resolver owns the shared legacy conditions. */
export type GreetingRelationshipType = "love" | "desire" | "submission";
export type GreetingBranch = "servant" | "charmedNegative" | "hostile" | "normal" | "friendly" | "intimate";

export interface CharacterGreetingDialogue {
  developerTextOwner: CharacterDialogueSourceOwner;
  servant: Record<GreetingRelationshipType, readonly string[]>;
  /** CE9 State17 repeat greeting; this branch is shared and only text is character-owned. */
  sameDayNonServant: readonly string[];
  sameDayServant: readonly string[];
  hostile: readonly string[];
  normal: readonly string[];
  friendly: readonly string[];
  intimate: Record<GreetingRelationshipType, readonly string[]>;
  expressionByBranch?: Partial<Record<GreetingBranch, number>>;
  expressionByRelationship?: Partial<Record<`${GreetingBranch}:${GreetingRelationshipType}`, number>>;
  portraitByPage?: PortraitByPage;
  createPage?: (lines: readonly string[], expression: number) => DialoguePageContent;
  createFarewellPage?: () => DialoguePageContent;
  farewell?: readonly string[];
}

export interface GreetingResolutionOptions {
  /** State17 must be sampled before the conversation writes the current visit. */
  alreadyTalkedToday?: boolean;
  /** Stable location ID used for CE9's Map107 exception. */
  locationId?: string;
}

export interface GreetingResolution {
  branch: GreetingBranch;
  relationshipType: GreetingRelationshipType;
  lines: string[];
}

/** CE3: all-equal is love; otherwise submission wins ties, then desire. MV floors variable writes. */
export function resolveGreetingRelationshipType(character: CharacterRuntimeState): GreetingRelationshipType {
  const { affection, desire, submission, development } = character.parameters;
  const loveScore = affection + Math.floor((development.p + development.b) / 2);
  const desireScore = desire + Math.floor((development.p + development.b + development.a) / 3);
  const submissionScore = submission + development.m;
  if (loveScore === desireScore && desireScore === submissionScore) return "love";
  if (submissionScore >= loveScore && submissionScore >= desireScore) return "submission";
  if (desireScore >= loveScore && desireScore >= submissionScore) return "desire";
  return "love";
}

/** CE128: shared V1/charm/servant greeting branch, independent of actor text. */
export function resolveGreetingDialogue(
  gameState: GameState,
  characterId: string,
  dialogue: CharacterGreetingDialogue,
  endingAfterGreeting = false,
  options: GreetingResolutionOptions = {},
): DialoguePageContent[] {
  const character = gameState.characters[characterId];
  if (!character) throw new Error(`Unknown characterId: ${characterId}`);
  const protagonist = gameState.protagonist.name || DEFAULT_PROTAGONIST_NAME;
  const timeGreeting = resolveCharacterTimeGreeting(gameState, characterId);
  const relationshipType = resolveGreetingRelationshipType(character);
  const alreadyTalkedToday = options.alreadyTalkedToday ?? character.daily.talked;
  const sameDayRepeat = alreadyTalkedToday === true
    && !(options.locationId !== undefined && locations[options.locationId]?.sourceMapIds?.includes(107) === true);
  const relationScore = character.parameters.affection + character.parameters.desire + character.parameters.submission;
  const branch: GreetingBranch = character.relationship.charmed && relationScore < -5
    ? "charmedNegative"
    : character.relationship.allegiance === "player"
      ? "servant"
      : relationScore < -5
        ? "hostile"
        : relationScore < 30
          ? "normal"
          : relationScore < 120
            ? "friendly"
            : "intimate";
  const sourceLines = sameDayRepeat
    ? character.relationship.allegiance === "player"
      ? dialogue.sameDayServant
      : dialogue.sameDayNonServant
    : branch === "charmedNegative"
      ? ["…………。"]
    : branch === "servant"
      ? dialogue.servant[relationshipType]
      : branch === "hostile"
        ? dialogue.hostile
        : branch === "normal"
          ? dialogue.normal
          : branch === "friendly"
            ? dialogue.friendly
            : dialogue.intimate[relationshipType];
  const lines = sourceLines.map((line) => line
    .replaceAll("{{protagonist}}", protagonist)
    .replaceAll("{{timeGreeting}}", timeGreeting));
  const expressionKey = `${branch}:${relationshipType}` as `${GreetingBranch}:${GreetingRelationshipType}`;
  const expression = sameDayRepeat
    ? 0
    : dialogue.expressionByRelationship?.[expressionKey]
      ?? dialogue.expressionByBranch?.[branch]
      ?? 0;
  const page: DialoguePageContent = dialogue.createPage
    ? dialogue.createPage(lines, expression)
    : { lines: lines.map((line) => [{ text: line }]) };
  const pageSource = characterDialogueSource(dialogue.developerTextOwner, dialogue, sourceLines, "会話台詞");
  const pages = [withCharacterPortrait(withDeveloperTextSources({ ...page, portraitExpression: page.portraitExpression ?? 0 }, [pageSource]),
    pageSource, "GreetingDialogue", "portraitByPage", dialogue.portraitByPage)];
  if (endingAfterGreeting && dialogue.createFarewellPage) {
    const farewellPage = dialogue.createFarewellPage();
    const farewellSource = dialogue.farewell
      ? characterDialogueSource(dialogue.developerTextOwner, dialogue, dialogue.farewell, "別れの台詞")
      : null;
    pages.push(withCharacterPortrait(withDeveloperTextSources({ ...farewellPage, portraitExpression: farewellPage.portraitExpression ?? 0 }, [farewellSource]),
      farewellSource, "GreetingDialogue", "portraitByPage", dialogue.portraitByPage));
  }
  return pages;
}

export const LEGACY_EMPHASIS_COLOR_CODE = 29;
export const LEGACY_RESET_COLOR_CODE = 0;

export const DIALOGUE_MAX_LINES = 4;
export const DIALOGUE_MAX_CHARACTERS = {
  withPortrait: 19,
  withoutPortrait: 19,
} as const;

export function resolveCharacterTimeGreeting(gameState: GameState, characterId: string) {
  const { hour } = getWorldClockFromState(gameState);
  if (hour >= 6 && hour < 11) {
    const speechProfileId = characterCatalog[characterId]?.speechProfileId;
    return speechProfileId?.endsWith("-polite") ? "おはようございます" : "おはよう";
  }
  if (hour >= 11 && hour < 17) return "こんにちは";
  return "こんばんは";
}

export function pageFromPlainText(text: string): DialoguePageContent {
  return {
    lines: text.split("\n").map((line) => [{ text: line }]),
  };
}

export function getVisibleDialogueText(line: DialogueTextRun[]) {
  return line.map((run) => run.text).join("");
}

/** Convert legacy RPG Maker color markup into the shared structured text runs. */
export function parseLegacyColorMarkup(text: string): DialogueTextRun[] {
  const runs: DialogueTextRun[] = [];
  const colorCommand = /\\c\[(\d+)\]/gu;
  let emphasis = false;
  let cursor = 0;
  for (const command of text.matchAll(colorCommand)) {
    const commandIndex = command.index ?? cursor;
    if (commandIndex > cursor) {
      runs.push({
        text: text.slice(cursor, commandIndex),
        ...(emphasis ? { emphasis: "redBold" as const } : {}),
      });
    }
    emphasis = Number(command[1]) === LEGACY_EMPHASIS_COLOR_CODE;
    if (Number(command[1]) === LEGACY_RESET_COLOR_CODE) emphasis = false;
    cursor = commandIndex + command[0].length;
  }
  if (cursor < text.length) {
    runs.push({
      text: text.slice(cursor),
      ...(emphasis ? { emphasis: "redBold" as const } : {}),
    });
  }
  return runs.length > 0 ? runs : [{ text: "" }];
}

/**
 * Developer-text source format.  It deliberately resembles RPG Maker control
 * codes while remaining independent of the TypeScript source representation.
 * \n and \f are handled by the page editor; this parser handles inline runs.
 */
export function parseDialogueSource(text: string): DialogueTextRun[] {
  // Existing imported bystander data still uses RPG Maker's \c[n] form.
  // Preserve it until the editor writes the normalized developer-text form.
  if (!text.includes("\\color[") && /\\c\[\d+\]/u.test(text)) return parseLegacyColorMarkup(text);
  const runs: DialogueTextRun[] = [];
  const append = (value: string, emphasis?: DialogueEmphasis, scale?: number) => {
    if (!value) return;
    const previous = runs.at(-1);
    if (previous && previous.emphasis === emphasis && previous.scale === scale) previous.text += value;
    else runs.push({ text: value, ...(emphasis ? { emphasis } : {}), ...(scale ? { scale } : {}) });
  };
  const parseRange = (source: string, emphasis?: DialogueEmphasis, scale?: number) => {
    let cursor = 0;
    while (cursor < source.length) {
      const match = /\\(color|style|size)\[([^\]]+)\]\{/u.exec(source.slice(cursor));
      if (!match) {
        append(source.slice(cursor), emphasis, scale);
        return;
      }
      const start = cursor + (match.index ?? 0);
      append(source.slice(cursor, start), emphasis, scale);
      let depth = 1;
      let end = start + match[0].length;
      for (; end < source.length && depth > 0; end += 1) {
        if (source[end] === "{") depth += 1;
        else if (source[end] === "}") depth -= 1;
      }
      if (depth !== 0) throw new Error("控制碼缺少結尾的 }。");
      const content = source.slice(start + match[0].length, end - 1);
      const command = match[1];
      const argument = match[2];
      if (command === "color" && argument === "red") parseRange(content, "redBold", scale);
      else if (command === "color" && argument === "gold") parseRange(content, "goldBold", scale);
      else if (command === "style" && argument === "narration") parseRange(content, "narration", scale);
      else if (command === "size" && Number.isFinite(Number(argument)) && Number(argument) > 0 && Number(argument) <= 3) parseRange(content, emphasis, Number(argument));
      else throw new Error(`未支援的控制碼：\\${command}[${argument}]`);
      cursor = end;
    }
  };
  parseRange(text);
  return runs.length > 0 ? runs : [{ text: "" }];
}

export function dialogueSourceFromRuns(runs: DialogueTextRun[]) {
  return runs.map((run) => {
    let value = run.text.replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}");
    if (run.scale) value = `\\size[${run.scale}]{${value}}`;
    if (run.emphasis === "narration") value = `\\style[narration]{${value}}`;
    if (run.emphasis === "redBold") value = `\\color[red]{${value}}`;
    if (run.emphasis === "goldBold") value = `\\color[gold]{${value}}`;
    return value;
  }).join("");
}

export function countDialogueCharacters(line: DialogueTextRun[]) {
  return Array.from(getVisibleDialogueText(line).replace(/\s/g, "")).length;
}

export function validateDialoguePage(
  page: DialoguePageContent,
  options: { hasPortrait: boolean; maxLines?: number | null; context: string },
) {
  const maximumCharacters = options.hasPortrait
    ? DIALOGUE_MAX_CHARACTERS.withPortrait
    : DIALOGUE_MAX_CHARACTERS.withoutPortrait;
  const maximumLines = options.maxLines === undefined
    ? DIALOGUE_MAX_LINES
    : options.maxLines;
  const errors: string[] = [];
  if (page.lines.length === 0) {
    errors.push(`${options.context} has no display lines.`);
  }
  if (maximumLines !== null && page.lines.length > maximumLines) {
    errors.push(
      `${options.context} has ${page.lines.length} lines; maximum is ${maximumLines}.`,
    );
  }
  page.lines.forEach((line, lineIndex) => {
    if (line.length === 0) {
      errors.push(`${options.context} line ${lineIndex + 1} has no text runs.`);
      return;
    }
    const characters = countDialogueCharacters(line);
    if (characters > maximumCharacters) {
      errors.push(
        `${options.context} line ${lineIndex + 1} has ${characters} characters; maximum is ${maximumCharacters}.`,
      );
    }
  });
  return errors;
}

/** New content must use structured emphasis runs rather than raw RPG Maker color codes. */
export function validateNoUnclosedColorMarkup(text: string, context: string) {
  const commands = [...text.matchAll(/\\c\[(\d+)\]/g)];
  let emphasisOpen = false;
  for (const command of commands) {
    if (command[1] === String(LEGACY_EMPHASIS_COLOR_CODE)) emphasisOpen = true;
    if (command[1] === String(LEGACY_RESET_COLOR_CODE)) emphasisOpen = false;
  }
  return emphasisOpen ? [`${context} has an unclosed \\c[29] emphasis range.`] : [];
}
