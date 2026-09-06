import { getEventPages, type EventChoice, type EventDefinition, type EventNode, type EventPage } from "../game/eventEngine";
import { dialogueSourceFromRuns, parseLegacyColorMarkup, type CharacterDialogueSourceOwner, type DialoguePageContent, type DialogueSourcePathPart } from "../game/dialogue";
import type { BystanderConversation, LocationDefinition } from "../game/locations";
import type { CharacterScheduleDefinition } from "../game/schedule";
import type { EditableTextEntry } from "./types";
import { DEFAULT_PROTAGONIST_NAME } from "../config/gameDefaults";
import { characterCatalog } from "../game/characterCatalog";

function eventBase(event: EventDefinition, node: EventNode, pageIndex: number) {
  return {
    eventId: event.id,
    nodeId: node.id,
    pageIndex,
    ...(event.developerTextSource?.kind === "characterDialogue"
      ? {
          sourceCharacterId: event.developerTextSource.characterId,
          ...(event.developerTextSource.choiceSource ? { sourceChoiceGroup: event.developerTextSource.choiceSource } : {}),
          ...(event.developerTextSource.eventRootKind && event.developerTextSource.eventRootName
            ? {
                sourceCharacterEventId: event.developerTextSource.characterId,
                sourceEventRootKind: event.developerTextSource.eventRootKind,
                sourceEventRootName: event.developerTextSource.eventRootName,
              }
            : {}),
        }
      : event.developerTextSource?.kind === "characterEvent"
        ? {
            sourceCharacterEventId: event.developerTextSource.characterId,
            sourceEventRootKind: event.developerTextSource.rootKind,
            sourceEventRootName: event.developerTextSource.rootName,
          }
      : {}),
  };
}

function sourceTextForPage(page: EventPage, eventId: string, protagonistName: string) {
  const value = page.lines
    .map((line) => exposeOpeningVariables(dialogueSourceFromRuns(line), eventId, protagonistName))
    .join("\n");
  return eventId === "mait-reverse-pickup"
    ? value.replace(/^……ん？　あ、.*。/u, "……ん？　あ、\\var[greeting]。")
    : value;
}

function isGeneratedCharacterEvent(event: EventDefinition) {
  return event.developerTextSource?.kind === "characterDialogue";
}

function hasCharacterTextSource(event: EventDefinition) {
  return event.developerTextSource?.kind === "characterDialogue"
    || event.developerTextSource?.kind === "characterEvent";
}

function exposeOpeningVariables(value: string, _eventId: string, protagonistName: string) {
  if (!protagonistName) return value;
  return value.split(protagonistName).join("\\var[protagonistName]");
}

function editableRunSource(eventId: string, value: string) {
  if (eventId === "mait-rival-barrier") {
    return value.replace(/^(?:マイト|この人)(に接触できない。)$/u, "\\var[targetName]$1");
  }
  if (eventId === "mait-fixed-event-2") return value.replaceAll("キース兄さん", "\\var[mentorTitle]");
  return value;
}

function runEntries(
  base: ReturnType<typeof eventBase>,
  page: EventPage,
  labelPrefix: string,
  pageText?: string,
): EditableTextEntry[] {
  return page.lines.flatMap((line, lineIndex) => line.map((run, runIndex) => ({
    id: `event:${base.eventId}:${base.nodeId}:${base.pageIndex}:run:${lineIndex}:${runIndex}`,
    kind: "eventText" as const,
    label: `${labelPrefix} ${lineIndex + 1}-${runIndex + 1}`,
    value: editableRunSource(base.eventId, run.text),
    descriptor: { kind: "event" as const, ...base, field: "runText" as const, lineIndex, runIndex, ...(pageText ? { pageText } : {}) },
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
  // EventDialogue is the single registration boundary for story, interaction,
  // and future event dialogue. Do not gate this by an event ID whitelist: a
  // newly added event must appear in the developer editor automatically.
  if (!page) return [];
  const base = eventBase(event, node, pageIndex);
  const sourceLine = node.lines?.[pageIndex];
  const entries: EditableTextEntry[] = [];
  const nodePages = getEventPages(node);
  if (page.speaker) {
    const profileSpeakerCharacterId = page.portrait
      && "kind" in page.portrait
      && page.portrait.kind === "characterExpression"
      && characterCatalog[page.portrait.characterId]?.name === page.speaker
      ? page.portrait.characterId
      : null;
    entries.push({
      id: `event:${event.id}:${node.id}:${pageIndex}:speaker`,
      kind: "eventSpeaker",
      label: "話者",
      value: page.speaker,
      descriptor: profileSpeakerCharacterId
        ? { kind: "character", characterId: profileSpeakerCharacterId }
        : {
            kind: "event",
            ...base,
            field: "speaker",
            ...(hasCharacterTextSource(event)
              ? { pageText: sourceTextForPage(page, event.id, protagonistName) }
              : {}),
          },
    });
  }
  if (page.developerTextSources?.length) {
    entries.push(...conversationTextEntries([page], protagonistName));
  } else if (nodePages.length > 0 && isGeneratedCharacterEvent(event)) {
    entries.push({
      id: `event:${event.id}:${node.id}:${pageIndex}:pageText`,
      kind: "eventText",
      label: "台詞",
      value: sourceTextForPage(page, event.id, protagonistName),
      descriptor: { kind: "event" as const, ...base, field: "pageText" as const },
    });
  } else if (sourceLine && !sourceLine.runs) {
    entries.push({
      id: `event:${event.id}:${node.id}:${pageIndex}:text`,
      kind: "eventText",
      label: "台詞",
      value: sourceTextForPage(page, event.id, protagonistName),
      descriptor: { kind: "event", ...base, field: "lineText" },
    });
  } else {
    entries.push(...runEntries(base, page, "台詞", hasCharacterTextSource(event) ? sourceTextForPage(page, event.id, protagonistName) : undefined));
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

export function presenceStatusTextEntry(
  characterId: string,
  statusKey: string,
  value: string,
): EditableTextEntry {
  return {
    id: `presence-status:${characterId}:${statusKey}`,
    kind: "presenceStatus",
    label: `角色狀態：${statusKey}`,
    value,
    descriptor: { kind: "scheduleStatus", characterId, statusKey },
  };
}

/** Build-time audit entries for every declarative schedule status string. */
export function scheduleStatusTextEntries(
  definition: CharacterScheduleDefinition,
): EditableTextEntry[] {
  const statuses = [
    ...Object.values(definition.base).map((slot) => slot?.status),
    ...(definition.overrides ?? []).flatMap((override) =>
      Object.values(override.slots).map((slot) => slot?.status)
    ),
  ];
  const byKey = new Map(
    statuses
      .filter((status) => status !== undefined)
      .map((status) => [status.key, status]),
  );
  return [...byKey.values()].map((status) =>
    presenceStatusTextEntry(definition.characterId, status.key, status.japanese)
  );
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

export function conversationTextEntries(
  pages: readonly DialoguePageContent[],
  protagonistName: string,
): EditableTextEntry[] {
  const effectiveProtagonistName = protagonistName || DEFAULT_PROTAGONIST_NAME;
  return pages.flatMap((page, pageIndex) => (page.developerTextSources ?? []).map((source, sourceIndex) => ({
    id: `conversation:${source.kind === "characterDialogue" ? source.characterId : "common"}:${source.exportName}:${source.path.join(".")}`,
    kind: "conversationText" as const,
    label: source.label ?? `会話台詞（第 ${pageIndex + 1} 頁・${sourceIndex + 1}）`,
    value: source.lines
      .join("\n")
      .split("{{protagonist}}").join("\\var[protagonistName]")
      .split(effectiveProtagonistName).join("\\var[protagonistName]")
      .split("{{target}}").join("\\var[targetName]")
      .split("{{timeGreeting}}").join("\\var[timeGreeting]")
      .split("{{locationName}}").join("\\var[locationName]"),
    descriptor: {
      kind: "conversation" as const,
      ...(source.kind === "characterDialogue"
        ? { source: "character" as const, characterId: source.characterId }
        : { source: "common" as const }),
      field: "pageText" as const,
      exportName: source.exportName,
      path: [...source.path],
    },
  })));
}

/** Build-time audit entries for every declarative character dialogue array. */
export function characterDialogueSourceEntries(
  root: object & { developerTextOwner: CharacterDialogueSourceOwner },
  labelPrefix: string,
): EditableTextEntry[] {
  const entries: EditableTextEntry[] = [];
  const seen = new Set<unknown>();
  const visit = (value: unknown, path: DialogueSourcePathPart[]) => {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    if (Array.isArray(value) && value.length > 0 && value.every((entry) => typeof entry === "string")) {
      const lines = value as string[];
      entries.push({
        id: `conversation:${root.developerTextOwner.characterId}:${root.developerTextOwner.exportName}:${path.join(".")}`,
        kind: "conversationText",
        label: `${labelPrefix}：${path.join(".")}`,
        value: lines.join("\n")
          .split("{{protagonist}}").join("\\var[protagonistName]")
          .split("{{timeGreeting}}").join("\\var[timeGreeting]")
          .split("{{locationName}}").join("\\var[locationName]"),
        descriptor: {
          kind: "conversation",
          source: "character",
          characterId: root.developerTextOwner.characterId,
          field: "pageText",
          exportName: root.developerTextOwner.exportName,
          path: [...path],
        },
      });
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((child, index) => visit(child, [...path, index]));
      return;
    }
    Object.entries(value).forEach(([key, child]) => {
      if (key !== "developerTextOwner") visit(child, [...path, key]);
    });
  };
  visit(root, []);
  return entries;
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
