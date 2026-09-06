import {
  parseDialogueSource,
  type DialoguePageContent,
  type DialogueTextRun,
} from "../game/dialogue";
import type { EventPage } from "../game/eventEngine";
import type { EditableTextEntry } from "./types";

export type DeveloperTextOverrides = Readonly<Record<string, string>>;

export function liveValue(
  overrides: DeveloperTextOverrides,
  entryId: string,
  fallback: string,
) {
  return overrides[entryId] ?? fallback;
}

function substituteRuntimeVariables(
  value: string,
  protagonistName: string,
  runtimeVariables?: { targetName?: string; timeGreeting?: string; locationName?: string },
) {
  return value
    .replaceAll("\\var[protagonistName]", protagonistName)
    .replaceAll("{{protagonist}}", protagonistName)
    .replaceAll("\\var[targetName]", runtimeVariables?.targetName ?? "")
    .replaceAll("\\var[timeGreeting]", runtimeVariables?.timeGreeting ?? "")
    .replaceAll("\\var[locationName]", runtimeVariables?.locationName ?? "");
}

function sourceLines(
  value: string,
  protagonistName: string,
  runtimeVariables?: { targetName?: string; timeGreeting?: string; locationName?: string },
): DialogueTextRun[][] {
  return value.split("\n").map((line) =>
    parseDialogueSource(substituteRuntimeVariables(line, protagonistName, runtimeVariables))
  );
}

export function liveConversationPage(
  page: DialoguePageContent,
  entries: readonly EditableTextEntry[],
  overrides: DeveloperTextOverrides,
  protagonistName: string,
  runtimeVariables: { timeGreeting: string; locationName: string },
): DialoguePageContent {
  const sourceEntries = entries.filter((entry) => entry.kind === "conversationText");
  if (!sourceEntries.some((entry) => overrides[entry.id] !== undefined)) return page;
  const lines = sourceEntries.flatMap((entry) => sourceLines(
    liveValue(overrides, entry.id, entry.value)
      .replaceAll("\\var[timeGreeting]", runtimeVariables.timeGreeting)
      .replaceAll("\\var[locationName]", runtimeVariables.locationName),
    protagonistName,
  ));
  return { ...page, lines };
}

export function liveEventPage(
  page: EventPage,
  entries: readonly EditableTextEntry[],
  overrides: DeveloperTextOverrides,
  protagonistName: string,
  runtimeVariables?: { targetName?: string; timeGreeting?: string; locationName?: string },
): EventPage {
  const speakerEntry = entries.find((entry) => entry.kind === "eventSpeaker");
  const conversationEntries = entries.filter((entry) => entry.kind === "conversationText");
  const wholePageEntry = entries.find((entry) =>
    entry.descriptor.kind === "event"
    && ["pageText", "lineText", "nodePages"].includes(entry.descriptor.field)
  );
  let lines = page.lines;
  if (conversationEntries.some((entry) => overrides[entry.id] !== undefined)) {
    lines = conversationEntries.flatMap((entry) => sourceLines(
      liveValue(overrides, entry.id, entry.value),
      protagonistName,
      runtimeVariables,
    ));
  } else if (wholePageEntry && overrides[wholePageEntry.id] !== undefined) {
    lines = sourceLines(overrides[wholePageEntry.id], protagonistName, runtimeVariables);
  } else {
    lines = page.lines.map((line, lineIndex) => line.map((run, runIndex) => {
      const id = entries.find((entry) =>
        entry.descriptor.kind === "event"
        && entry.descriptor.field === "runText"
        && entry.descriptor.lineIndex === lineIndex
        && entry.descriptor.runIndex === runIndex
      )?.id;
      return id && overrides[id] !== undefined
        ? { ...run, text: substituteRuntimeVariables(overrides[id], protagonistName, runtimeVariables) }
        : run;
    }));
  }
  return {
    ...page,
    lines,
    ...(speakerEntry ? { speaker: liveValue(overrides, speakerEntry.id, page.speaker ?? "") } : {}),
  };
}
