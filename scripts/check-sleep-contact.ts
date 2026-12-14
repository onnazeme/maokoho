import assert from "node:assert/strict";
import { GAME_STATE_SCHEMA_VERSION, createInitialGameState, advanceWorldTurns, clearCharacterMapEntryFlags } from "../src/game/state";
import { createCommonSleepContactEvent, resolveCharacterEncounter, getEventDefinition } from "../src/game/encounters";
import { startEvent, chooseEventChoice, advanceEvent, getAvailableEventChoices, getCurrentEventPage, getCurrentEventPortrait, type EventEngineResult } from "../src/game/eventEngine";
import { isCharacterSleeping, sleepContactEventId } from "../src/game/sleeping";
import { createInteraction, createEventSession, updateEventSession } from "../src/game/runtime";
import { migrateGameState } from "../src/game/stateMigration";
import { validateGameState } from "../src/game/stateValidation";
import { getCharacterDialogue } from "../src/content/characters/interactionRegistry";

for (const [characterId, locationId, sleepTurn] of [["03", "maitRoom", 84], ["04", "keithRoom", 0]] as const) {
  const setup = (known: boolean) => {
    const state = createInitialGameState();
    state.world.locationId = locationId;
    state.world.totalTurns = sleepTurn;
    const character = state.characters[characterId];
    character.relationship.acquainted = known;
    character.relationship.charmed = false;
    character.relationship.avoidsProtagonist = false;
    character.relationship.rivalBarrier = false;
    character.relationship.refusedApproach = false;
    character.parameters.affection = 40;
    character.daily.talked = false;
    character.daily.talkedInCurrentTimeBand = false;
    return state;
  };
  const begin = (state: ReturnType<typeof setup>) => {
    const event = createCommonSleepContactEvent(characterId, state, locationId)!;
    const result = startEvent(event, state, createInteraction(characterId, locationId, [], "2"));
    assert.equal(result.error, null);
    assert(result.runtime);
    return result;
  };
  const choose = (result: EventEngineResult, id: string) => {
    assert(result.runtime);
    // Exactly as the app does: rebuild from current state between every click.
    const event = getEventDefinition(result.runtime.eventId, result.gameState, locationId)!;
    return chooseEventChoice(event, result.runtime, result.gameState, id);
  };
  const finish = (result: EventEngineResult) => {
    assert(result.runtime);
    return advanceEvent(getEventDefinition(result.runtime.eventId, result.gameState, locationId)!, result.runtime, result.gameState);
  };
  const state = setup(true);
  assert(isCharacterSleeping(state, characterId));
  assert.equal(resolveCharacterEncounter(characterId, state, locationId)?.id, sleepContactEventId(characterId));
  const started = begin(state);
  const refused = choose(started, "wake");
  assert.equal(refused.error, null);
  assert.equal(refused.runtime?.nodeId, "wake-refused");
  assert.equal(refused.runtime?.wokenDuringContact, true);
  assert.equal(refused.gameState.world.totalTurns, sleepTurn + 1);
  assert.equal(refused.gameState.protagonist.activityAxis, state.protagonist.activityAxis + 2);
  assert.equal(refused.gameState.characters[characterId].parameters.affection, 36);
  assert(isCharacterSleeping(refused.gameState, characterId));
  const refusalEvent = getEventDefinition(refused.runtime!.eventId, refused.gameState, locationId)!;
  assert.deepEqual(getAvailableEventChoices(refusalEvent, refused.runtime!, refused.gameState).map(c => c.id), ["apologize", "charm"]);
  const secluded = structuredClone(refused.gameState);
  secluded.world.locationPrivacy = "secluded";
  const sleepForceChoice = () => getAvailableEventChoices(refusalEvent, refused.runtime!, secluded).find(c => c.id === "sleep-force");
  assert.equal(sleepForceChoice()?.quickTraining, "force");
  assert.notEqual(sleepForceChoice()?.disabled, true);
  secluded.characters[characterId].daily.trained = true;
  assert.equal(sleepForceChoice()?.disabled, true);
  assert.equal(refusalEvent.nodes["wake-refused"].choices?.find((c) => c.id === "charm")?.disabled, state.protagonist.currentMp < 50);
  const apologized = choose(refused, "apologize");
  assert.equal(apologized.gameState.characters[characterId].parameters.affection, 36);
  assert.equal(apologized.gameState.world.totalTurns, sleepTurn + 1);
  assert.equal(apologized.runtime?.portraitVariant, "2");
  const apologyEvent = getEventDefinition(apologized.runtime!.eventId, apologized.gameState, locationId)!;
  assert(getCurrentEventPortrait(apologyEvent, apologized.runtime!)?.imageUrl.includes("/2/0_"));
  const ended = finish(apologized);
  assert.equal(ended.runtime, null);
  assert.equal(resolveCharacterEncounter(characterId, ended.gameState, locationId)?.id, sleepContactEventId(characterId));
  const again = choose(begin(ended.gameState), "wake");
  assert.equal(again.runtime?.nodeId, "wake-refused");
  assert.equal(again.gameState.characters[characterId].parameters.affection, 32);
  assert.equal(begin(ended.gameState).runtime?.wokenDuringContact, false);
  assert.equal(choose(started, "sleep-leave").gameState, state);

  const unknownState = setup(false);
  const unknownWake = choose(begin(unknownState), "wake");
  assert.equal(unknownWake.runtime?.nodeId, "prompt");
  assert.equal(unknownWake.gameState.world.totalTurns, sleepTurn);
  assert.equal(unknownWake.gameState.protagonist.activityAxis, unknownState.protagonist.activityAxis);
  const unknownEvent = getEventDefinition(unknownWake.runtime!.eventId, unknownWake.gameState, locationId)!;
  assert.equal(getCurrentEventPage(unknownEvent, unknownWake.runtime!)?.speaker, "？？？");
  assert.equal(unknownEvent.nodes.prompt.choices?.length, 5);
  for (const approach of unknownEvent.nodes.prompt.choices!) {
    assert(approach.label.endsWith("話しかける"));
    const rejection = choose(unknownWake, approach.id);
    assert.equal(rejection.error, null);
    assert.equal(rejection.runtime?.nodeId, `rejected-${approach.id}`);
    assert.equal(rejection.gameState.world.totalTurns, sleepTurn + 1);
    assert.equal(rejection.gameState.characters[characterId].parameters.affection, 30);
    assert.equal(rejection.gameState.characters[characterId].relationship.acquainted, false);
    assert.equal(rejection.gameState.characters[characterId].relationship.refusedApproach, false);
    const second = choose(rejection, "persist");
    assert.equal(second.runtime?.nodeId, `second-rejected-${approach.id}`);
    assert.equal(second.gameState.characters[characterId].parameters.affection, 20);
    assert.equal(second.gameState.protagonist.activityAxis, rejection.gameState.protagonist.activityAxis + 1);
    assert.equal(second.gameState.world.totalTurns, sleepTurn + 1);
    assert.equal(second.gameState.characters[characterId].relationship.refusedApproach, false);
  }
  // State12 from an earlier public refusal takes precedence over home/sleep
  // in CE17. Sleeping itself must not create that persistent flag.
  const priorRefusal = setup(false);
  priorRefusal.characters[characterId].relationship.refusedApproach = true;
  const repeated = choose(choose(begin(priorRefusal), "wake"), "ordinary");
  assert.equal(repeated.runtime?.nodeId, "repeated-rejected-ordinary");
  assert.equal(repeated.gameState.characters[characterId].parameters.affection, 39);
  assert.deepEqual(getCurrentEventPage(getEventDefinition(repeated.runtime!.eventId, repeated.gameState, locationId)!, repeated.runtime!), getCharacterDialogue(characterId, "ContactDialogue")!.repeatedRejected);

  const charmed = setup(true);
  charmed.characters[characterId].relationship.charmed = true;
  const accepted = choose(begin(charmed), "wake");
  assert.equal(accepted.runtime?.nodeId, "wake-accepted");
  assert.equal(accepted.gameState.world.totalTurns, sleepTurn + 1);
  assert.equal(accepted.gameState.characters[characterId].parameters.affection, 40);
  assert(isCharacterSleeping(accepted.gameState, characterId));
  const acceptedEvent = getEventDefinition(accepted.runtime!.eventId, accepted.gameState, locationId)!;
  assert.equal(acceptedEvent.nodes["wake-accepted"].pages![0].portraitExpression, 5);
  assert.equal(acceptedEvent.nodes["wake-accepted"].startConversation, true);
  assert.equal(acceptedEvent.nodes["wake-accepted"].nextNodeId, undefined);
  assert.deepEqual(acceptedEvent.nodes["wake-accepted"].pages![0].developerTextSources![0].path, ["sleep", "accepted"]);
  const session = updateEventSession(createEventSession(started.runtime!), accepted.runtime!);
  assert(session.mode === "encounter" && session.interaction.wokenDuringContact);

  // The harem system supplies its own State31; CE2 removes it for servants
  // until the map is configured again. No private-home allegiance exception.
  const servant = setup(true);
  servant.characters[characterId].relationship.allegiance = "player";
  servant.characters[characterId].activity.sleeping = true;
  const servantWake = choose(begin(servant), "wake");
  assert.equal(servantWake.runtime?.nodeId, "wake-servant");
  assert(!isCharacterSleeping(servantWake.gameState, characterId));
  assert(isCharacterSleeping(clearCharacterMapEntryFlags(servantWake.gameState), characterId));
  const nextBand = advanceWorldTurns(servantWake.gameState, characterId === "03" ? 11 : 23);
  assert.equal(nextBand.characters[characterId].activity.awakeUntilScheduleRefresh, false);

  const dawn = setup(true);
  dawn.world.totalTurns = 23;
  dawn.characters[characterId].relationship.charmed = true;
  const dawnWake = choose(begin(dawn), "wake");
  assert.equal(dawnWake.runtime?.nodeId, "wake-refused", "CE59 must remove charm before CE66 checks it at 06:00");
  assert(!isCharacterSleeping(dawnWake.gameState, characterId));
  // CE2 pays the wake cost first, then CE115/116 enters the sleeping-specific
  // avoidance line without clearing the schedule-derived sleep state.
  const avoiding = setup(true);
  avoiding.characters[characterId].relationship.avoidsProtagonist = true;
  const avoidingContact = choose(begin(avoiding), "wake");
  assert.equal(avoidingContact.error, null);
  assert.equal(avoidingContact.runtime?.nodeId, "avoidance-harassment-sleeping");
  assert.equal(avoidingContact.gameState.world.totalTurns, sleepTurn + 1);
  assert.equal(avoidingContact.gameState.protagonist.activityAxis, avoiding.protagonist.activityAxis + 2);
  assert.equal(avoidingContact.gameState.characters[characterId].parameters.affection, 37);
  assert(isCharacterSleeping(avoidingContact.gameState, characterId));
}

const old = structuredClone(createInitialGameState()) as unknown as Record<string, any>;
old.schemaVersion = 14;
old.dailyFlags["mait.awakenedFromSleep"] = true;
old.dailyFlags.unrelated = true;
for (const character of Object.values(old.characters) as any[]) {
  delete character.activity.awakeUntilScheduleRefresh;
  delete character.relationship.awkwardWithProtagonist;
}
const migrated = migrateGameState(old);
assert.equal(migrated.schemaVersion, GAME_STATE_SCHEMA_VERSION);
assert.equal(migrated.dailyFlags["mait.awakenedFromSleep"], undefined);
assert.equal(migrated.dailyFlags.unrelated, true);
assert.equal(migrated.characters["03"].relationship.awkwardWithProtagonist, false);
assert.deepEqual(validateGameState(migrated), []);
console.log("Sleep-contact checks passed: both formal characters, 5 unknown approaches, repeated contact, costs, charm/servant, dawn, context, migration, and CE115/116 sleeping avoidance entry.");
