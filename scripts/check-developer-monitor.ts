import {
  inspectCharacterEncounterCandidates,
  resolveCharacterEncounter,
} from "../src/game/encounters";
import { createConversationSession, createExplorationSession, createInteraction } from "../src/game/runtime";
import {
  formatProtagonistPersonalityType,
  resolveProtagonistPersonalityType,
} from "../src/game/protagonistPersonality";
import { createInitialGameState } from "../src/game/state";
import {
  applyDeveloperStateEdit,
  createDeveloperMonitorSnapshot,
  diffDeveloperMonitorSnapshots,
  formatDeveloperChangeSummary,
  formatDeveloperStateFieldLabel,
  getDeveloperStateFields,
  prependDeveloperChanges,
} from "../src/developer-text/monitor";
import { characterDialogueSourceEntries, choiceTextEntries, conversationTextEntries, eventTextEntries, scheduleStatusTextEntries, uiLabelEntry } from "../src/developer-text/entries";
import { CharacterDialogueKeys, getAllCharacterDialogueModules, getCharacterDialogue } from "../src/content/characters/interactionRegistry";
import { CharacterSchedules } from "../src/content/characters/characterScheduleManifest.generated";
import { angryDeparturePage, resolveDepartureDialoguePage } from "../src/game/departure";
import * as conversationMenus from "../src/game/conversationMenu";
import { portraitTouchActionMetadata } from "../src/game/portraitTouch";
import { resolveConversationCommand } from "../src/game/conversation";
import { getDialogueLayoutCheckEvents } from "../src/game/encounters";
import { getEventPages } from "../src/game/eventEngine";
import { validateDeveloperTextEntries } from "../tools/developer-text-writer.mjs";
import { liveChoiceLabel, liveConversationPage } from "../src/developer-text/live";
import { locations } from "../src/game/locations";
import { CommonConversationDialogue } from "../src/content/commonDialogue";
import { initiativeChoiceDefinitions } from "../src/game/characterInitiative";
import type { ChoiceDefinition } from "../src/game/choice";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const initial = createInitialGameState({ playthroughId: "developer-monitor-check" });
const quingTownHubIds = [
  "quingTown",
  "quingTownTavernFront",
  "quingTownResidentialDistrict",
  "quingCastleFront",
] as const;
for (const locationId of quingTownHubIds) {
  const destinations = new Set(
    [...locations[locationId].travelDestinations, ...locations[locationId].venues]
      .map((destination) => destination.locationId),
  );
  for (const targetId of quingTownHubIds) {
    if (targetId !== locationId) {
      assert(destinations.has(targetId), `${locationId} must connect to ${targetId}.`);
    }
  }
}
assert(
  locations.quingTown.venues.some((destination) => destination.id === "carriage")
    && !locations.quingTown.travelDestinations.some((destination) => destination.id === "carriage"),
  "The inn-front carriage label must be in the right column.",
);
const personalityState = structuredClone(initial);
personalityState.protagonist.activityAxis = 2;
  personalityState.protagonist.coldAxis = 2;
assert(resolveProtagonistPersonalityType(personalityState) === "dom", "Active and cold axes must resolve to dom.");
personalityState.protagonist.activityAxis = -2;
assert(resolveProtagonistPersonalityType(personalityState) === "cool", "Still and cold axes must resolve to cool.");
  personalityState.protagonist.coldAxis = -2;
assert(resolveProtagonistPersonalityType(personalityState) === "gentle", "Still and warm axes must resolve to gentle.");
personalityState.protagonist.activityAxis = 2;
assert(resolveProtagonistPersonalityType(personalityState) === "bright", "Active and warm axes must resolve to bright.");
personalityState.protagonist.activityAxis = 0;
personalityState.protagonist.coldAxis = 0;
assert(resolveProtagonistPersonalityType(personalityState) === "bright", "CE13 must resolve zero axes as bright.");
assert(formatProtagonistPersonalityType("dom") === "dom（鬼畜）", "Personality labels must be readable in the monitor.");
const edited = applyDeveloperStateEdit(
  initial,
  "characters.03.parameters.affection",
  25,
);
assert(edited.gameState, "Editable character state must be accepted.");
assert(
  edited.gameState.characters["03"].parameters.affection === 25,
  "The edited value must be written to a new GameState.",
);
const editableFields = getDeveloperStateFields(initial, "03");
const allegianceField = editableFields.find((field) => field.path === "characters.03.relationship.allegiance");
assert(allegianceField?.control === "select" && allegianceField.options?.join(",") === "independent,player,rival", "Allegiance must be exposed as a three-way monitor select.");
assert(
  formatDeveloperStateFieldLabel(allegianceField!) === "所属 (characters.03.relationship.allegiance)",
  "Allegiance monitor field must use the readable 所属 label.",
);
const servantEdited = applyDeveloperStateEdit(initial, "characters.03.relationship.allegiance", "player");
assert(servantEdited.gameState?.characters["03"].relationship.allegiance === "player", "The allegiance monitor select must write the player-side value.");
assert(
  formatDeveloperStateFieldLabel(editableFields.find((field) => field.path === "protagonist.currentMp")!) === "現Mp (protagonist.currentMp)",
  "Protagonist safe-edit fields must use Japanese labels with their source paths.",
);
assert(
  formatDeveloperStateFieldLabel(editableFields.find((field) => field.path === "characters.03.parameters.development.p")!) === "P開発 (characters.03.parameters.development.p)",
  "Character development fields must use Japanese labels with their source paths.",
);
assert(
  formatDeveloperStateFieldLabel(editableFields.find((field) => field.path === "protagonist.coldAxis")!) === "冷値 (protagonist.coldAxis)",
  "The protagonist warmth axis safe-edit field must use the 冷値 label.",
);
assert(
  formatDeveloperChangeSummary(
    {
      id: 1,
      path: "characters.03.parameters.affection",
      previousValue: 0,
      nextValue: 2,
      source: "gameplay",
      turn: 0,
    },
    { "03": "マイト" },
  ) === "マイトの好感度：0 → 2",
  "Summary mode must format character values clearly.",
);
assert(
  formatDeveloperChangeSummary(
    {
      id: 3,
      path: "protagonist.coldAxis",
      previousValue: 0,
      nextValue: -1,
      source: "gameplay",
      turn: 0,
    },
    { "03": "マイト" },
  ) === "主人公の冷値：0 → -1",
  "Summary mode must call coldAxis 冷値.",
);
assert(
  formatDeveloperChangeSummary(
    {
      id: 4,
      path: "protagonist.activityAxis",
      previousValue: 0,
      nextValue: 1,
      source: "gameplay",
      turn: 0,
    },
    { "03": "マイト" },
  ) === "主人公の動値：0 → 1",
  "Summary mode must call activityAxis 動値.",
);
assert(
  formatDeveloperChangeSummary(
    {
      id: 2,
      path: "runtime.sourceLocationId",
      previousValue: "castleFront",
      nextValue: "maitHome",
      source: "gameplay",
      turn: 0,
    },
    { "03": "マイト" },
  ) === null,
  "Summary mode must hide runtime and location changes.",
);
assert(
  formatDeveloperChangeSummary(
    {
      id: 5,
      path: "characters.03.daily.commandCounts.talk:trend",
      previousValue: 0,
      nextValue: 1,
      source: "gameplay",
      turn: 0,
    },
    { "03": "マイト" },
  ) === null,
  "Summary mode must hide player-visible command counts.",
);
assert(
  formatDeveloperChangeSummary(
    {
      id: 6,
      path: "runtime.conversation.excitement",
      previousValue: 45,
      nextValue: 10,
      source: "gameplay",
      turn: 1,
    },
    { "03": "マイト" },
  ) === "盛り上がり度：45 → 10",
  "Summary mode must expose hidden conversation excitement changes.",
);
assert(
  formatDeveloperChangeSummary(
    {
      id: 7,
      path: "runtime.conversation.excitement",
      previousValue: 10,
      nextValue: null,
      source: "gameplay",
      turn: 2,
    },
    { "03": "マイト" },
  ) === null,
  "Summary mode must hide the conversation excitement reset when leaving conversation.",
);
assert(
  initial.characters["03"].parameters.affection === 0,
  "Developer edits must not mutate the previous GameState.",
);
assert(
  applyDeveloperStateEdit(initial, "world.totalTurns", 1).gameState === null,
  "Time must remain read-only.",
);
assert(
  applyDeveloperStateEdit(initial, "schemaVersion", 1).gameState === null,
  "Schema fields must remain read-only.",
);
assert(
  applyDeveloperStateEdit(initial, "protagonist.currentMp", 101).gameState === null,
  "Current MP must not exceed maximum MP.",
);

const session = createExplorationSession();
const beforeSnapshot = createDeveloperMonitorSnapshot(initial, session, []);
const afterSnapshot = createDeveloperMonitorSnapshot(edited.gameState, session, []);
const conversationSession = createConversationSession(
  createInteraction("03", "maitHome"),
  ["ちょっとおしゃべりでもする？"],
  { id: "03", name: "マイト", portraitLabel: "M" },
);
const excitedConversationSession = {
  ...conversationSession,
  conversation: { ...conversationSession.conversation, excitement: 45 },
};
const conversationSnapshot = createDeveloperMonitorSnapshot(initial, conversationSession, []);
const excitedConversationSnapshot = createDeveloperMonitorSnapshot(initial, excitedConversationSession, []);
assert(conversationSnapshot["runtime.conversation.excitement"] === 0, "Conversation monitor snapshots must expose the initial excitement value.");
assert(excitedConversationSnapshot["runtime.conversation.excitement"] === 45, "Conversation monitor snapshots must expose the current excitement value.");
let nextId = 0;
const changes = diffDeveloperMonitorSnapshots(
  beforeSnapshot,
  afterSnapshot,
  "developer",
  initial.world.totalTurns,
  () => ++nextId,
);
assert(
  changes.some((change) =>
    change.path === "characters.03.parameters.affection" &&
    change.previousValue === 0 &&
    change.nextValue === 25 &&
    change.source === "developer"),
  "Nested GameState changes must retain their full path and source.",
);
const excitementChanges = diffDeveloperMonitorSnapshots(
  conversationSnapshot,
  excitedConversationSnapshot,
  "gameplay",
  initial.world.totalTurns,
  () => ++nextId,
);
assert(
  excitementChanges.some((change) => change.path === "runtime.conversation.excitement" && change.previousValue === 0 && change.nextValue === 45),
  "Conversation excitement changes must enter the monitor history.",
);
assert(
  diffDeveloperMonitorSnapshots(
    afterSnapshot,
    afterSnapshot,
    "gameplay",
    initial.world.totalTurns,
    () => ++nextId,
  ).length === 0,
  "Identical snapshots must not create duplicate entries.",
);
assert(
  prependDeveloperChanges([], Array.from({ length: 250 }, (_, index) => ({
    id: index,
    path: `test.${index}`,
    previousValue: index,
    nextValue: index + 1,
    source: "gameplay" as const,
    turn: 0,
  }))).length === 200,
  "The change log must retain at most 200 entries.",
);

const priorityState = structuredClone(initial);
priorityState.characters["03"].relationship.rivalBarrier = true;
priorityState.characters["03"].relationship.avoidsProtagonist = true;
priorityState.characters["03"].activity.sleeping = true;
const busyMait = { dateCompanionCharacterId: "03" };
const dateWithKeith = { dateCompanionCharacterId: "04", privateInteractionCharacterId: "03" };
let diagnostics = inspectCharacterEncounterCandidates("03", priorityState, "castleFront", dateWithKeith);
assert(diagnostics.find((candidate) => candidate.selected)?.kind === "barrier", "Barrier must win all simultaneous candidates.");
assert(resolveCharacterEncounter("03", priorityState, "castleFront", dateWithKeith)?.id === diagnostics.find((candidate) => candidate.selected)?.id, "Diagnostics and runtime resolution must select the same event.");

priorityState.characters["03"].relationship.rivalBarrier = false;
diagnostics = inspectCharacterEncounterCandidates("03", priorityState, "castleFront", dateWithKeith);
assert(diagnostics.find((candidate) => candidate.selected)?.kind === "otherDate", "Other-date must win after barrier.");
diagnostics = inspectCharacterEncounterCandidates("03", priorityState, "castleFront");
assert(diagnostics.find((candidate) => candidate.selected)?.kind === "sleeping", "Sleeping must win after higher-priority candidates.");
priorityState.characters["03"].activity.sleeping = false;
diagnostics = inspectCharacterEncounterCandidates("03", priorityState, "castleFront");
assert(diagnostics.find((candidate) => candidate.selected)?.kind === "avoiding", "Avoiding must win before busy.");
priorityState.characters["03"].relationship.avoidsProtagonist = false;
diagnostics = inspectCharacterEncounterCandidates("03", priorityState, "castleFront", busyMait);
assert(diagnostics.find((candidate) => candidate.selected)?.kind === "busy", "Busy must win before first contact.");
diagnostics = inspectCharacterEncounterCandidates("03", priorityState, "castleFront", { privateInteractionCharacterId: "03" });
assert(diagnostics.find((candidate) => candidate.selected)?.kind === "firstContact", "The selected private partner must remain available.");
diagnostics = inspectCharacterEncounterCandidates("03", priorityState, "castleFront");
assert(diagnostics.find((candidate) => candidate.selected)?.kind === "firstContact", "First contact must be selected for an unacquainted character.");
priorityState.characters["03"].relationship.acquainted = true;
diagnostics = inspectCharacterEncounterCandidates("03", priorityState, "castleFront");
assert(diagnostics.find((candidate) => candidate.selected)?.kind === "conversationFallback", "Acquainted characters must fall back to ordinary conversation.");
assert(resolveCharacterEncounter("03", priorityState, "castleFront") === null, "Conversation fallback must not create an event runtime.");

const maitFixedEventState = structuredClone(initial);
maitFixedEventState.characters["03"].relationship.acquainted = true;
maitFixedEventState.characters["03"].parameters.affection = 40;
maitFixedEventState.characters["03"].eventProgress.maitFixedEvent1Completed = true;
diagnostics = inspectCharacterEncounterCandidates("03", maitFixedEventState, "quingTown");
assert(!diagnostics.some((candidate) => candidate.id === "mait-fixed-event-2"), "Deferred Mait event 2 must not be registered as an encounter candidate.");
assert(diagnostics.find((candidate) => candidate.selected)?.kind === "conversationFallback", "Mait must use ordinary conversation while fixed events are deferred.");
diagnostics = inspectCharacterEncounterCandidates("03", maitFixedEventState, "castleFront");
assert(diagnostics.find((candidate) => candidate.selected)?.kind === "conversationFallback", "Mait must use ordinary conversation outside Map004 as usual.");
maitFixedEventState.characters["03"].eventProgress.maitFixedEvent1Completed = false;
maitFixedEventState.characters["03"].parameters.affection = 15;
diagnostics = inspectCharacterEncounterCandidates("03", maitFixedEventState, "quingTown");
assert(!diagnostics.some((candidate) => candidate.id === "mait-fixed-event-1"), "Deferred Mait event 1 must not be registered as an encounter candidate.");
assert(diagnostics.find((candidate) => candidate.selected)?.kind === "conversationFallback", "Mait event thresholds must not interrupt ordinary conversation before the fixed-event phase.");

console.log("Developer monitor validation passed.");

const developerVisibleEventEntries = getDialogueLayoutCheckEvents().flatMap((event) =>
  Object.values(event.nodes).flatMap((node) => {
    const pages = getEventPages(node);
    return pages.length === 0
      ? eventTextEntries(event, node, 0, null, node.choices ?? [], "主人公")
      : pages.flatMap((page, pageIndex) =>
      eventTextEntries(event, node, pageIndex, page, pageIndex === pages.length - 1 ? node.choices ?? [] : [], "主人公"),
      );
  }),
);
for (const dialogueModule of getAllCharacterDialogueModules()) {
  assert(
    CharacterDialogueKeys.every((dialogueKey) => dialogueModule[dialogueKey] !== undefined),
    `Character ${dialogueModule.CharacterId} must implement every shared DialogueKey export.`,
  );
}
const developerVisibleConversationEntries = [
  ...getAllCharacterDialogueModules().flatMap((dialogueModule) => [
    characterDialogueSourceEntries(dialogueModule.ConversationDialogue, `${dialogueModule.CharacterId} 共通會話`),
    characterDialogueSourceEntries(dialogueModule.GreetingDialogue, `${dialogueModule.CharacterId} 挨拶`),
    characterDialogueSourceEntries(dialogueModule.DepartureDialogue, `${dialogueModule.CharacterId} 別れ`),
  ]),
  ...(["otherDestination", "returnHome", "goOut", "sleep", "farewell", "retainAccepted", "retainRefused", "extensionEnded"] as const)
    .flatMap((key) => conversationTextEntries([resolveDepartureDialoguePage(getCharacterDialogue("03", "DepartureDialogue")!, key)], "主人公")),
  ...(["otherDestination", "returnHome", "goOut", "work", "sleep", "farewell", "retainAccepted", "retainRefused", "extensionEnded"] as const)
    .flatMap((key) => conversationTextEntries([resolveDepartureDialoguePage(getCharacterDialogue("04", "DepartureDialogue")!, key)], "主人公")),
].flat();
const expectedDepartureText = {
  "03": {
    otherDestination: "あっ、僕、そろそろ行かないと。",
    returnHome: "あっ、僕、そろそろ帰らないと。",
    goOut: "あっ、僕、そろそろ出かけないと。",
    sleep: "ふわ～ぁ……眠い。\n僕、もう寝たい。",
    farewell: "じゃ、また。",
    retainAccepted: "そう？　ま、そこまで言うなら……。",
    retainRefused: "えー、やだ。また今度にしようよ。",
    extensionEnded: "あ、もうこんな時間。\nまた今度話そう。",
  },
  "04": {
    otherDestination: "すみません。行くところがありますので、\nこれで失礼します。",
    returnHome: "もうこんな時間……！\nそろそろ帰らなければいけませんので、\nこれで失礼します。",
    goOut: "すみません。そろそろ出かけますので\nこれで失礼します。",
    work: "これから仕事ですので\n失礼します。",
    sleep: "もうこんな時間……！\nあの、僕はもう寝ますので、そろそろ……。",
    farewell: "それじゃあ、また。",
    retainAccepted: "うーん、それならいいですが……。",
    retainRefused: "いいえ、それはダメです。",
    extensionEnded: "そろそろ時間ですよ？\n今度こそ失礼します。",
  },
} as const;
for (const [characterId, expectedByKey] of Object.entries(expectedDepartureText)) {
  const departureDialogue = getCharacterDialogue(characterId, "DepartureDialogue")!;
  for (const [key, expected] of Object.entries(expectedByKey)) {
    const actual = resolveDepartureDialoguePage(
      departureDialogue,
      key as Parameters<typeof resolveDepartureDialoguePage>[1],
    ).lines.map((line) => line.map((run) => run.text).join("")).join("\n");
    assert(actual === expected, `${characterId} departure dialogue ${key} must match CE60–63.`);
  }
}
let missingDepartureReasonRejected = false;
try {
  resolveDepartureDialoguePage(getCharacterDialogue("03", "DepartureDialogue")!, "school");
} catch {
  missingDepartureReasonRejected = true;
}
assert(
  missingDepartureReasonRejected,
  "Missing departure reasons must not silently fall back to otherDestination.",
);
const workDepartureDialogue = getCharacterDialogue("04", "DepartureDialogue")!;
const keithLeavingEntries = conversationTextEntries(
  [resolveDepartureDialoguePage(workDepartureDialogue, "work")],
  "主人公",
);
assert(keithLeavingEntries.length === 1, "Keith's leaving-for-work page must register one writable dialogue source.");
assert(
  keithLeavingEntries[0].value === resolveDepartureDialoguePage(workDepartureDialogue, "work")
    .lines.flatMap((line) => line.map((run) => run.text)).join("\n"),
  "Keith's visible departure lines must be exposed from the current formal source without a hard-coded text copy.",
);
assert(
  keithLeavingEntries[0].descriptor.kind === "conversation"
    && keithLeavingEntries[0].descriptor.exportName === "DepartureDialogue"
    && keithLeavingEntries[0].descriptor.path.join(".") === "leaving.work",
  "Keith's departure editor entry must target its stable formal source path.",
);
const liveKeithLeavingPage = liveConversationPage(
  resolveDepartureDialoguePage(workDepartureDialogue, "work"),
  keithLeavingEntries,
  { [keithLeavingEntries[0].id]: "保存後の一行目。\n保存後の二行目。" },
  "主人公",
  { timeGreeting: "こんにちは", locationName: "食堂" },
);
assert(
  liveKeithLeavingPage.lines.map((line) => line.map((run) => run.text).join("")).join("\n")
    === "保存後の一行目。\n保存後の二行目。",
  "A successful developer-text save must update the current conversation page without rebuilding its runtime.",
);
const initiativePageSource = {
  kind: "commonDialogue" as const,
  exportName: "CommonConversationDialogue",
  path: ["initiative", "prompts", "topic"],
  lines: ["主動話題の原文。"],
};
const initiativePage = {
  lines: [[{ text: "主動話題の原文。" }]],
  developerTextSources: [initiativePageSource],
};
const initiativePageEntry = {
  id: "conversation:common:CommonConversationDialogue:initiative.prompts.topic",
  kind: "conversationText" as const,
  label: "主動話題",
  value: "主動話題の原文。",
  descriptor: {
    kind: "conversation" as const,
    source: "common" as const,
    field: "pageText" as const,
    exportName: "CommonConversationDialogue",
    path: ["initiative", "prompts", "topic"],
  },
};
const initiativeChoiceEntries = choiceTextEntries(
  [
    { id: "initiative-reply-0", label: "選項一" },
    { id: "initiative-reply-1", label: "選項二\n選項二の二行目" },
  ],
  "conversation:initiative:topic",
  (_choice, index) => ({
    kind: "conversation",
    source: "common",
    field: "choice",
    exportName: "CommonConversationDialogue",
    path: ["initiative", "choices", "topic", index],
  }),
);
const initiativePageEntries = [initiativePageEntry, ...initiativeChoiceEntries];
assert(
  initiativeChoiceEntries.length === 2
    && initiativeChoiceEntries[0].value === "選項一"
    && initiativeChoiceEntries[1].value === "選項二\n選項二の二行目",
  "Every game choice must use one shared editor entry; an authored line break must remain inside its choice.",
);
assert(
  initiativeChoiceEntries.every((entry, index) => entry.kind === "choice"
    && entry.descriptor.kind === "conversation"
    && entry.descriptor.field === "choice"
    && entry.descriptor.path.at(-1) === index),
  "Initiative choices must use the shared choice skeleton and target one formal source each.",
);
assert(
  liveChoiceLabel(
    { [initiativeChoiceEntries[1].id]: "選項二の一行目\n選項二の二行目" },
    initiativeChoiceEntries[1].id,
    "選項二",
    "主人公",
  ) === "選項二の一行目\n選項二の二行目",
  "An authored line break must render inside one choice without changing the number of choices.",
);
const liveInitiativePage = liveConversationPage(
  initiativePage,
  initiativePageEntries,
  { [initiativePageEntry.id]: "覆寫後的主動話題。" },
  "主人公",
  { timeGreeting: "こんにちは", locationName: "宿屋前" },
);
assert(
  liveInitiativePage.lines.map((line) => line.map((run) => run.text).join("")).join("\n") === "覆寫後的主動話題。",
  "Initiative choice labels must never be rebuilt into the dialogue page during a live text override.",
);
const keithConversationResult = resolveConversationCommand(
  createInitialGameState({ playthroughId: "developer-conversation-source-check" }),
  "04",
  "compliment:cute",
  getCharacterDialogue("04", "ConversationDialogue")!,
  { random: { nextIntInclusive: (_minimum, maximum) => maximum } },
);
assert(
  conversationTextEntries(keithConversationResult.pages, "主人公").length > 0,
  "A shared Keith conversation command result must automatically register its formal source.",
);
const conversationSourceIds = developerVisibleConversationEntries.map((entry) => entry.id);
const duplicateConversationSourceIds = conversationSourceIds.filter((id, index) => conversationSourceIds.indexOf(id) !== index);
assert(
  duplicateConversationSourceIds.length === 0,
  `Declarative conversation source IDs must be unique: ${duplicateConversationSourceIds.join(", ")}`,
);
const developerVisibleScheduleEntries = Object.values(CharacterSchedules).flatMap(scheduleStatusTextEntries);
const maitDeskStatus = developerVisibleScheduleEntries.find(
  (entry) => entry.id === "presence-status:03:character.03.presence.atDesk",
);
assert(
  Boolean(maitDeskStatus?.value.trim())
    && maitDeskStatus.descriptor.kind === "scheduleStatus",
  "Schedule presence descriptions must be exposed through a writable developer-text source.",
);
const scheduleSourceIds = developerVisibleScheduleEntries.map((entry) => entry.id);
assert(
  new Set(scheduleSourceIds).size === scheduleSourceIds.length,
  "Schedule presence description source IDs must be unique.",
);
const initiativeChoiceGroups = Object.keys(CommonConversationDialogue.initiative.choices) as Array<keyof typeof CommonConversationDialogue.initiative.choices>;
const developerVisibleInitiativeChoiceEntries = initiativeChoiceGroups.flatMap((group) => choiceTextEntries(
  initiativeChoiceDefinitions(group),
  `conversation:initiative:${group}`,
  (_choice, index) => ({
    kind: "conversation",
    source: "common",
    field: "choice",
    exportName: "CommonConversationDialogue",
    path: ["initiative", "choices", group, index],
  }),
));
const loveTypeChoiceEntries = developerVisibleInitiativeChoiceEntries.filter((entry) => entry.id.startsWith("choice:conversation:initiative:loveType:"));
assert(
  loveTypeChoiceEntries.length === 6
    && loveTypeChoiceEntries.map((entry) => entry.value.split("\n").length).join(",") === "2,2,2,1,1,2",
  "The six love-type choices must remain six shared choice fields while preserving their internal line breaks.",
);
const developerVisibleEntries = [
  ...developerVisibleEventEntries,
  ...developerVisibleConversationEntries,
  ...developerVisibleScheduleEntries,
  ...developerVisibleInitiativeChoiceEntries,
  ...conversationTextEntries([angryDeparturePage("03", 2)], "主人公"),
  ...Object.entries(conversationMenus).flatMap(([group, value]) => Array.isArray(value)
    ? choiceTextEntries(
        value as ChoiceDefinition[],
        `conversation:${group}`,
        (choice) => ({ kind: "ui", source: "conversation", key: `conversation.${choice.id}` }),
      )
    : []),
  ...Object.entries(portraitTouchActionMetadata).map(([id, command]) =>
    uiLabelEntry("conversation", `conversation.${id}`, command.label, id)),
];
await validateDeveloperTextEntries(developerVisibleEntries);
console.log(`Developer text source validation passed for ${developerVisibleEntries.length} entry(s).`);
