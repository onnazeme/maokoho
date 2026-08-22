import { getEventPages, type EventChoice, type EventDefinition, type EventNode, type EventPage } from "../game/eventEngine";
import { dialogueSourceFromRuns, parseLegacyColorMarkup } from "../game/dialogue";
import type { BystanderConversation, LocationDefinition } from "../game/locations";
import type { EditableTextEntry } from "./types";

const editableEventIds = new Set([
  "opening-world-introduction",
  "opening-tournament-introduction",
  "opening-prologue",
  "castle-guide-tutorial",
]);

function eventBase(event: EventDefinition, node: EventNode, pageIndex: number) {
  return { eventId: event.id, nodeId: node.id, pageIndex };
}

function exposeOpeningVariables(value: string, eventId: string, protagonistName: string) {
  if (!protagonistName || (eventId !== "opening-tournament-introduction" && eventId !== "opening-prologue")) return value;
  return value.split(protagonistName).join("\\var[protagonistName]");
}

function runEntries(
  base: ReturnType<typeof eventBase>,
  page: EventPage,
  labelPrefix: string,
): EditableTextEntry[] {
  return page.lines.flatMap((line, lineIndex) => line.map((run, runIndex) => ({
    id: `event:${base.eventId}:${base.nodeId}:${base.pageIndex}:run:${lineIndex}:${runIndex}`,
    kind: "eventText" as const,
    label: `${labelPrefix} ${lineIndex + 1}-${runIndex + 1}`,
    value: run.text,
    descriptor: { kind: "event" as const, ...base, field: "runText" as const, lineIndex, runIndex },
  })));
}

export function eventTextEntries(
  event: EventDefinition,
  node: EventNode,
  pageIndex: number,
  page: EventPage | null,
  choices: EventChoice[],
  protagonistName = "",
) {
  if (!page || !editableEventIds.has(event.id)) return [];
  const base = eventBase(event, node, pageIndex);
  const sourceLine = node.lines?.[pageIndex];
  const entries: EditableTextEntry[] = [];
  const nodePages = getEventPages(node);
  if (page.speaker) {
    entries.push({
      id: `event:${event.id}:${node.id}:${pageIndex}:speaker`,
      kind: "eventSpeaker",
      label: "話者",
      value: page.speaker,
      descriptor: { kind: "event", ...base, field: "speaker" },
    });
  }
  if (nodePages.length > 0) {
    entries.push({
      id: `event:${event.id}:${node.id}:pages`,
      kind: "eventText",
      label: "台詞（\\f で次のページ）",
      value: nodePages.map((candidate) =>
        candidate.lines.map((line) => exposeOpeningVariables(dialogueSourceFromRuns(line), event.id, protagonistName)).join("\n"),
      ).join("\f"),
      descriptor: { kind: "event", ...base, pageIndex: 0, field: "nodePages" },
    });
  } else if (sourceLine && !sourceLine.runs) {
    entries.push({
      id: `event:${event.id}:${node.id}:${pageIndex}:text`,
      kind: "eventText",
      label: "台詞",
      value: sourceLine.text,
      descriptor: { kind: "event", ...base, field: "lineText" },
    });
  } else {
    entries.push(...runEntries(base, page, "台詞"));
  }
  entries.push(...choices.map((choice) => ({
    id: `event:${event.id}:${node.id}:choice:${choice.id}`,
    kind: "eventChoice" as const,
    label: `選択肢：${choice.id}`,
    value: choice.label,
    descriptor: { kind: "event" as const, ...base, field: "choice" as const, choiceId: choice.id },
  })));
  return entries;
}

export function locationTextEntries(location: LocationDefinition): EditableTextEntry[] {
  const entries: EditableTextEntry[] = [{
    id: `location:${location.id}:name`,
    kind: "locationName",
    label: "地點名稱",
    value: location.name,
    descriptor: { kind: "location", locationId: location.id, field: "name" },
  }];
  for (const destination of [...location.travelDestinations, ...location.venues]) {
    entries.push({
      id: `location:${location.id}:destination:${destination.id}`,
      kind: "destinationLabel",
      label: `移動／場所：${destination.id}`,
      value: destination.label,
      descriptor: { kind: "location", locationId: location.id, field: "destination", itemId: destination.id },
    });
  }
  for (const npc of location.functionalNpcs) {
    entries.push({
      id: `location:${location.id}:npc:${npc.id}:name`,
      kind: "functionalNpc",
      label: `NPC 名稱：${npc.id}`,
      value: npc.name,
      descriptor: { kind: "location", locationId: location.id, field: "functionalNpcName", itemId: npc.id },
    }, {
      id: `location:${location.id}:npc:${npc.id}:action`,
      kind: "functionalNpc",
      label: `NPC 行動：${npc.id}`,
      value: npc.actionLabel,
      descriptor: { kind: "location", locationId: location.id, field: "functionalNpcAction", itemId: npc.id },
    });
  }
  for (const object of location.objects) {
    entries.push({
      id: `location:${location.id}:object:${object.id}:name`,
      kind: "locationObject",
      label: `物件：${object.id}`,
      value: object.name,
      descriptor: { kind: "location", locationId: location.id, field: "objectName", itemId: object.id },
    }, {
      id: `location:${location.id}:object:${object.id}:icon`,
      kind: "locationObject",
      label: `物件圖示：${object.id}`,
      value: object.icon,
      descriptor: { kind: "location", locationId: location.id, field: "objectIcon", itemId: object.id },
    });
  }
  return entries;
}

export function bystanderTextEntries(conversation: BystanderConversation): EditableTextEntry[] {
  return conversation.turns.flatMap((turn, turnIndex) => [
    {
      id: `bystander:${conversation.id}:${turnIndex}:speaker`,
      kind: "bystanderSpeaker" as const,
      label: `路人 ${turnIndex + 1}：話者`,
      value: turn.speaker,
      descriptor: { kind: "bystander" as const, conversationId: conversation.id, turnIndex, field: "speaker" as const },
    },
    {
      id: `bystander:${conversation.id}:${turnIndex}:text`,
      kind: "bystanderText" as const,
      label: `路人 ${turnIndex + 1}：台詞`,
      value: dialogueSourceFromRuns(parseLegacyColorMarkup(turn.text)),
      descriptor: { kind: "bystander" as const, conversationId: conversation.id, turnIndex, field: "text" as const },
    },
  ]);
}

export function characterNameEntry(characterId: string, value: string): EditableTextEntry {
  return {
    id: `character:${characterId}:name`,
    kind: "characterName",
    label: "角色名稱",
    value,
    descriptor: { kind: "character", characterId },
  };
}

export function uiLabelEntry(
  source: "conversation" | "exploration",
  key: string,
  value: string,
  label: string,
): EditableTextEntry {
  return {
    id: `ui:${source}:${key}`,
    kind: "uiLabel",
    label,
    value,
    descriptor: { kind: "ui", source, key },
  };
}
