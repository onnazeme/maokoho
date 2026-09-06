import { resolveConversationCommand, isConversationCommandAvailable, resolveLegacyMoodChange, type CharacterConversationDialogue, type ConversationCommandId } from "../src/game/conversation";
import { setLocationPrivacy, travelToLocation } from "../src/game/explorationRules";
import { migrateGameState } from "../src/game/stateMigration";
import { resolveAtmosphere } from "../src/game/atmosphere";
import { WorldPresence } from "../src/game/worldPresence";
import { resolveLocationCharacters } from "../src/game/searching";
import { advanceConversationSession, createConversationSession, createInteraction, recordConversationCommand, restartConversationSession } from "../src/game/runtime";
import { advanceWorldTurns, createInitialGameState, GAME_STATE_SCHEMA_VERSION, type CharacterMood, type GameState, type RandomSource } from "../src/game/state";
import { DEFAULT_PROTAGONIST_NAME } from "../src/config/gameDefaults";
import { areDialoguePagesIdentical, resolveGreetingDialogue, resolveGreetingRelationshipType } from "../src/game/dialogue";
import { getAvailableEventChoices, getCurrentEventPage, getCurrentEventPortrait, startEvent } from "../src/game/eventEngine";
import { getEventDefinition, resolveCharacterEncounter } from "../src/game/encounters";
import { isCharacterOnDuty } from "../src/game/working";
import {
  DEPARTURE_EXTENSION_TURNS,
  hasDepartureExtensionExpired,
  mustOfferDepartureChoice,
  resolveDepartureRetention,
  resolveDepartureRetentionAttempt,
  resolveDepartureDialoguePage,
  resolveScheduleDepartureReason,
} from "../src/game/departure";
import { getCharacterDialogue } from "../src/content/characters/interactionRegistry";
import { resolveStandardFirstContactRate } from "../src/game/firstContact";
import { readFileSync } from "node:fs";

const deterministicRandom: RandomSource = { nextIntInclusive: (minimum) => minimum };
const fixedRandom = (value: number): RandomSource => ({
  nextIntInclusive: (minimum, maximum) => Math.max(minimum, Math.min(maximum, value)),
});

function withCharacter(gameState: GameState, characterId: "03" | "04", patch: Partial<GameState["characters"][string]>): GameState {
  const character = gameState.characters[characterId];
  return {
    ...gameState,
    characters: {
      ...gameState.characters,
      [characterId]: {
        ...character,
        ...patch,
        parameters: { ...character.parameters, ...patch.parameters },
        relationship: { ...character.relationship, ...patch.relationship },
        daily: { ...character.daily, ...patch.daily },
      },
    },
  };
}

function expect(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const unnamedState = createInitialGameState({ random: deterministicRandom });
expect(unnamedState.protagonist.name === DEFAULT_PROTAGONIST_NAME, "blank new games must store the configurable default protagonist name");
expect(DEFAULT_PROTAGONIST_NAME.length === 7, "the development default protagonist name must fit the seven-character input limit");
for (const characterId of ["03", "04"] as const) {
  const contactDialogue = getCharacterDialogue(characterId, "ContactDialogue")!;
  const characterName = characterId === "03" ? "マイト" : "キース";
  const profileHeading = contactDialogue.profile[0]?.lines[0] ?? [];
  expect(
    contactDialogue.profile.length > 0
      && contactDialogue.profile.every((page) => page.dialogueStyle === "specialNarration"),
    `${characterId}: only the shared target profile pages must opt into the special narration layout`,
  );
  expect(
    contactDialogue.acquainted.dialogueStyle === undefined
      && Object.values(contactDialogue.impression).every((page) => page.dialogueStyle === undefined),
    `${characterId}: ordinary acquaintance and impression narration must keep the standard layout`,
  );
  expect(
    profileHeading.map((run) => run.text).join("") === `シモベ候補　${characterName}`
      && profileHeading.some((run) => run.text === characterName && run.emphasis === "goldBold"),
    `${characterId}: target profiles must use a full-width space and gold-bold character name`,
  );
}
const legacyBlankNameState = structuredClone(unnamedState);
legacyBlankNameState.protagonist.name = "";
legacyBlankNameState.characters["03"].parameters.affection = 30;
const greetingText = resolveGreetingDialogue(legacyBlankNameState, "03", getCharacterDialogue("03", "GreetingDialogue")!).flatMap((page) => page.lines.flat()).map((run) => run.text).join("\n");
expect(greetingText.includes(DEFAULT_PROTAGONIST_NAME) && !greetingText.includes("あなた"), "legacy blank-name greeting must use the configurable default protagonist name");
expect(
  areDialoguePagesIdentical(
    { speaker: "マイト", lines: [[{ text: "へえー、そんなことがあるんだ。" }], [{ text: "──話は少し盛り上がった。", emphasis: "narration" }]] },
    { speaker: "マイト", lines: [[{ text: "へえー、そんなことがあるんだ。" }], [{ text: "──話は少し盛り上がった。", emphasis: "narration" }]] },
  ),
  "identical consecutive conversation pages must be detectable for a UI redraw",
);
expect(
  !areDialoguePagesIdentical(
    { speaker: "マイト", lines: [[{ text: "へえー、そんなことがあるんだ。" }]] },
    { speaker: "マイト", lines: [[{ text: "へえー、そんなことがあるんだ。", emphasis: "narration" }]] },
  ),
  "a styling difference must not trigger the identical-page redraw",
);

function greetingTextFor(state: GameState, characterId: "03" | "04") {
  const dialogue = getCharacterDialogue(characterId, "GreetingDialogue")!;
  return resolveGreetingDialogue(state, characterId, dialogue).flatMap((page) => page.lines.flat()).map((run) => run.text).join("\n");
}

const maitBase = createInitialGameState({ random: deterministicRandom });
expect(greetingTextFor(maitBase, "03").includes(`あ、${DEFAULT_PROTAGONIST_NAME}。\nこんにちは。`), "Mait CE128 normal branch must use the time greeting");
expect(greetingTextFor(withCharacter(maitBase, "03", { parameters: { ...maitBase.characters["03"].parameters, affection: 30 } }), "03").includes(`こんにちは、${DEFAULT_PROTAGONIST_NAME}。\nちょっとおしゃべりでもする？`), "Mait CE128 friendly branch must use its distinct invitation");
expect(greetingTextFor(withCharacter(maitBase, "03", { parameters: { ...maitBase.characters["03"].parameters, affection: 120 } }), "03").includes(`やあ、${DEFAULT_PROTAGONIST_NAME}！\nおしゃべり大歓迎だよ♪`), "Mait CE128 intimate love branch must use the legacy lines");
expect(greetingTextFor(withCharacter(maitBase, "03", { parameters: { ...maitBase.characters["03"].parameters, affection: 40, desire: 80, submission: 0 }, }), "03").includes("今日もかっこいいね！"), "Mait CE3 desire-dominant type must use the desire intimate lines");
expect(
  greetingTextFor(withCharacter(maitBase, "03", { daily: { ...maitBase.characters["03"].daily, talked: true } }), "03").includes("また会ったね。"),
  "Mait CE9 must use the same-day non-servant repeat greeting when State17 was already set",
);
expect(
  greetingTextFor(withCharacter(maitBase, "03", { daily: { ...maitBase.characters["03"].daily, talked: true }, relationship: { ...maitBase.characters["03"].relationship, allegiance: "player" } }), "03").includes("また会いに来てくれてうれしい。"),
  "Mait CE9 must use the same-day servant repeat greeting when State17 was already set",
);
const maitServantGreeting = greetingTextFor(withCharacter(maitBase, "03", { parameters: { ...maitBase.characters["03"].parameters, affection: 50, desire: 50, submission: 50 }, relationship: { ...maitBase.characters["03"].relationship, allegiance: "player" } }), "03");
expect(["会いに来てくれてうれしいよ！", "僕、いい子してたよ。", "会っただけで、なんでこんなに"].some((line) => maitServantGreeting.includes(line)), "Mait CE128 servant branch must override relation thresholds");
expect(greetingTextFor(withCharacter(maitBase, "03", { parameters: { ...maitBase.characters["03"].parameters, affection: -3, desire: -2, submission: -2 } }), "03").includes("な、なにか用事？"), "Mait CE128 hostile branch must trigger below -5");
expect(greetingTextFor(withCharacter(maitBase, "03", { parameters: { ...maitBase.characters["03"].parameters, affection: -3, desire: -2, submission: -2 }, relationship: { ...maitBase.characters["03"].relationship, charmed: true } }), "03") === "…………。", "CE128 charmed negative branch must use the shared blank response");
expect(resolveGreetingRelationshipType({ ...maitBase.characters["03"], parameters: { ...maitBase.characters["03"].parameters, affection: 0, desire: 0, submission: 0, development: { a: 0, b: 0, p: 0, m: 0 } } }) === "submission", "CE3 all-zero tie must preserve submission-first precedence");
expect(greetingTextFor(maitBase, "04").includes(`こんにちは。\n何かご用ですか？`), "Keith CE128 normal branch must use Actor04's time-greeting lines");
expect(greetingTextFor(withCharacter(maitBase, "04", { parameters: { ...maitBase.characters["04"].parameters, affection: 30 } }), "04").includes("どうかしましたか？"), "Keith CE128 friendly branch must use Actor04's legacy response");
expect(
  greetingTextFor(withCharacter(maitBase, "04", { daily: { ...maitBase.characters["04"].daily, talked: true } }), "04").includes("まだ何かご用でしょうか。"),
  "Keith CE9 must use the same-day non-servant repeat greeting when State17 was already set",
);
expect(
  greetingTextFor(withCharacter(maitBase, "04", { daily: { ...maitBase.characters["04"].daily, talked: true }, relationship: { ...maitBase.characters["04"].relationship, allegiance: "player" } }), "04").includes("今日は、一緒に居てくれる日ですか？"),
  "Keith CE9 must use the same-day servant repeat greeting when State17 was already set",
);
expect(
  resolveGreetingDialogue(withCharacter(maitBase, "03", { daily: { ...maitBase.characters["03"].daily, talked: true } }), "03", getCharacterDialogue("03", "GreetingDialogue")!, false, { locationId: "brothelCabaretTavern", alreadyTalkedToday: true }).some((page) => page.lines.flat().some((run) => run.text.includes("また会ったね。"))),
  "CE9's repeat greeting must remain active outside the legacy Map107 room exception",
);
const mondayAtSeventeen = { ...maitBase, world: { ...maitBase.world, totalTurns: 68 } };
const keithWorkPlacement = WorldPresence.refreshAll(mondayAtSeventeen).getCharacterPlacement("04");
expect(keithWorkPlacement?.kind === "location" && keithWorkPlacement.locationId === "quingTownGate", "Keith Monday 17:00 must be present at the legacy Map011 work location");
expect(keithWorkPlacement?.kind === "location" && keithWorkPlacement.outfitId === "2", "Keith Monday 17:00 must use the legacy work portrait variant");
const keithFirstContact = getEventDefinition("keith-first-contact", mondayAtSeventeen, "quingCastleFirstFloorEntrance");
expect(keithFirstContact !== null, "Keith first-contact event must be available for portrait persistence validation");
const keithWorkEventStart = startEvent(keithFirstContact, mondayAtSeventeen, {
  primaryCharacterId: "04",
  secondaryCharacterIds: [],
  sourceLocationId: "quingCastleFirstFloorEntrance",
  portraitVariant: "2",
});
expect(keithWorkEventStart.runtime !== null, "Keith work-time first contact must start");
const keithWorkPortrait = getCurrentEventPortrait(keithFirstContact, keithWorkEventStart.runtime);
expect(keithWorkPortrait?.imageUrl.endsWith("/assets/characters/04/portraits/2/0_futuu.webp"), "Keith first-contact pages must retain the exploration-selected work outfit while changing expressions");
const acquaintedKeithAtWork = withCharacter(mondayAtSeventeen, "04", {
  relationship: { ...mondayAtSeventeen.characters["04"].relationship, acquainted: true },
});
const keithBusyEvent = resolveCharacterEncounter("04", acquaintedKeithAtWork, "quingTownGate");
expect(keithBusyEvent?.id === "keith-busy", "an acquainted Keith at a work placement must enter the CE15 busy branch");
const keithBusyStart = startEvent(keithBusyEvent!, acquaintedKeithAtWork, {
  primaryCharacterId: "04",
  secondaryCharacterIds: [],
  sourceLocationId: "quingTownGate",
  portraitVariant: "2",
});
expect(keithBusyStart.runtime !== null && keithBusyStart.error === null, "Keith's busy-contact event must start without an event error");
const firstBusyRefusalText = getCurrentEventPage(keithBusyEvent!, keithBusyStart.runtime!)?.lines.flat().map((run) => run.text).join("\n");
expect(firstBusyRefusalText === "勤務中ですので、後にしてください。", "the first CE15 refusal after entering a map must show the ordinary first-refusal line");
const rebuiltFirstBusyEvent = getEventDefinition("keith-busy", keithBusyStart.gameState, "quingTownGate");
expect(rebuiltFirstBusyEvent !== null, "Keith's busy-contact event must remain resolvable after its on-enter flag update");
const rebuiltFirstBusyText = getCurrentEventPage(rebuiltFirstBusyEvent!, keithBusyStart.runtime!)?.lines.flat().map((run) => run.text).join("\n");
expect(rebuiltFirstBusyText === firstBusyRefusalText, "rebuilding an active CE15 event must not replace its first refusal with the repeated-refusal page");
const keithBusyChoices = getAvailableEventChoices(keithBusyEvent!, keithBusyStart.runtime!, keithBusyStart.gameState);
expect(keithBusyChoices.some((choice) => choice.id === "understood") && keithBusyChoices.some((choice) => choice.id === "charm" && choice.disabled), "CE2 must show the post-busy-refusal understanding choice and the held charm branch");
const repeatedKeithBusyEvent = resolveCharacterEncounter("04", keithBusyStart.gameState, "quingTownGate");
const repeatedKeithBusyStart = startEvent(repeatedKeithBusyEvent!, keithBusyStart.gameState, {
  primaryCharacterId: "04",
  secondaryCharacterIds: [],
  sourceLocationId: "quingTownGate",
  portraitVariant: "2",
});
const repeatedBusyRefusalText = getCurrentEventPage(repeatedKeithBusyEvent!, repeatedKeithBusyStart.runtime!)?.lines.flat().map((run) => run.text).join("\n");
expect(repeatedBusyRefusalText === "……勤務中です。\nそういうのは本当に困るので\nやめてください。", "a second CE15 contact during the same map entry must show the repeated-refusal line");
const afterMapEntry = travelToLocation(keithBusyStart.gameState, "quingTownGate").gameState;
expect(!afterMapEntry.characters["04"].daily.busyRefusedSinceMapEntry, "entering a map must clear CE15's repeated-refusal latch");
const resetKeithBusyEvent = resolveCharacterEncounter("04", afterMapEntry, "quingTownGate");
const resetKeithBusyStart = startEvent(resetKeithBusyEvent!, afterMapEntry, {
  primaryCharacterId: "04",
  secondaryCharacterIds: [],
  sourceLocationId: "quingTownGate",
  portraitVariant: "2",
});
const resetBusyRefusalText = getCurrentEventPage(resetKeithBusyEvent!, resetKeithBusyStart.runtime!)?.lines.flat().map((run) => run.text).join("\n");
expect(resetBusyRefusalText === "勤務中ですので、後にしてください。", "CE15 must return to its first-refusal line after entering a map again");
const keithDiningBreak = { ...maitBase, world: { ...maitBase.world, totalTurns: 59 } };
const keithDiningBreakPlacement = WorldPresence.refreshAll(keithDiningBreak).getCharacterPlacement("04");
expect(keithDiningBreakPlacement?.kind === "location" && keithDiningBreakPlacement.locationId === "quingCastleFirstFloorDiningHall", "Keith Monday 14:45 must be at the legacy Map038 dining hall");
expect(keithDiningBreakPlacement?.kind === "location" && keithDiningBreakPlacement.outfitId === "2", "Keith Monday 14:45 dining break must retain the work portrait variant");
expect(!isCharacterOnDuty(keithDiningBreak, "04"), "Keith Monday 14:45 dining break must not count as active duty");
const acquaintedKeithOnBreak = withCharacter(keithDiningBreak, "04", {
  relationship: { ...keithDiningBreak.characters["04"].relationship, acquainted: true },
});
expect(resolveCharacterEncounter("04", acquaintedKeithOnBreak, "quingCastleFirstFloorDiningHall") === null, "an acquainted Keith on his dining break must bypass CE15 busy refusal and enter ordinary conversation");
const keithAfterDiningBreak = { ...acquaintedKeithOnBreak, world: { ...acquaintedKeithOnBreak.world, totalTurns: 60 } };
expect(resolveScheduleDepartureReason(acquaintedKeithOnBreak, keithAfterDiningBreak, "04") === "work", "Keith 14:45→15:00 must select the common work-departure branch from his schedule");
expect(
  mustOfferDepartureChoice(
    keithAfterDiningBreak,
    "04",
    "quingCastleFirstFloorDiningHall",
    (state, characterId, locationId) => resolveLocationCharacters(locationId, WorldPresence.refreshAll(state)).some((character) => character.id === characterId),
  ),
  "CE19 must replace the root conversation menu with departure choices when Keith leaves the dining hall at 15:00",
);
const maitBeforeHome = { ...maitBase, world: { ...maitBase.world, totalTurns: 71 } };
const maitAfterHome = { ...maitBase, world: { ...maitBase.world, totalTurns: 72 } };
expect(resolveScheduleDepartureReason(maitBeforeHome, maitAfterHome, "03") === "returnHome", "Mait 17:45→18:00 must select returnHome from his schedule even though he has no work branch");
const maitReturnHomePage = resolveDepartureDialoguePage(getCharacterDialogue("03", "DepartureDialogue")!, "returnHome");
const maitReturnHomeText = maitReturnHomePage.lines.flat().map((run) => run.text).join("\n");
expect(maitReturnHomeText === "あっ、僕、そろそろ帰らないと。", "Mait's CE60 V8 must resolve to his first-person 僕, not the protagonist name");
expect(resolveScheduleDepartureReason(maitAfterHome, { ...maitAfterHome, world: { ...maitAfterHome.world, totalTurns: 84 } }, "03") === "sleep", "same-location home→sleep boundaries must still retain a schedule departure reason");

const guardedActorState = createInitialGameState({ random: deterministicRandom });
guardedActorState.characters["04"].preferredProtagonistType = "dom";
guardedActorState.characters["31"].preferredProtagonistType = "dom";
expect(
  resolveStandardFirstContactRate(guardedActorState, "04", "assertive")
    === resolveStandardFirstContactRate(guardedActorState, "31", "assertive"),
  "CE12 guarded-profile modifiers must follow the current speech profile, not a Keith ID branch",
);

const appSource = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const firstContactSource = readFileSync(new URL("../src/game/firstContact.ts", import.meta.url), "utf8");
const conversationSource = readFileSync(new URL("../src/game/conversation.ts", import.meta.url), "utf8");
const interactionRegistrySource = readFileSync(new URL("../src/content/characters/interactionRegistry.ts", import.meta.url), "utf8");
expect(!appSource.includes("dialogueByCharacter") && appSource.includes("getCharacterDialogue"), "App dialogue flow must use shared DialogueKey routing instead of character-ID dialogue maps");
expect(!/["']0[34]["']\s*:/.test(interactionRegistrySource) && !/mait|keith/iu.test(interactionRegistrySource), "interactionRegistry must not contain per-character blocks or character-named dialogue keys");
expect(!/characterId\s*===\s*["']0[34]["']/.test(firstContactSource), "first-contact probability flow must not branch on Mait or Keith IDs");
expect(!/character\.characterId\s*===\s*["']0[34]["']/.test(conversationSource), "common conversation flow must not branch on Mait or Keith IDs");
expect(
  !resolveDepartureRetention(keithAfterDiningBreak, "04", "work", 0, "normal", 0),
  "CE20 retention must be 0% for a newly acquainted Keith leaving for work",
);
const failedRetentionAttempt = resolveDepartureRetentionAttempt(
  keithAfterDiningBreak,
  "04",
  "work",
  0,
  "normal",
  0,
);
expect(!failedRetentionAttempt.accepted, "CE20's pre-roll effects must not make a newly acquainted working Keith accept retention");
expect(
  failedRetentionAttempt.gameState.protagonist.activityAxis === keithAfterDiningBreak.protagonist.activityAxis + 1
    && failedRetentionAttempt.gameState.protagonist.coldAxis === keithAfterDiningBreak.protagonist.coldAxis - 2,
  "CE20 retention must apply V13=1 and V14=-2 through the protagonist axes before rolling",
);
expect(
  failedRetentionAttempt.gameState.characters["04"].parameters.submission === keithAfterDiningBreak.characters["04"].parameters.submission + 2
    && failedRetentionAttempt.gameState.characters["04"].parameters.affection === keithAfterDiningBreak.characters["04"].parameters.affection + 1,
  "CE20 retention must add target submission +2 and non-charmed affection +1 before rolling",
);
const highRelationKeith = withCharacter(keithAfterDiningBreak, "04", {
  parameters: { ...keithAfterDiningBreak.characters["04"].parameters, affection: 100, submission: 100 },
});
expect(
  resolveDepartureRetention(highRelationKeith, "04", "work", 0, "normal", 0.69)
    && !resolveDepartureRetention(highRelationKeith, "04", "work", 0, "normal", 0.70),
  "CE20 retention must apply the work penalty and 80-point minimum before its success roll",
);
const moderatelyAttachedKeith = withCharacter(keithAfterDiningBreak, "04", {
  parameters: { ...keithAfterDiningBreak.characters["04"].parameters, affection: 80, submission: 40 },
});
expect(
  resolveDepartureRetention(moderatelyAttachedKeith, "04", "otherDestination", 20, "normal", 0.59)
    && !resolveDepartureRetention(moderatelyAttachedKeith, "04", "otherDestination", 20, "normal", 0.60),
  "CE20 retention must add the current target's temporary V41 before its success roll",
);
const happyKeith = withCharacter(moderatelyAttachedKeith, "04", { mood: "happy" });
expect(
  resolveDepartureRetention(happyKeith, "04", "otherDestination", 0, "happy", 0.49)
    && !resolveDepartureRetention(happyKeith, "04", "otherDestination", 0, "happy", 0.50),
  "CE20 retention must apply scene atmosphere and target mood as separate +5 layers",
);
expect(
  resolveDepartureRetention(highRelationKeith, "04", "otherDestination", 0, "normal", 0.89)
    && !resolveDepartureRetention(highRelationKeith, "04", "otherDestination", 0, "normal", 0.90),
  "CE20 retention must cap the resulting chance at 90%",
);

function dialogueFor(characterId: "03" | "04"): CharacterConversationDialogue {
  return getCharacterDialogue(characterId, "ConversationDialogue")!;
}

for (const characterId of ["03", "04"] as const) {
  const base = createInitialGameState({ random: deterministicRandom });
  const character = base.characters[characterId];
  const social = withCharacter(base, characterId, {
    parameters: { ...character.parameters, affection: 50, desire: 30, submission: 30, initiative: 50 },
    relationship: { ...character.relationship, acquainted: true },
  });

  const openCommands = [
    "talk:place", "talk:trend", "talk:hobby", "talk:love", "talk:erotic",
    "compliment:cute", "compliment:kind", "compliment:cool", "compliment:beautiful", "compliment:effort",
    "touch:subtle", "touch:gentle", "touch:hug", "touch:kiss",
    "love:hint", "love:joking", "love:pressure", "love:straight", "love:passionate",
    "tease:light", "tease:scold", "tease:hurt", "tease:eroticCommand", "tease:humiliatingCommand",
  ] as const satisfies readonly ConversationCommandId[];
  for (const commandId of openCommands) {
    const resolution = resolveConversationCommand(social, characterId, commandId, dialogueFor(characterId), {
      locationId: characterId === "03" ? "maitHome" : "keithHouse",
      locationPrivacy: "secluded",
      random: deterministicRandom,
    });
    expect(resolution.pages.length > 0, `${characterId}: ${commandId} must resolve to at least one legacy-backed page`);
    expect(resolution.pages.every((page) => Number.isInteger(page.portraitExpression)), `${characterId}: ${commandId} must assign a legacy V10 portrait expression to every page`);
  }

  const trend = resolveConversationCommand(social, characterId, "talk:trend", dialogueFor(characterId), { random: deterministicRandom });
  expect(trend.commandId === "talk:trend" && trend.pages.length === 1, `${characterId}: player-selected trend talk must return one CE24 inline message`);
  expect(trend.gameState.world.totalTurns === social.world.totalTurns + 1, `${characterId}: every completed common-conversation leaf command must cost one 15-minute turn`);
  expect(trend.pages[0].lines.flat().some((run) => run.emphasis === "narration"), `${characterId}: CE31 result narration must share the reply's message box`);
  expect(!trend.pages[0].lines.flat().some((run) => run.text === dialogueFor(characterId).talk.trend.variants[0].lines[0]), `${characterId}: player-selected trend talk must not show actor-initiated trend text`);
  const activeTrendTopic = resolveConversationCommand(social, characterId, "talk:trend", dialogueFor(characterId), { actorInitiated: true, random: deterministicRandom });
  expect(activeTrendTopic.pages.length === 1 && activeTrendTopic.pages[0].lines.flat().some((run) => run.text === dialogueFor(characterId).talk.trend.variants[0].lines[0]), `${characterId}: actor-initiated trend talk must show only its specific CE26 text`);
  expect(activeTrendTopic.mood === social.characters[characterId].mood && activeTrendTopic.gameState.characters[characterId].parameters.affection === social.characters[characterId].parameters.affection, `${characterId}: actor-initiated CE26/27 text must not run CE31 mood or relationship effects`);
  expect(dialogueFor(characterId).talk.love.response?.weak?.length === 1 && dialogueFor(characterId).talk.erotic.response?.weak?.length === 1, `${characterId}: CE149 weak love/erotic replies must be populated from legacy text`);
  expect(trend.gameState.characters[characterId].daily.commandCounts["talk:trend"] === 1, `${characterId}: trend talk must count toward its current time-band limit`);

  const repeatBaseline = withCharacter(base, characterId, {
    parameters: { ...character.parameters, affection: 0, desire: 0, submission: 0 },
    mood: "normal",
    relationship: { ...character.relationship, charmed: false },
  });
  for (const topicId of ["place", "trend", "hobby", "love", "erotic"] as const) {
    const commandId = `talk:${topicId}` as const;
    const firstTalk = resolveConversationCommand(repeatBaseline, characterId, commandId, dialogueFor(characterId), {
      locationId: characterId === "03" ? "maitHome" : "keithHouse",
      random: deterministicRandom,
    });
    const repeatedTalk = resolveConversationCommand(firstTalk.gameState, characterId, commandId, dialogueFor(characterId), {
      previousCommandId: firstTalk.commandId,
      locationId: characterId === "03" ? "maitHome" : "keithHouse",
      random: deterministicRandom,
    });
    const repeatExcitement = topicId === "place" ? 45 : topicId === "erotic" ? 40 : 30;
    expect(repeatedTalk.outcome === "repeat" && repeatedTalk.excitement === repeatExcitement, `${characterId}: consecutive ${topicId} talk must preserve its final legacy V22`);
    expect(repeatedTalk.pages.length === 1, `${characterId}: consecutive ${topicId} talk must exit after its CE148 reply`);
    expect(repeatedTalk.pages[0].lines.flat().some((run) => run.text.includes("また")), `${characterId}: consecutive ${topicId} talk must use the CE148 legacy reply`);
    expect(!repeatedTalk.pages.some((page) => page.lines.flat().some((run) => run.text.includes("盛り上が"))), `${characterId}: consecutive ${topicId} talk must not display a normal excitement-result page`);
  }

  const firstPlace = resolveConversationCommand(repeatBaseline, characterId, "talk:place", dialogueFor(characterId), {
    locationId: characterId === "03" ? "maitHome" : "keithHouse", random: deterministicRandom,
  });
  expect(firstPlace.usedPlaceSpecific === true && !firstPlace.pages[0].lines.flat().some((run) => run.emphasis === "narration"), `${characterId}: first CE132 place text must not display an excitement narration`);

  if (characterId === "03") {
    const innPlace = resolveConversationCommand(repeatBaseline, characterId, "talk:place", dialogueFor(characterId), {
      locationId: "quingTown", random: deterministicRandom,
    });
    expect(innPlace.pages[0].lines.flat().some((run) => run.text.includes("勇者像を見ると")), "Mait: Map004 inn-front talk must use the CE157 legacy line");
    const castlePlace = resolveConversationCommand(repeatBaseline, characterId, "talk:place", dialogueFor(characterId), {
      locationId: "quingCastleFront", random: deterministicRandom,
    });
    expect(castlePlace.usedPlaceSpecific === true, "Mait: Map006 castle-front talk must use the CE162 specific branch");
    expect(castlePlace.pages[0].lines.flat().some((run) => run.text.includes("騎士団に入って")), "Mait: Map006 castle-front talk must use the legacy knight-dream line");
    expect(!castlePlace.pages[0].lines.flat().some((run) => run.text.includes("遠くまで来たな")), "Mait: Map006 castle-front talk must not fall through to the unknown-place fallback");
  }
  const laterPlace = resolveConversationCommand(firstPlace.gameState, characterId, "talk:place", dialogueFor(characterId), {
    usedPlaceSpecific: firstPlace.usedPlaceSpecific, excitement: firstPlace.excitement, random: deterministicRandom,
  });
  expect(laterPlace.pages.length === 1 && laterPlace.pages[0].lines.flat().some((run) => run.emphasis === "narration"), `${characterId}: later place talk must fall through to CE31 in one inline message`);
  expect(laterPlace.excitement === firstPlace.excitement - 10, `${characterId}: CE25 S125 fallback must continue from the prior V22 before CE30's final random correction`);

  const talkBaseline = withCharacter(base, characterId, {
    parameters: { ...character.parameters, affection: 0, desire: 0, submission: 0 },
    mood: "normal",
  });
  const baselineTrend = resolveConversationCommand(talkBaseline, characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  const happySceneTrend = resolveConversationCommand(talkBaseline, characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "happy", random: deterministicRandom });
  const romanticSceneTrend = resolveConversationCommand(talkBaseline, characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "romantic", random: deterministicRandom });
  const negativeSceneTrend = resolveConversationCommand(talkBaseline, characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "sad", random: deterministicRandom });
  const awkwardSceneTrend = resolveConversationCommand(talkBaseline, characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "awkward", random: deterministicRandom });
  const sadTargetTrend = resolveConversationCommand(withCharacter(talkBaseline, characterId, { mood: "sad" }), characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  const fearTargetTrend = resolveConversationCommand(withCharacter(talkBaseline, characterId, { mood: "fear" }), characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  const eroticTargetTrend = resolveConversationCommand(withCharacter(talkBaseline, characterId, { mood: "erotic" }), characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  expect(happySceneTrend.excitement === baselineTrend.excitement + 10, `${characterId}: CE30 scene happiness must be independent +10`);
  expect(romanticSceneTrend.excitement === baselineTrend.excitement + 5 && negativeSceneTrend.excitement === baselineTrend.excitement - 10 && awkwardSceneTrend.excitement === baselineTrend.excitement - 10, `${characterId}: CE22's romantic, sad, and awkward atmospheres must map to CE30's +5/-10/-10`);
  expect(sadTargetTrend.excitement === baselineTrend.excitement - 10, `${characterId}: CE30 target sadness must be independent -10`);
  expect(fearTargetTrend.excitement === baselineTrend.excitement && eroticTargetTrend.excitement === baselineTrend.excitement, `${characterId}: CE30 target fear/erotic moods must not inherit invented trend penalties`);

  const placeByAtmosphere = (atmosphere: Parameters<typeof resolveConversationCommand>[4]["atmosphere"]) => resolveConversationCommand(talkBaseline, characterId, "talk:place", dialogueFor(characterId), { atmosphere, locationId: characterId === "03" ? "maitHome" : "keithHouse", random: fixedRandom(0) }).excitement;
  expect(placeByAtmosphere("normal") === 45 && placeByAtmosphere("happy") === 55 && placeByAtmosphere("romantic") === 50, `${characterId}: CE25 must apply its positive scene-atmosphere row`);
  expect(placeByAtmosphere("sad") === 35 && placeByAtmosphere("awkward") === 35 && placeByAtmosphere("desire") === 40 && placeByAtmosphere("fear") === 45, `${characterId}: CE25 must apply its negative/desire/fear scene-atmosphere row`);
  const activeProtagonist = { ...talkBaseline, protagonist: { ...talkBaseline.protagonist, activityAxis: 100 } };
  const activeTrend = resolveConversationCommand(activeProtagonist, characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  const activeHobby = resolveConversationCommand(activeProtagonist, characterId, "talk:hobby", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  const baselineHobby = resolveConversationCommand(talkBaseline, characterId, "talk:hobby", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  expect(activeTrend.excitement === baselineTrend.excitement + 20 && activeHobby.excitement === baselineHobby.excitement - 20, `${characterId}: CE30 must use protagonist activity axis, not target B development`);

  const complimentBaseline = withCharacter(base, characterId, {
    parameters: { ...character.parameters, affection: 10 },
    mood: "normal",
  });
  const normalKind = resolveConversationCommand(complimentBaseline, characterId, "compliment:kind", dialogueFor(characterId), { previousCommandId: "talk:trend", atmosphere: "normal", random: fixedRandom(40) });
  const romanticKind = resolveConversationCommand(complimentBaseline, characterId, "compliment:kind", dialogueFor(characterId), { previousCommandId: "talk:trend", atmosphere: "romantic", random: fixedRandom(40) });
  expect(normalKind.outcome === "normal" && normalKind.excitement === 60 && romanticKind.outcome === "normal" && romanticKind.excitement === 20, `${characterId}: CE32 normal praise must set V22=60 except in romantic/desire scenes`);
  const successfulCute = resolveConversationCommand(social, characterId, "compliment:cute", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  expect(successfulCute.outcome === "success" && successfulCute.excitement === 100, `${characterId}: CE32 successful praise must pass V22=100 to CE21`);

  const gentle = resolveConversationCommand(social, characterId, "touch:gentle", dialogueFor(characterId), { random: deterministicRandom });
  expect(gentle.outcome === "headpat" && gentle.excitement === 60, `${characterId}: gentle touch must use CE33's accepted branch and V22 floor`);

  const touchBaseline = withCharacter(base, characterId, {
    parameters: { ...character.parameters, affection: 0, desire: 0, submission: 0 },
    mood: "normal",
  });
  const subtleNormal = resolveConversationCommand(touchBaseline, characterId, "touch:subtle", dialogueFor(characterId), { previousCommandId: "talk:trend", atmosphere: "normal", random: deterministicRandom });
  const subtleHappy = resolveConversationCommand(touchBaseline, characterId, "touch:subtle", dialogueFor(characterId), { previousCommandId: "talk:trend", atmosphere: "happy", random: deterministicRandom });
  const subtleRomantic = resolveConversationCommand(touchBaseline, characterId, "touch:subtle", dialogueFor(characterId), { previousCommandId: "talk:trend", atmosphere: "romantic", random: deterministicRandom });
  const subtleDesire = resolveConversationCommand(touchBaseline, characterId, "touch:subtle", dialogueFor(characterId), { previousCommandId: "talk:trend", atmosphere: "desire", random: deterministicRandom });
  const subtleFear = resolveConversationCommand(touchBaseline, characterId, "touch:subtle", dialogueFor(characterId), { previousCommandId: "talk:trend", atmosphere: "fear", random: deterministicRandom });
  expect([subtleNormal.excitement, subtleHappy.excitement, subtleRomantic.excitement, subtleDesire.excitement, subtleFear.excitement].join(",") === "0,5,10,15,0", `${characterId}: CE33 touch must use scene atmosphere, including no direct fear modifier`);
  const fearMoodTouch = resolveConversationCommand(withCharacter(touchBaseline, characterId, { mood: "fear" }), characterId, "touch:subtle", dialogueFor(characterId), { previousCommandId: "talk:trend", atmosphere: "normal", random: deterministicRandom });
  expect(fearMoodTouch.outcome === "rejected", `${characterId}: CE33 subtle touch must treat fear as a negative character mood`);

  const hugState = withCharacter(social, characterId, {
    parameters: { ...social.characters[characterId].parameters, affection: 60, desire: 60, submission: 60 },
  });
  const hug = resolveConversationCommand(hugState, characterId, "touch:hug", dialogueFor(characterId), { random: deterministicRandom });
  expect(hug.outcome === "fluttered" && hug.excitement === 40, `${characterId}: hug must subtract 20 from V22 before CE21`);

  const secludedKiss = resolveConversationCommand(social, characterId, "touch:kiss", dialogueFor(characterId), { excitement: 60, locationPrivacy: "secluded", random: deterministicRandom });
  expect(secludedKiss.outcome === "accepted" && secludedKiss.excitement === 50 && secludedKiss.gameState.characters[characterId].relationship.hasKissedProtagonist, `${characterId}: secluded kiss must subtract 10 from V22 and record the kiss`);
  const publicKiss = resolveConversationCommand(social, characterId, "touch:kiss", dialogueFor(characterId), { excitement: 60, locationPrivacy: "public", random: deterministicRandom });
  expect(publicKiss.outcome === "publicRejected" && publicKiss.excitement === 40 && !publicKiss.gameState.characters[characterId].relationship.hasKissedProtagonist, `${characterId}: public kiss must subtract 20 from V22 without recording a kiss`);

  const tease = resolveConversationCommand(social, characterId, "tease:light", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  expect(tease.outcome === "accepted", `${characterId}: tease must use CE37's unaveraged M development + submission + affection score`);
  if (characterId === "03") {
    const leaveAngryState = withCharacter(base, "03", {
      parameters: { ...base.characters["03"].parameters, affection: 0, desire: 0, submission: 0, development: { ...base.characters["03"].parameters.development, m: 0 } },
      relationship: { ...base.characters["03"].relationship, charmed: false },
    });
    const leaveAngry = resolveConversationCommand(leaveAngryState, "03", "tease:scold", getCharacterDialogue("03", "ConversationDialogue")!, { previousCommandId: "tease:light", atmosphere: "normal", random: deterministicRandom });
    expect(leaveAngry.outcome === "leaveAngry" && leaveAngry.pages[0].portraitExpression === 2, "Mait CE41『なんなんだよ！　もう顔も見たくない！』must retain legacy V10=2");
    expect(leaveAngry.pages[0].lines.flat().some((run) => run.text.includes("もう顔も見たくない")), "Mait's CE41 leave-angry line must remain mapped to its portrait check");
  }
  const romanticTease = resolveConversationCommand(social, characterId, "tease:light", dialogueFor(characterId), { atmosphere: "romantic", random: deterministicRandom });
  const negativeTease = resolveConversationCommand(social, characterId, "tease:light", dialogueFor(characterId), { atmosphere: "sad", random: deterministicRandom });
  expect(romanticTease.excitement === tease.excitement + 5 && negativeTease.excitement === tease.excitement - 5, `${characterId}: CE22's romantic and negative atmospheres must map to CE37's +5 and -5`);
  const highTeaseState = withCharacter(base, characterId, {
    parameters: { ...character.parameters, affection: 50, submission: 0, development: { ...character.parameters.development, m: 0 } },
    relationship: { ...character.relationship, charmed: false },
    mood: "normal",
  });
  for (const badAtmosphere of ["sad", "awkward", "fear"] as const) {
    const badAtmosphereTease = resolveConversationCommand(highTeaseState, characterId, "tease:light", dialogueFor(characterId), { atmosphere: badAtmosphere, random: deterministicRandom });
    expect(badAtmosphereTease.outcome === "notInMood", `${characterId}: CE37 teasing must reject in ${badAtmosphere} atmosphere even at V22>=40`);
  }
  const lowTeaseState = withCharacter(highTeaseState, characterId, {
    parameters: { ...highTeaseState.characters[characterId].parameters, affection: 30 },
  });
  const lowNormalTease = resolveConversationCommand(lowTeaseState, characterId, "tease:light", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  const lowHappyTease = resolveConversationCommand(lowTeaseState, characterId, "tease:light", dialogueFor(characterId), { atmosphere: "happy", random: deterministicRandom });
  expect(lowNormalTease.outcome === "notInMood" && lowHappyTease.outcome === "accepted", `${characterId}: CE37 V22<40 restriction must apply only to normal atmosphere`);
  const charmedFearTease = resolveConversationCommand(withCharacter(highTeaseState, characterId, { relationship: { ...character.relationship, charmed: true } }), characterId, "tease:light", dialogueFor(characterId), { atmosphere: "fear", random: deterministicRandom });
  expect(charmedFearTease.outcome === "accepted", `${characterId}: CE37 charmed target must bypass bad-atmosphere refusal`);
  const sTypeSocial = withCharacter(social, characterId, { kinkType: "S" });
  const sTypeTease = resolveConversationCommand(sTypeSocial, characterId, "tease:light", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  expect(sTypeTease.excitement === tease.excitement - 20, `${characterId}: CE37 must subtract 20 for S type`);

  const scoldState = withCharacter(social, characterId, {
    parameters: { ...social.characters[characterId].parameters, affection: 80, submission: 40, desire: 150 },
  });
  const scold = resolveConversationCommand(scoldState, characterId, "tease:scold", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  expect(scold.outcome === "aroused" && scold.targetArousalDelta === 2, `${characterId}: scolding must return CE37's current-target V41 increase`);

  const hurt = resolveConversationCommand(scoldState, characterId, "tease:hurt", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  expect(hurt.outcome === "aroused" && hurt.targetArousalDelta === 2, `${characterId}: hurting must return CE37's current-target V41 increase`);

  const eroticPublicState = withCharacter(social, characterId, {
    parameters: { ...social.characters[characterId].parameters, affection: 60, submission: 30, desire: 100 },
  });
  const eroticPublic = resolveConversationCommand(eroticPublicState, characterId, "tease:eroticCommand", dialogueFor(characterId), { locationPrivacy: "public", atmosphere: "normal", random: deterministicRandom });
  const eroticSecluded = resolveConversationCommand(eroticPublicState, characterId, "tease:eroticCommand", dialogueFor(characterId), { locationPrivacy: "secluded", atmosphere: "normal", random: deterministicRandom });
  expect(eroticPublic.outcome === "deflect" && eroticSecluded.outcome === "aroused" && eroticSecluded.targetArousalDelta === 3, `${characterId}: erotic command must apply CE37's secluded +20 and return the target V41 increase`);

  const eroticDisappointedState = withCharacter(base, characterId, {
    kinkType: "N",
    parameters: { ...character.parameters, affection: 30, submission: 0, development: { ...character.parameters.development, m: 0 } },
  });
  const eroticDisappointed = resolveConversationCommand(eroticDisappointedState, characterId, "tease:eroticCommand", dialogueFor(characterId), { atmosphere: "normal", locationPrivacy: "public", random: deterministicRandom });
  expect(eroticDisappointed.outcome === "disappointed" && eroticDisappointed.excitement === 0, `${characterId}: CE37 erotic command must preserve its 30-59 disappointed band and subtract 30 from V22`);
  const humiliatingDisappointedState = withCharacter(base, characterId, {
    kinkType: "N",
    parameters: { ...character.parameters, affection: 35, submission: 0, desire: 0, development: { ...character.parameters.development, m: 0 } },
  });
  const humiliatingDisappointed = resolveConversationCommand(humiliatingDisappointedState, characterId, "tease:humiliatingCommand", dialogueFor(characterId), { atmosphere: "normal", locationPrivacy: "public", random: deterministicRandom });
  expect(humiliatingDisappointed.outcome === "disappointed" && humiliatingDisappointed.excitement === -5, `${characterId}: CE37 humiliating command must preserve its 35-69 disappointed band and subtract 40 from V22`);

  const eroticObey = resolveConversationCommand(withCharacter(social, characterId, {
    parameters: { ...social.characters[characterId].parameters, affection: 80, submission: 30, desire: 0 },
  }), characterId, "tease:eroticCommand", dialogueFor(characterId), { locationPrivacy: "public", atmosphere: "normal", random: deterministicRandom });
  expect(eroticObey.outcome === "obey" && eroticObey.gameState.characters[characterId].parameters.development.m === social.characters[characterId].parameters.development.m + 1, `${characterId}: erotic command's CE37 V25=1 branch must add M development`);

  const humiliating = resolveConversationCommand(withCharacter(social, characterId, {
    parameters: { ...social.characters[characterId].parameters, affection: 80, submission: 30, desire: 150 },
  }), characterId, "tease:humiliatingCommand", dialogueFor(characterId), { locationPrivacy: "secluded", atmosphere: "normal", random: deterministicRandom });
  expect(humiliating.outcome === "aroused" && humiliating.targetArousalDelta === 2, `${characterId}: humiliating command must return CE37's current-target V41 increase`);

  const joking = resolveConversationCommand(social, characterId, "love:joking", dialogueFor(characterId), { random: deterministicRandom });
  expect(joking.outcome === "fluttered", `${characterId}: joking declaration must use CE36's high-affection result`);

  const loveAtmosphereState = withCharacter(base, characterId, {
    parameters: { ...character.parameters, affection: 0 },
    relationship: { ...character.relationship, acquainted: true },
    mood: "sad",
  });
  const normalLoveHint = resolveConversationCommand(loveAtmosphereState, characterId, "love:hint", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  const happyLoveHint = resolveConversationCommand(loveAtmosphereState, characterId, "love:hint", dialogueFor(characterId), { atmosphere: "happy", random: deterministicRandom });
  const sadLoveHint = resolveConversationCommand(loveAtmosphereState, characterId, "love:hint", dialogueFor(characterId), { atmosphere: "sad", random: deterministicRandom });
  expect(normalLoveHint.outcome === "ignored" && happyLoveHint.outcome === "received" && sadLoveHint.outcome === "rejected", `${characterId}: CE36's result row must follow scene atmosphere, not the target's own sad mood`);

  const pressureState = withCharacter(social, characterId, {
    parameters: { ...social.characters[characterId].parameters, affection: 90, development: { ...social.characters[characterId].parameters.development, m: 61 } },
    mood: "sad",
  });
  const pressure = resolveConversationCommand(pressureState, characterId, "love:pressure", dialogueFor(characterId), { atmosphere: "happy", random: deterministicRandom });
  expect(pressure.outcome === "fluttered", `${characterId}: pressure declaration must use CE36's positive scene row and M development > 60 independently of target sadness`);

  let limited = social;
  for (let i = 0; i < 3; i += 1) {
    limited = resolveConversationCommand(limited, characterId, "talk:place", dialogueFor(characterId), { locationId: characterId === "03" ? "maitHome" : "keithHouse", random: deterministicRandom }).gameState;
  }
  expect(!isConversationCommandAvailable(limited.characters[characterId], "talk:place"), `${characterId}: the third current time-band use must close the CE24 command limit`);
  const nextTimeBand = advanceWorldTurns(limited, 24, deterministicRandom);
  expect(nextTimeBand.characters[characterId].daily.talkedInCurrentTimeBand === false, `${characterId}: time-band transition must clear talkedInCurrentTimeBand`);
  expect(isConversationCommandAvailable(nextTimeBand.characters[characterId], "talk:place"), `${characterId}: the next time band must reopen the CE24 command limit`);

  let sharedApproachCount = social;
  for (const commandId of ["compliment:effort", "tease:humiliatingCommand", "compliment:effort"] as const) {
    sharedApproachCount = resolveConversationCommand(sharedApproachCount, characterId, commandId, dialogueFor(characterId), { locationPrivacy: "secluded", random: deterministicRandom }).gameState;
  }
  expect(!isConversationCommandAvailable(sharedApproachCount.characters[characterId], "compliment:effort") && !isConversationCommandAvailable(sharedApproachCount.characters[characterId], "tease:humiliatingCommand"), `${characterId}: CE24 must share V134 between effort praise and humiliating command`);

  let loveLimit = social;
  for (const commandId of ["love:hint", "love:joking", "love:straight"] as const) loveLimit = resolveConversationCommand(loveLimit, characterId, commandId, dialogueFor(characterId), { random: deterministicRandom }).gameState;
  expect(!isConversationCommandAvailable(loveLimit.characters[characterId], "love:passionate"), `${characterId}: CE24 must close the whole love-expression category after three uses`);
}

const initialLocation = createInitialGameState({ random: deterministicRandom });
const secludedLocation = setLocationPrivacy(initialLocation, "secluded");
expect(secludedLocation.world.locationId === initialLocation.world.locationId, "location privacy must not create a second location ID");
expect(secludedLocation.world.locationPrivacy === "secluded", "location privacy must be independently mutable");
const movedLocation = travelToLocation(secludedLocation, "maitHome").gameState;
expect(movedLocation.world.locationPrivacy === "public", "travel must reset a secluded location use to public");

const versionEightSave = structuredClone(initialLocation) as unknown as {
  schemaVersion: number;
  world: { locationPrivacy?: "public" | "secluded" };
  characters: Record<string, { relationship: { ignoredReversePickup?: boolean } }>;
};
versionEightSave.schemaVersion = 8;
delete versionEightSave.world.locationPrivacy;
for (const character of Object.values(versionEightSave.characters)) delete character.relationship.ignoredReversePickup;
const migratedVersionEight = migrateGameState(versionEightSave);
expect(migratedVersionEight.schemaVersion === GAME_STATE_SCHEMA_VERSION && !("arousal" in migratedVersionEight.protagonist) && migratedVersionEight.world.locationPrivacy === "public", "a version 8 save must migrate to the current schema without inventing protagonist arousal");
expect(Object.values(migratedVersionEight.characters).every((character) => character.relationship.ignoredReversePickup === false), "a version 8 save must retain its version 9 relationship migration before later state migrations");

const versionTwelveSave = structuredClone(initialLocation) as unknown as {
  schemaVersion: number;
  characters: Record<string, { daily: { busyRefusedInCurrentTimeBand?: boolean; busyRefusedSinceMapEntry?: boolean } }>;
};
versionTwelveSave.schemaVersion = 12;
for (const character of Object.values(versionTwelveSave.characters)) delete character.daily.busyRefusedSinceMapEntry;
versionTwelveSave.characters["04"].daily.busyRefusedInCurrentTimeBand = true;
const migratedVersionTwelve = migrateGameState(versionTwelveSave);
expect(migratedVersionTwelve.characters["04"].daily.busyRefusedSinceMapEntry, "schema 12 saves must preserve an active CE15 refusal latch under its map-entry name");

const versionThirteenSave = structuredClone(initialLocation) as unknown as {
  schemaVersion: number;
  characters: Record<string, { mood: CharacterMood | "awkward" }>;
};
versionThirteenSave.schemaVersion = 13;
versionThirteenSave.characters["03"].mood = "awkward";
const migratedVersionThirteen = migrateGameState(versionThirteenSave);
expect(migratedVersionThirteen.characters["03"].mood === "normal", "schema 13's invented character awkward mood must migrate to neutral");

function atmosphereFor(moods: Readonly<Record<string, GameState["characters"][string]["mood"]>>, primaryCharacterId: string | null) {
  const state = createInitialGameState({ random: deterministicRandom });
  for (const [characterId, mood] of Object.entries(moods)) state.characters[characterId].mood = mood;
  const presence = { getCharactersAt: () => Object.keys(moods) } as unknown as WorldPresence;
  return resolveAtmosphere(state, presence, "castleFront", primaryCharacterId);
}

expect(atmosphereFor({ "03": "happy", "04": "sad" }, "03") === "sad", "CE22 must let a positive/negative tie resolve to the negative local atmosphere, even when the speaker is happy");
expect(atmosphereFor({ "03": "happy", "04": "happy", "05": "sad" }, "03") === "happy", "CE22 must let the local positive majority select the speaker's happy atmosphere");
expect(atmosphereFor({ "03": "normal", "04": "fluttered", "05": "fluttered", "06": "happy" }, "03") === "romantic", "CE22 must select the local fluttered majority when the speaker has no positive mood");
expect(atmosphereFor({ "03": "displeased", "04": "sad" }, "03") === "awkward", "CE22 must let a displeased speaker select the legacy awkward atmosphere after the negative group wins");
expect(atmosphereFor({ "03": "normal", "04": "displeased", "05": "sad" }, "03") === "awkward", "CE22 must resolve a non-speaker negative tie to awkward");
expect(atmosphereFor({ "03": "normal", "04": "sad", "05": "sad", "06": "displeased" }, "03") === "sad", "CE22 must resolve a non-speaker negative majority to sad");
expect(atmosphereFor({ "03": "erotic", "04": "erotic" }, "03") === "desire", "CE22 must preserve the all-erotic atmosphere");
expect(atmosphereFor({ "03": "happy", "04": "fear" }, "03") === "fear", "CE22 fear must override every other local mood");

const retainedAtmosphereState = createInitialGameState({ random: deterministicRandom });
retainedAtmosphereState.characters["03"].mood = "happy";
retainedAtmosphereState.characters["04"].mood = "sad";
const noScheduledOccupants = { getCharactersAt: () => [] } as unknown as WorldPresence;
expect(
  resolveAtmosphere(retainedAtmosphereState, noScheduledOccupants, "quingCastleFront", "03") === "normal",
  "exploration atmosphere must not retain a character who has left according to the current schedule",
);
expect(
  resolveAtmosphere(retainedAtmosphereState, noScheduledOccupants, "quingCastleFront", "03", ["03"]) === "happy",
  "an active conversation must retain its visible character in atmosphere calculation after a schedule boundary",
);
const alreadyPresentCharacters = { getCharactersAt: () => ["03", "04"] } as unknown as WorldPresence;
expect(
  resolveAtmosphere(retainedAtmosphereState, alreadyPresentCharacters, "quingCastleFront", "03", ["03"]) === "sad",
  "a retained conversation character already present in the schedule must be counted exactly once",
);

expect(resolveLegacyMoodChange("happy", 0, 0, fixedRandom(1)) === "happy", "CE21 V24=0 must never alter mood");
expect(resolveLegacyMoodChange("happy", 1, 69, fixedRandom(70)) === "normal", "CE21 V24=1 must clear a positive mood only when random is greater than V22");
expect(resolveLegacyMoodChange("happy", 1, 70, fixedRandom(70)) === "happy", "CE21 V24=1 equality must retain a positive mood");
expect(resolveLegacyMoodChange("sad", 2, 40, fixedRandom(40)) === "normal", "CE21 V24=2 equality must clear a negative mood");
expect(resolveLegacyMoodChange("normal", 18, 60, fixedRandom(20)) === "happy", "CE21 V24=18 must create happiness at the inclusive threshold");
expect(resolveLegacyMoodChange("sad", 18, 60, fixedRandom(20)) === "normal", "CE21 V24=18 must first neutralize sadness");
expect(resolveLegacyMoodChange("fear", 18, 60, fixedRandom(20)) === "normal", "CE21 V24=18 must first neutralize fear instead of changing it directly to happiness");
expect(resolveLegacyMoodChange("normal", 21, 20, fixedRandom(21)) === "displeased", "CE21 V24=21 must create displeasure when random is greater than V22");
expect(resolveLegacyMoodChange("happy", 21, 20, fixedRandom(21)) === "normal", "CE21 V24=21 must first neutralize a positive mood");
expect(resolveLegacyMoodChange("normal", 22, 60, fixedRandom(20)) === "fluttered", "CE21 V24=22 must create flutter at the inclusive threshold");
expect(resolveLegacyMoodChange("fear", 22, 60, fixedRandom(20)) === "normal", "CE21 V24=22 must first neutralize fear instead of changing it directly to flutter");
expect(resolveLegacyMoodChange("normal", 23, 90, fixedRandom(40)) === "erotic", "CE21 V24=23 must create erotic mood at the inclusive threshold");

const happyMaitPlaceState = withCharacter(initialLocation, "03", { mood: "happy" });
for (const roll of [-10, 10]) {
  const placeResult = resolveConversationCommand(happyMaitPlaceState, "03", "talk:place", dialogueFor("03"), {
    atmosphere: "happy",
    locationId: "quingCastleFront",
    random: fixedRandom(roll),
  });
  expect(placeResult.mood === "happy", `CE25 happy-only Mait regression must retain happiness at place roll ${roll}`);
}

const conversationInteraction = createInteraction("03", "maitHome");
const inlineSession = createConversationSession(conversationInteraction, ["あ、主人公。", "ちょっとおしゃべりでもする？"], { id: "03", name: "マイト", portraitLabel: "M" });
expect(inlineSession.mode === "conversation" && !inlineSession.conversation.commandReady && inlineSession.conversation.targetArousal === 0, "a conversation must start with current-target V41 at zero and wait until its final greeting page");
const inlineFinalPage = advanceConversationSession(inlineSession);
expect(inlineFinalPage.mode === "conversation" && inlineFinalPage.conversation.pageIndex === 1 && inlineFinalPage.conversation.commandReady, "the final greeting page must show choices without another dialogue advance");
const onePageSession = createConversationSession(conversationInteraction, ["ちょっとおしゃべりでもする？"], { id: "03", name: "マイト", portraitLabel: "M" });
expect(onePageSession.mode === "conversation" && onePageSession.conversation.commandReady, "a one-page greeting must show choices immediately");
const restarted = restartConversationSession(inlineFinalPage, ["──話は盛り上がった。\nまた話そう。"]);
expect(restarted.mode === "conversation" && restarted.conversation.commandReady, "a command result's one V4–V7 message must show the next command menu inline");
const arousedTargetSession = recordConversationCommand(restarted, "tease:scold", 70, undefined, 2);
expect(arousedTargetSession.mode === "conversation" && arousedTargetSession.conversation.targetArousal === 2, "CE37 V41 must accumulate on the current conversation target runtime, not GameState.protagonist");
const extendedDeparture = restartConversationSession(restarted, ["もう少しならいいよ。"], {
  departure: "extended",
  departureExtensionEndsAtTurn: 72,
});
expect(
  extendedDeparture.mode === "conversation"
    && extendedDeparture.conversation.departure === "extended"
    && extendedDeparture.conversation.departureExtensionEndsAtTurn === 72,
  "CE20 success must preserve an absolute V48-style extension deadline in the common conversation runtime",
);
expect(DEPARTURE_EXTENSION_TURNS === 12, "CE20 success must extend the conversation by twelve 15-minute turns");
expect(!hasDepartureExtensionExpired(71, 72) && hasDepartureExtensionExpired(72, 72), "CE20 must offer final departure choices only when its 12-turn extension expires");
const finalDepartureChoice = restartConversationSession(extendedDeparture, ["やはり、もう行かなきゃ。"], { departure: "finalChoice" });
expect(finalDepartureChoice.mode === "conversation" && finalDepartureChoice.conversation.commandReady && finalDepartureChoice.conversation.departure === "finalChoice", "CE20 refusal and post-extension exit must keep the result page open with final choices");

console.log("Conversation core validation passed for Mait and Keith.");
