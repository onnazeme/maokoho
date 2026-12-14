import assert from "node:assert/strict";
import { advanceEvent, applyEventEffects, chooseEventChoice, getCurrentEventPage, getCurrentEventPortrait, startEvent } from "../src/game/eventEngine";
import { commonOutdoorDateAdmissionId, dateAdmissionEventId, dateAdmissionRequired, getDateAdmissionEvent } from "../src/game/dateAdmissions";
import { interactionLocationName, resolveInteractionScene } from "../src/game/interactionPositions";
import { resolveCharacterEncounter } from "../src/game/encounters";
import { dateThirdPersonEventId, getDateThirdPersonEvent } from "../src/game/dateThirdPersonFlow";
import { advanceDateAwareConversation, advanceDateInteractionTurns, beginDateEnding, canInviteDate, finishDateCompanionConversation, finishDateWorldAction, queueDateStart } from "../src/game/dateConversationFlow";
import { resolveAtmosphere } from "../src/game/atmosphere";
import { beginDateSecludedTalk, dateSeclusionEntry, directDateTalkInteraction, finishDateTalkPosition, resolveDateTalkPositionChoices } from "../src/game/dateTalkPositions";
import { setProtagonistName } from "../src/game/openingFlow";
import { validateDialoguePage } from "../src/game/dialogue";
import { characterIds } from "../src/game/characterCatalog";
import { conversationTextEntries } from "../src/developer-text/entries";
import { liveConversationPage } from "../src/developer-text/live";
import { travelToLocation, spendMagicMp, teleportToDestination, waitWorldTurns } from "../src/game/explorationRules";
import {
  advanceConversationSession,
  createConversationSessionWithin,
  createExplorationSession,
  createDateSession,
  createInteraction,
  createPrivateInteractionSession,
  endDateSession,
  endPrivateInteractionSession,
  getSaveEligibilityContext,
  openSaveLoadSession,
} from "../src/game/runtime";
import { canSave } from "../src/game/saveStore";
import { advanceWorldTurns, createInitialGameState, GAME_STATE_SCHEMA_VERSION } from "../src/game/state";
import { migrateGameState } from "../src/game/stateMigration";
import { isGameState } from "../src/game/stateValidation";
import { WorldPresence } from "../src/game/worldPresence";
import { locations } from "../src/game/locations";
import { teleportUnlockableLocationIds } from "../src/game/teleportTargets";
import {
  resolveTeleportAvailability,
  resolveTeleportCategories,
  teleportDestinationDefinitions,
} from "../src/game/teleportTargets";
import {
  clearEliminatedSearchCandidates,
  canOpenCharacterSearch,
  recordSearchCandidate,
  resolveCharacterIdByName,
  resolveCharacterSearch,
  resolveSearchCandidates,
} from "../src/game/searching";

const initial = createInitialGameState();
const thirdPersonContext = {
  ...createInteraction("04", "quingTownGate", ["03"], "2"),
  secondaryPortraitVariants: { "03": "0" },
};
const maitDate = createDateSession(createInteraction("03", "quingTownGate", [], "0"), 60);
assert.ok(maitDate.date);
for (const repeat of [false, true]) {
  const id = dateThirdPersonEventId(initial, {
    ...maitDate, date: { ...maitDate.date, reactedToThirdPersonContact: repeat },
  }, "04");
  assert.ok(id);
  const event = getDateThirdPersonEvent(id, initial);
  assert.ok(event);
  const started = startEvent(event, initial, thirdPersonContext);
  assert.ok(started.runtime);
  assert.equal(getCurrentEventPage(event, started.runtime)?.speaker, "？？？");
  assert.deepEqual(getCurrentEventPage(event, started.runtime)?.lines.map(line => line.map(run => run.text).join("")), [""]);
  assert.match(getCurrentEventPortrait(event, started.runtime)?.imageUrl ?? "", /04\/portraits\/2\/0_/);
  const pickup = chooseEventChoice(event, started.runtime, started.gameState, "date-third-pickup");
  assert.ok(pickup.runtime);
  if (!repeat) {
    assert.equal(getCurrentEventPage(event, pickup.runtime)?.speaker, "マイト");
    assert.match(getCurrentEventPortrait(event, pickup.runtime)?.imageUrl ?? "", /03\/portraits\/0\/2_/);
    continue;
  }
  assert.equal(getCurrentEventPage(event, pickup.runtime)?.speaker, "");
  assert.equal(getCurrentEventPortrait(event, pickup.runtime), null);
  const retained = chooseEventChoice(event, pickup.runtime, pickup.gameState, "date-third-retain");
  assert.ok(retained.runtime);
  assert.equal(getCurrentEventPage(event, retained.runtime)?.speaker, "");
  assert.equal(getCurrentEventPortrait(event, retained.runtime), null);
  const result = advanceEvent(event, retained.runtime, retained.gameState);
  assert.ok(result.runtime);
  assert.equal(getCurrentEventPage(event, result.runtime)?.speaker, "");
  assert.equal(getCurrentEventPortrait(event, result.runtime), null);
}
const avoidingKeith = structuredClone(initial);
Object.assign(avoidingKeith.characters["04"].relationship, { acquainted: true, avoidsProtagonist: true });
const avoidingEvent = getDateThirdPersonEvent(dateThirdPersonEventId(avoidingKeith, maitDate, "04")!, avoidingKeith)!;
const avoidingStart = startEvent(avoidingEvent, avoidingKeith, thirdPersonContext);
assert.ok(avoidingStart.runtime);
assert.equal(getCurrentEventPage(avoidingEvent, avoidingStart.runtime)?.lines[0][0].text, "…………。");
assert.match(getCurrentEventPortrait(avoidingEvent, avoidingStart.runtime)?.imageUrl ?? "", /04\/portraits\/2\/2_/);

const roomPosition = {
  id: "keith-room", locationId: "keithHouse", position: { x: 0, y: 0 },
  roomOwnerCharacterId: "04", privateSpace: true, atHome: true,
};
assert.equal(interactionLocationName(avoidingKeith, "keithHouse", roomPosition), "キースの部屋");
assert.equal(interactionLocationName(avoidingKeith, "keithHouse", roomPosition, "\\var[targetName]の部屋"), "キースの部屋");
assert.equal(interactionLocationName(initial, "keithHouse", roomPosition, "\\var[targetName]の部屋"),
  interactionLocationName(initial, "keithHouse"));
const renamed = setProtagonistName(initial, "リナ");
assert.equal(renamed.characters["04"].protagonistAddress, "リナさん");
assert.equal(renamed.characters["16"].protagonistAddress, "おねえちゃん");
const customBeforeRename = structuredClone(initial);
customBeforeRename.characters["04"].protagonistAddress = "ご主人様";
assert.equal(setProtagonistName(customBeforeRename, "リナ").characters["04"].protagonistAddress, "ご主人様");
const addressGroups = {
  "さん": [3, 4, 6, 8, 10, 11, 12, 14, 17, 18, 20, 21, 23, 24, 26, 29, 30, 31, 34, 38, 39, 41, 43],
  "": [5, 7, 13, 15, 22, 27, 28, 36, 37, 45],
  "様": [9],
  "おねえちゃん": [16, 40],
  "くん": [19, 25, 32, 33, 46],
  "おねえさん": [35, 42],
  "先生": [44],
};
assert.equal(characterIds.length, 44);
for (const [suffix, actorIds] of Object.entries(addressGroups)) {
  for (const actorId of actorIds) {
    const characterId = String(actorId).padStart(2, "0");
    const expected = suffix.startsWith("おねえ") ? suffix : `${initial.protagonist.name}${suffix}`;
    assert.equal(initial.characters[characterId].protagonistAddress, expected, `CE1 Actor ${actorId}`);
  }
}
assert.equal(initial.protagonist.totalMpSpent, 0);
assert.deepEqual(initial.world.unlockedTeleportTargetIds, []);
assert.deepEqual(initial.world.searchCandidateCharacterIds, [null, null, null, null]);
assert.equal(teleportUnlockableLocationIds.length, 22);
assert.equal(new Set(teleportUnlockableLocationIds).size, 22);
for (const locationId of teleportUnlockableLocationIds) assert.ok(locations[locationId]);
assert.equal("datingProtagonist" in initial.characters["03"].activity, false);
assert.equal("inPrivateInteraction" in initial.characters["03"].activity, false);

const magic = spendMagicMp(initial, "search", 1).gameState;
assert.equal(magic.protagonist.currentMp, 99);
assert.equal(magic.protagonist.totalMpSpent, 1);
const eventMagic = applyEventEffects(magic, [{ type: "spendMp", amount: 4 }]);
assert.equal(eventMagic.protagonist.currentMp, 95);
assert.equal(eventMagic.protagonist.totalMpSpent, 5);

const firstVisit = travelToLocation(initial, "quingTown").gameState;
assert.deepEqual(firstVisit.world.unlockedTeleportTargetIds, ["quingTown"]);
const repeatedVisit = travelToLocation(firstVisit, "quingTown").gameState;
assert.deepEqual(repeatedVisit.world.unlockedTeleportTargetIds, ["quingTown"]);

const legacy = structuredClone(initial) as unknown as {
  schemaVersion: number;
  protagonist: { totalMpSpent?: number };
  world: { locationId: string; unlockedTeleportTargetIds?: string[] };
  characters: Record<string, { activity: Record<string, boolean>; protagonistAddress?: string }>;
};
legacy.schemaVersion = 17;
legacy.world.locationId = "quingTown";
delete legacy.protagonist.totalMpSpent;
delete legacy.world.unlockedTeleportTargetIds;
legacy.characters["03"].activity.datingProtagonist = true;
legacy.characters["03"].activity.inPrivateInteraction = true;
delete legacy.characters["04"].protagonistAddress;
const migrated = migrateGameState(legacy);
assert.equal(migrated.schemaVersion, GAME_STATE_SCHEMA_VERSION);
assert.equal(migrated.characters["04"].protagonistAddress, `${migrated.protagonist.name}さん`);
assert.equal(migrated.protagonist.totalMpSpent, 0);
assert.deepEqual(migrated.world.unlockedTeleportTargetIds, ["quingTown"]);
assert.equal("datingProtagonist" in migrated.characters["03"].activity, false);
assert.equal("inPrivateInteraction" in migrated.characters["03"].activity, false);
assert.deepEqual(migrated.world.searchCandidateCharacterIds, [null, null, null, null]);
assert.equal(isGameState({
  ...migrated,
  world: { ...migrated.world, unlockedTeleportTargetIds: ["not-a-target"] },
}), false);

const companion = createInteraction("04", "quingTown", [], "1");
const date = createDateSession(companion, 48, "18-21");
for (const id of ["03", "04"]) {
  const home = id === "03" ? "maitHome" : "keithHouse";
  const endingState = structuredClone(initial);
  endingState.protagonist.name = "テスト";
  endingState.world.locationId = home;
  const started = createDateSession(createInteraction(id, home), 48);
  assert.ok(started.date);
  for (const [heat, expected] of [[0, id === "03" ? [2] : [2, 2]], [5, id === "03" ? [1, 0] : [1, 0, 0]],
    [10, [1, 1]], [15, id === "03" ? [1, 1] : [1, 1, 1]]] as const) {
    const ending = beginDateEnding(endingState, {
      ...started, date: { ...started.date, heat, leftHomeArea: true },
    }, true).session;
    assert.equal(ending.mode, "conversation");
    if (ending.mode !== "conversation") throw new Error("Expected date ending pages");
    const pages = ending.conversation.pages;
    assert.deepEqual(pages.map(page => page.portraitExpression), expected);
    if (id === "03" && (heat === 5 || heat === 10)) {
      const lines = pages.flatMap(page => page.lines.map(line => line.map(run => run.text).join("")));
      assert.ok(lines.some(line => line.includes("僕はこれで")));
      assert.ok(lines.every(line => !line.includes("テスト") && !line.includes("{{firstPerson}}")));
    }
  }
}
const hiddenTeleportState = structuredClone(initial);
hiddenTeleportState.world.locationId = "quingTown";
hiddenTeleportState.characters["04"].knowledge.knowsProtagonistMagic = true;
const allowedContext = { dateCompanionCharacterId: "04" };
assert.equal(resolveTeleportAvailability(hiddenTeleportState, allowedContext).allowed, true);
assert.ok(!resolveTeleportCategories(hiddenTeleportState, allowedContext).flatMap(category => category.destinations).some(target => target.id === "quickTraining"));
const solo = createExplorationSession();
assert.equal(dateSeclusionEntry(hiddenTeleportState, solo), null);
assert.equal(dateSeclusionEntry({ ...hiddenTeleportState, world: { ...hiddenTeleportState.world, locationId: "keithHouse" } }, date), null);
const seclusion = dateSeclusionEntry(hiddenTeleportState, date);
assert.ok(seclusion?.pointId && date.date);
const fixedRandom = { nextIntInclusive: (min: number) => min };
assert.equal(dateAdmissionRequired(hiddenTeleportState, "04", seclusion.admissionId, fixedRandom), true);
const refusedEvent = getDateAdmissionEvent(dateAdmissionEventId(seclusion.admissionId, "04"), hiddenTeleportState);
assert.ok(refusedEvent);
let refusal = startEvent(refusedEvent, hiddenTeleportState, companion);
while (refusal.runtime && refusal.runtime.lineIndex < (refusedEvent.nodes.refused.pages?.length ?? 0) - 1)
  refusal = advanceEvent(refusedEvent, refusal.runtime, refusal.gameState);
assert.ok(refusal.runtime);
const declined = chooseEventChoice(refusedEvent, refusal.runtime, refusal.gameState, "date-admission-acknowledge");
assert.equal(declined.endReason, "declined");
assert.deepEqual(declined.gameState, hiddenTeleportState);
const charmed = chooseEventChoice(refusedEvent, refusal.runtime, refusal.gameState, "date-admission-charm");
assert.ok(charmed.runtime);
assert.equal(getCurrentEventPage(refusedEvent, charmed.runtime)?.lines[0][0].text, "あ…………。");
assert.equal(charmed.gameState.protagonist.currentMp, 50);
assert.equal(charmed.gameState.world.totalTurns, hiddenTeleportState.world.totalTurns);
assert.equal(dateAdmissionRequired(charmed.gameState, "04", seclusion.admissionId, fixedRandom), false);
const hidden = beginDateSecludedTalk(charmed.gameState, date, seclusion.pointId, hiddenTeleportState);
assert.equal(hidden.gameState.world.locationPrivacy, "secluded");
assert.equal(hidden.session.date?.companion.position?.isolation, "secluded");
assert.deepEqual(resolveInteractionScene(hidden.gameState, "quingTown", {}, hidden.session.date?.companion.position).slots, [null, null, null]);
assert.match(interactionLocationName(hidden.gameState, "quingTown", hidden.session.date?.companion.position), /宿屋前 物陰$/);
const returned = finishDateTalkPosition(hidden.gameState, hidden.session);
assert.equal(returned.gameState.world.locationPrivacy, "public");
assert.equal(returned.session.date?.talkPosition, undefined);
const tavern = {...charmed.gameState, world: {...charmed.gameState.world, locationId: "quingTownTavern"}};
const warehouse = dateSeclusionEntry(tavern, date);
assert.equal(warehouse?.destinationId, "quingTownTavernWarehouse");
const warehouseState = travelToLocation(tavern, warehouse.destinationId, "04", fixedRandom).gameState;
const warehousePoint = resolveDateTalkPositionChoices(warehouseState, date)[0];
assert.ok(warehousePoint);
const warehouseTalk = beginDateSecludedTalk(warehouseState, date, warehousePoint.id, tavern);
assert.equal(interactionLocationName(warehouseTalk.gameState, warehouse.destinationId, warehouseTalk.session.date?.companion.position), "クイング町 酒場 倉庫");
assert.equal(finishDateTalkPosition(warehouseTalk.gameState, warehouseTalk.session).gameState.world.locationId, "quingTownTavern");
const publicGate = { ...hiddenTeleportState, world: { ...hiddenTeleportState.world, locationId: "quingTownGate", atmosphere: "romantic" as const } };
const fallback = dateSeclusionEntry(publicGate, date);
assert.equal(fallback?.admissionId, commonOutdoorDateAdmissionId);
assert.equal(dateAdmissionRequired(publicGate, "04", commonOutdoorDateAdmissionId, fixedRandom), true);
const gateEvent = getDateAdmissionEvent(dateAdmissionEventId(commonOutdoorDateAdmissionId, "04"), publicGate)!;
let gateRefused = startEvent(gateEvent, publicGate, { ...companion, sourceLocationId: "quingTownGate" });
while (gateRefused.runtime && gateRefused.runtime.lineIndex < (gateEvent.nodes.refused.pages?.length ?? 0) - 1)
  gateRefused = advanceEvent(gateEvent, gateRefused.runtime, gateRefused.gameState);
assert.ok(gateRefused.runtime);
assert.equal(gateRefused.runtime.atmosphereOverride, "romantic");
const gateDeclined = chooseEventChoice(gateEvent, gateRefused.runtime, gateRefused.gameState, "date-admission-acknowledge");
assert.equal(gateDeclined.endReason, "declined");
assert.deepEqual(gateDeclined.gameState, publicGate);
const gateCharmed = chooseEventChoice(gateEvent, gateRefused.runtime, gateRefused.gameState, "date-admission-charm");
assert.equal(gateCharmed.runtime?.atmosphereOverride, "romantic");
assert.equal(gateCharmed.gameState.protagonist.currentMp, 50);
assert.equal(gateCharmed.gameState.world.locationId, "quingTownGate");
assert.equal(gateCharmed.gameState.world.totalTurns, publicGate.world.totalTurns);
assert.equal(dateAdmissionRequired(gateCharmed.gameState, "04", commonOutdoorDateAdmissionId, fixedRandom), false);
const gateHidden = beginDateSecludedTalk(gateCharmed.gameState, date, undefined, publicGate);
const gatePosition = gateHidden.session.date?.companion.position;
assert.equal(dateSeclusionEntry(gateHidden.gameState, gateHidden.session), null);
assert.match(interactionLocationName(gateHidden.gameState, "quingTownGate", gatePosition), /町前 物陰$/);
const isolated = resolveInteractionScene(gateHidden.gameState, "quingTownGate", {}, gatePosition);
assert.equal(isolated.ambientBystanders, false);
assert.equal(resolveAtmosphere(gateHidden.gameState, WorldPresence.refreshAll(gateHidden.gameState),
  "quingTownGate", "04", [], "romantic", isolated), "normal");
assert.equal(finishDateTalkPosition(gateHidden.gameState, gateHidden.session).gameState.world.locationPrivacy, "public");
for (const action of ["save", "load"] as const) {
  assert.throws(() => openSaveLoadSession(date, action));
  assert.equal(openSaveLoadSession(solo, action).mode, "saveLoad");
}
const hiddenTeleportDestination = teleportDestinationDefinitions.find(target => target.id === "castleFront");
assert.ok(hiddenTeleportDestination);
const transfer = teleportToDestination(hiddenTeleportState, hiddenTeleportDestination, "04");
const arrived = finishDateWorldAction(transfer.gameState, date, "quingTown");
assert.equal(arrived.gameState.protagonist.currentMp, 99);
assert.equal(arrived.gameState.world.totalTurns, 49);
assert.equal(arrived.gameState.world.locationId, "castleFront");
assert.equal(arrived.session.date?.companion.primaryCharacterId, "04");
const publicPoint = resolveDateTalkPositionChoices(arrived.gameState, arrived.session)[0];
assert.ok(publicPoint && arrived.session.date);
const used = { ...arrived.session, date: { ...arrived.session.date, usedDateTalkLocationIds: [publicPoint.id] } };
assert.equal(resolveDateTalkPositionChoices(arrived.gameState, used).length, 0);
for (let attempt = 0; attempt < 2; attempt++) {
  const contact = directDateTalkInteraction(arrived.gameState, used);
  assert.equal(contact?.sourceLocationId, "castleFront");
  assert.equal(contact?.primaryCharacterId, "04");
  const conversation = createConversationSessionWithin(used, contact!, ["……"], { id: "04", name: "キース", portraitLabel: "キ" });
  const finished = finishDateCompanionConversation(arrived.gameState, conversation);
  assert.equal(finished.session.mode, "date");
  assert.deepEqual(finished.session.date?.usedDateTalkLocationIds, [publicPoint.id]);
}
const dutyAfterDateStart = structuredClone(arrived.gameState);
dutyAfterDateStart.world.totalTurns = 60; // Keith's weekday gate duty.
dutyAfterDateStart.characters["04"].relationship.acquainted = true;
assert.equal(resolveCharacterEncounter("04", dutyAfterDateStart, "castleFront", {
  dateCompanionCharacterId: "04", dateConversationCharacterId: "04",
}), null);
const dateAtDeadlineBoundary = createDateSession(companion, 71, "18-21");
const boundaryState = structuredClone(initial);
boundaryState.world.totalTurns = 71;
const stoppedAtDeadline = advanceDateInteractionTurns(boundaryState, dateAtDeadlineBoundary, 4, { nextIntInclusive: (min) => min });
assert.equal(stoppedAtDeadline.elapsedTurns, 1);
assert.equal(stoppedAtDeadline.gameState.world.totalTurns, 72);
assert.equal(stoppedAtDeadline.session.mode, "conversation");
const noDeadlineDate = createDateSession(companion, 48, null);
const fullFourTurns = advanceDateInteractionTurns(initial, noDeadlineDate, 4, { nextIntInclusive: (min) => min });
assert.equal(fullFourTurns.elapsedTurns, 4);
assert.equal(fullFourTurns.session.mode, "date");
const customAddressState = structuredClone(initial);
customAddressState.characters["04"].protagonistAddress = "ご主人様";
const highHeatDate = { ...date, date: { ...date.date!, heat: 15 } };
const dateEnding = beginDateEnding(customAddressState, highHeatDate, true).session;
assert.equal(dateEnding.mode, "conversation");
if (dateEnding.mode === "conversation") {
  const addressPage = dateEnding.conversation.pages[0];
  assert.equal(addressPage.lines[3][0].text, "ご主人様のおかげでしょうね。");
  assert.deepEqual(validateDialoguePage(addressPage, { hasPortrait: true, context: "Keith CE98 8107" }), []);
  const entries = conversationTextEntries([addressPage], customAddressState.protagonist.name);
  assert.ok(entries[0].value.includes("\\var[protagonistAddress]"));
  const edited = liveConversationPage(addressPage, entries, { [entries[0].id]: entries[0].value }, customAddressState.protagonist.name, {
    protagonistAddress: customAddressState.characters["04"].protagonistAddress,
    timeGreeting: "",
    locationName: "",
  });
  assert.equal(edited.lines[3][0].text, "ご主人様のおかげでしょうね。");
  const longestAddress = structuredClone(customAddressState);
  longestAddress.characters["04"].protagonistAddress = "一二三四五六七八九";
  const longestPage = beginDateEnding(longestAddress, highHeatDate, true).session;
  assert.equal(longestPage.mode, "conversation");
  if (longestPage.mode === "conversation") {
    assert.deepEqual(validateDialoguePage(longestPage.conversation.pages[0], { hasPortrait: true, context: "Keith CE98 max-9 address" }), []);
  }
}
const thirdPerson = createInteraction("03", "quingTown", ["04"], "0");
const nestedConversation = createConversationSessionWithin(
  date,
  thirdPerson,
  ["……"],
  { id: "03", name: "マイト", portraitLabel: "マ" },
  { endAfterPages: true },
);
assert.equal(nestedConversation.date?.companion.primaryCharacterId, "04");
assert.equal(nestedConversation.interaction.primaryCharacterId, "03");
assert.equal(getSaveEligibilityContext(nestedConversation).datePartnerId, "04");
assert.equal(canSave(getSaveEligibilityContext(nestedConversation)).allowed, false);
const resumedDate = advanceConversationSession(nestedConversation);
assert.equal(resumedDate.mode, "date");
assert.equal(resumedDate.date?.companion.primaryCharacterId, "04");
assert.equal(endDateSession(resumedDate).date, null);

const privateSession = createPrivateInteractionSession(
  createInteraction("03", "quingTown"),
  "map004-hidden-spot",
  "quingTown",
);
const privateConversation = createConversationSessionWithin(
  privateSession,
  privateSession.interaction,
  ["……"],
  { id: "03", name: "マイト", portraitLabel: "マ" },
  { endAfterPages: true },
);
assert.equal(advanceConversationSession(privateConversation).mode, "privateInteraction");
assert.equal(endPrivateInteractionSession(privateConversation).privateInteraction, null);

const privateExitState = structuredClone(initial);
privateExitState.world.locationId = "quingTownInn";
privateExitState.world.totalTurns = 55;
privateExitState.world.locationPrivacy = "secluded";
privateExitState.characters["03"].outfitId = "1";

for (const skipReturn of [false, true]) {
  const escorted = createPrivateInteractionSession(
    createInteraction("03", privateExitState.world.locationId, [], "1"),
    "map004-hidden-spot",
    "quingTown",
    { returnPrivacy: "public", skipReturn },
  );
  const conversation = createConversationSessionWithin(
    escorted,
    escorted.interaction,
    ["……"],
    { id: "03", name: "マイト", portraitLabel: "マ" },
  );
  const exit = finishDateCompanionConversation(privateExitState, conversation);
  assert.equal(exit.session.mode, "exploration");
  assert.equal(exit.session.privateInteraction, null);
  assert.equal(exit.gameState.world.locationId, skipReturn ? "quingTownInn" : "quingTown");
  assert.equal(exit.gameState.world.locationPrivacy, skipReturn ? "secluded" : "public");
  assert.equal(exit.gameState.world.totalTurns, 55);
  assert.equal(exit.gameState.characters["03"].outfitId, "1");
  assert.equal(canSave(getSaveEligibilityContext(exit.session)).allowed, true);
}

const privateInviteState = structuredClone(initial);
privateInviteState.world.locationId = "quingTown";
const privateMait = createPrivateInteractionSession(createInteraction("03", "quingTown", [], "0"),
  "quingTown-hidden", "quingTown");
const privateInvite = createConversationSessionWithin(privateMait, privateMait.interaction,
  ["……"], { id: "03", name: "マイト", portraitLabel: "マ" });
assert.equal(canInviteDate(privateInviteState, privateInvite), true);
privateInviteState.characters["03"].daily.dated = true;
assert.equal(canInviteDate(privateInviteState, privateInvite), false);
privateInviteState.characters["03"].daily.dated = false;
const privateAccepted = queueDateStart(privateInvite, [{ lines: [[{ text: "検証" }]] }],
  { characterId: "03", deadlineTimeBand: "21-24", entry: "player" });
const afterPrivateInvite = advanceDateAwareConversation(privateInviteState, privateAccepted);
assert.equal(afterPrivateInvite.session.mode, "date");
assert.equal(afterPrivateInvite.session.privateInteraction, null);
assert.equal(afterPrivateInvite.gameState.world.locationId, "quingTown");
assert.equal(afterPrivateInvite.gameState.world.totalTurns, privateInviteState.world.totalTurns);

const presence = WorldPresence.refreshAll(initial, { dateCompanionCharacterId: "04" });
assert.equal(presence.getCharacterPlacement("04")?.kind, "dating");

const beforeMorning = structuredClone(initial);
beforeMorning.world.totalTurns = 23;
beforeMorning.characters["03"].mood = "happy";
beforeMorning.characters["04"].mood = "happy";
beforeMorning.characters["05"].mood = "happy";
const afterMorning = advanceWorldTurns(beforeMorning, 1, undefined, ["03", "04"]);
assert.equal(afterMorning.characters["03"].mood, "happy");
assert.equal(afterMorning.characters["04"].mood, "happy");
assert.equal(afterMorning.characters["05"].mood, "normal");

const oldBatchTwo = structuredClone(initial) as unknown as {
  schemaVersion: number;
  world: {
    searchCandidateCharacterIds?: Array<string | null>;
    recentSearchedCharacterIds: string[];
    recentEncounteredCharacterIds: string[];
  };
};
oldBatchTwo.schemaVersion = 18;
delete oldBatchTwo.world.searchCandidateCharacterIds;
oldBatchTwo.world.recentSearchedCharacterIds = ["04", "03"];
oldBatchTwo.world.recentEncounteredCharacterIds = ["05", "04", "06"];
assert.deepEqual(migrateGameState(oldBatchTwo).world.searchCandidateCharacterIds, ["04", "03", "05", "06"]);

let queued = recordSearchCandidate(initial, "03");
queued = recordSearchCandidate(queued, "04");
queued = recordSearchCandidate(queued, "05");
queued = recordSearchCandidate(queued, "03");
assert.deepEqual(queued.world.searchCandidateCharacterIds, ["03", "05", "04", null]);
queued = structuredClone(queued);
queued.characters["05"].existence = "eliminated";
queued = clearEliminatedSearchCandidates(queued);
assert.deepEqual(queued.world.searchCandidateCharacterIds, ["03", null, "04", null]);
assert.deepEqual(resolveSearchCandidates(queued).map((entry) => entry.characterId), ["03", "04"]);
assert.equal(resolveCharacterIdByName(" マイト "), "03");
assert.equal(resolveCharacterIdByName("マイト余分"), null);
assert.deepEqual(resolveSearchCandidates(initial), []);
assert.equal(canOpenCharacterSearch(initial.protagonist.currentMp), true);
assert.equal(canOpenCharacterSearch(1), true);
assert.equal(canOpenCharacterSearch(0), false);
const typedTarget = resolveCharacterIdByName("マイト");
assert.ok(typedTarget);
assert.equal(resolveCharacterSearch(typedTarget, initial, WorldPresence.refreshAll(initial))?.characterId, "03");

const luneSearch = resolveCharacterSearch("13", initial, WorldPresence.refreshAll(initial));
assert.equal(luneSearch?.kind, "status");
assert.equal(luneSearch?.statusJapanese, "唱館");
const trainingSearchState = structuredClone(initial);
trainingSearchState.characters["03"].activity.inTrainingRoom = true;
assert.equal(resolveCharacterSearch("03", trainingSearchState, WorldPresence.refreshAll(trainingSearchState))?.kind, "trainingRoom");

const haremSearchState = structuredClone(initial);
haremSearchState.world.totalTurns = 48;
haremSearchState.characters["05"].relationship.allegiance = "player";
haremSearchState.harem.rooms[0].characterId = "05";
assert.equal(resolveCharacterSearch("05", haremSearchState, WorldPresence.refreshAll(haremSearchState))?.kind, "playerHarem");

assert.equal(teleportDestinationDefinitions.length, 25);
const unlocked = structuredClone(initial);
unlocked.world.unlockedTeleportTargetIds = [...teleportUnlockableLocationIds];
const categories = resolveTeleportCategories(unlocked);
assert.ok(categories.some((category) => category.id === "modanCity"));
const castleTarget = teleportDestinationDefinitions.find((target) => target.id === "castleFront")!;
const beforeTeleportTurn = unlocked.world.totalTurns;
const teleported = teleportToDestination(unlocked, castleTarget).gameState;
assert.equal(teleported.protagonist.currentMp, unlocked.protagonist.currentMp - 1);
assert.equal(teleported.protagonist.totalMpSpent, unlocked.protagonist.totalMpSpent + 1);
assert.equal(teleported.world.totalTurns, beforeTeleportTurn + 1);
assert.equal(teleported.world.locationId, "castleFront");

const noMp = structuredClone(unlocked);
noMp.protagonist.currentMp = 0;
assert.deepEqual(teleportToDestination(noMp, castleTarget).gameState, noMp);

const directTeleport = structuredClone(initial);
directTeleport.world.locationId = "quingTownTavern";
directTeleport.characters["04"].knowledge.knowsTrial = true;
assert.equal(resolveTeleportAvailability(directTeleport).allowed, true);
directTeleport.characters["04"].knowledge.knowsProtagonistMagic = false;
assert.equal(resolveTeleportAvailability(
  directTeleport,
  { dateCompanionCharacterId: "04" },
).reason, "companionDoesNotKnow");

const waited = waitWorldTurns(initial, 12).gameState;
assert.equal(waited.world.totalTurns, initial.world.totalTurns + 12);
assert.equal(waited.protagonist.currentMp, initial.protagonist.currentMp);
assert.deepEqual(waitWorldTurns(initial, 0).gameState, initial);

console.log("Phase 7 batch 3 exploration, search, teleport, wait, and context checks passed.");
