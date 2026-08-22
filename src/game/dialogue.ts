export type DialogueEmphasis = "redBold" | "narration";

export interface DialogueTextRun {
  text: string;
  emphasis?: DialogueEmphasis;
  scale?: number;
}

export interface DialoguePageContent {
  /** Each nested entry is one authored display line. */
  lines: DialogueTextRun[][];
}

export const LEGACY_EMPHASIS_COLOR_CODE = 29;
export const LEGACY_RESET_COLOR_CODE = 0;

export const DIALOGUE_MAX_LINES = 4;
export const DIALOGUE_MAX_CHARACTERS = {
  withPortrait: 19,
  withoutPortrait: 19,
} as const;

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
    return value;
  }).join("");
}

export function countDialogueCharacters(line: DialogueTextRun[]) {
  return Array.from(getVisibleDialogueText(line).replace(/\s/g, "")).length;
}

export function validateDialoguePage(
  page: DialoguePageContent,
  options: { hasPortrait: boolean; context: string },
) {
  const maximumCharacters = options.hasPortrait
    ? DIALOGUE_MAX_CHARACTERS.withPortrait
    : DIALOGUE_MAX_CHARACTERS.withoutPortrait;
  const errors: string[] = [];
  if (page.lines.length === 0) {
    errors.push(`${options.context} has no display lines.`);
  }
  if (page.lines.length > DIALOGUE_MAX_LINES) {
    errors.push(
      `${options.context} has ${page.lines.length} lines; maximum is ${DIALOGUE_MAX_LINES}.`,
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
