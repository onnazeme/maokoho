import {
  parseDialogueSource,
  type DialoguePageContent,
  type DialogueTextRun,
} from "../game/dialogue";
import type { EventPage } from "../game/eventEngine";
import type { EditableTextEntry } from "./types";

export type DeveloperTextOverrides = Readonly<Record<string, string>>;
export interface RuntimeDialogueVariables {
  [key: string]: string | undefined;
  targetName?: string; protagonistAddress?: string; firstPerson?: string;
  timeGreeting?: string; locationName?: string;
}

export function liveValue(
  overrides: DeveloperTextOverrides,
  entryId: string,
  fallback: string,
) {
  return overrides[entryId] ?? fallback;
}

export function liveChoiceLabel(
  overrides: DeveloperTextOverrides,
  entryId: string,
  fallback: string,
  protagonistName: string,
  runtimeVariables?: RuntimeDialogueVariables,
) {
  return substituteRuntimeVariables(liveValue(overrides, entryId, fallback), protagonistName, runtimeVariables);
}

export function substituteRuntimeVariables(
  value: string,
  protagonistName: string,
  runtimeVariables?: RuntimeDialogueVariables,
) {
  return value
    .replaceAll("\\var[protagonistName]", protagonistName)
    .replaceAll("\\var[protagonistAddress]", runtimeVariables?.protagonistAddress ?? "")
    .replaceAll("{{protagonistAddress}}", runtimeVariables?.protagonistAddress ?? "")
    .replaceAll("{{protagonist}}", protagonistName)
    .replaceAll("{{target}}", runtimeVariables?.targetName ?? "{{target}}")
    .replaceAll("{{location}}", runtimeVariables?.locationName ?? "{{location}}")
    .replaceAll("\\var[targetName]", runtimeVariables?.targetName ?? "")
    .replaceAll("\\var[firstPerson]", runtimeVariables?.firstPerson ?? "")
    .replaceAll("\\var[timeGreeting]", runtimeVariables?.timeGreeting ?? "")
    .replaceAll("\\var[locationName]", runtimeVariables?.locationName ?? "")
    .replace(/\\var\[([^\]]+)\]/gu, (token, key: string) => runtimeVariables?.[key] ?? token);
}

function sourceLines(
  value: string,
  protagonistName: string,
  runtimeVariables?: RuntimeDialogueVariables,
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
  runtimeVariables: RuntimeDialogueVariables & { timeGreeting: string; locationName: string },
): DialoguePageContent {
  const pageSources = page.developerTextSources ?? [];
  const sourceEntries = entries.filter((entry) => {
    if (entry.kind !== "conversationText") return false;
    const descriptor = entry.descriptor;
    if (descriptor.kind !== "conversation") return false;
    return pageSources.some((source) =>
      (source.kind === "characterDialogue"
        ? descriptor.source === "character" && descriptor.characterId === source.characterId
        : descriptor.source === "common")
      && source.exportName === descriptor.exportName
      && source.path.length === descriptor.path.length
      && source.path.every((part, index) => part === descriptor.path[index])
    );
  });
  if (!sourceEntries.some((entry) => overrides[entry.id] !== undefined)) return page;
  const lines = sourceEntries.flatMap((entry) => sourceLines(
    liveValue(overrides, entry.id, entry.value)
      .replaceAll("\\var[timeGreeting]", runtimeVariables.timeGreeting)
      .replaceAll("\\var[locationName]", runtimeVariables.locationName),
    protagonistName,
    runtimeVariables,
  ));
  return { ...page, lines };
}

export function liveEventPage(
  page: EventPage,
  entries: readonly EditableTextEntry[],
  overrides: DeveloperTextOverrides,
  protagonistName: string,
  runtimeVariables?: RuntimeDialogueVariables,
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
        : { ...run, text: substituteRuntimeVariables(run.text, protagonistName, runtimeVariables) };
    }));
  }
  return {
    ...page,
    lines,
    ...(speakerEntry ? { speaker: liveValue(overrides, speakerEntry.id, page.speaker ?? "") } : {}),
  };
}
