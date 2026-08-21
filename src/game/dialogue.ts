export type DialogueEmphasis = "redBold";

export interface DialogueTextRun {
  text: string;
  emphasis?: DialogueEmphasis;
}

export interface DialoguePageContent {
  /** Each nested entry is one authored display line. */
  lines: DialogueTextRun[][];
}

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
  const commands = [...text.matchAll(/\\c\[(\d+)]/g)];
  let emphasisOpen = false;
  for (const command of commands) {
    if (command[1] === "29") emphasisOpen = true;
    if (command[1] === "0") emphasisOpen = false;
  }
  return emphasisOpen ? [`${context} has an unclosed \\c[29] emphasis range.`] : [];
}
