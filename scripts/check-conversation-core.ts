import { resolveConversationCommand, isConversationCommandAvailable, type CharacterConversationDialogue, type ConversationCommandId } from "../src/game/conversation";
import { maitConversationDialogue } from "../src/content/characters/03/dialogue";
import { keithConversationDialogue } from "../src/content/characters/04/dialogue";
import { setLocationPrivacy, travelToLocation } from "../src/game/explorationRules";
import { migrateGameState } from "../src/game/stateMigration";
import { resolveAtmosphere } from "../src/game/atmosphere";
import { WorldPresence } from "../src/game/worldPresence";
import { advanceConversationSession, createConversationSession, createInteraction, restartConversationSession } from "../src/game/runtime";
import { advanceWorldTurns, createInitialGameState, type GameState, type RandomSource } from "../src/game/state";
import { DEFAULT_PROTAGONIST_NAME } from "../src/config/gameDefaults";
import { maitGreetingDialogue } from "../src/content/characters/03/dialogue";
import { keithGreetingDialogue } from "../src/content/characters/04/dialogue";
import { areDialoguePagesIdentical, resolveGreetingDialogue, resolveGreetingRelationshipType } from "../src/game/dialogue";

const deterministicRandom: RandomSource = { nextIntInclusive: (minimum) => minimum };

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
const legacyBlankNameState = structuredClone(unnamedState);
legacyBlankNameState.protagonist.name = "";
legacyBlankNameState.characters["03"].parameters.affection = 30;
const greetingText = resolveGreetingDialogue(legacyBlankNameState, "03", maitGreetingDialogue).flatMap((page) => page.lines.flat()).map((run) => run.text).join("\n");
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
  const dialogue = characterId === "03" ? maitGreetingDialogue : keithGreetingDialogue;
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
  resolveGreetingDialogue(withCharacter(maitBase, "03", { daily: { ...maitBase.characters["03"].daily, talked: true } }), "03", maitGreetingDialogue, false, { locationId: "brothelCabaretTavern", alreadyTalkedToday: true }).some((page) => page.lines.flat().some((run) => run.text.includes("また会ったね。"))),
  "CE9's repeat greeting must remain active outside the legacy Map107 room exception",
);
const mondayAtSeventeen = { ...maitBase, world: { ...maitBase.world, totalTurns: 68 } };
const keithWorkPlacement = WorldPresence.refreshAll(mondayAtSeventeen).getCharacterPlacement("04");
expect(keithWorkPlacement?.kind === "location" && keithWorkPlacement.locationId === "quingTownGate", "Keith Monday 17:00 must be present at the legacy Map011 work location");
expect(keithWorkPlacement?.kind === "location" && keithWorkPlacement.outfitId === "2", "Keith Monday 17:00 must use the legacy work portrait variant");

function dialogueFor(characterId: "03" | "04"): CharacterConversationDialogue {
  return characterId === "03" ? maitConversationDialogue : keithConversationDialogue;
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
  }

  const trend = resolveConversationCommand(social, characterId, "talk:trend", dialogueFor(characterId), { random: deterministicRandom });
  expect(trend.commandId === "talk:trend" && trend.pages.length === 1, `${characterId}: player-selected trend talk must return one CE24 inline message`);
  expect(trend.pages[0].lines.flat().some((run) => run.emphasis === "narration"), `${characterId}: CE31 result narration must share the reply's message box`);
  expect(!trend.pages[0].lines.flat().some((run) => run.text === dialogueFor(characterId).talk.trend.variants[0].lines[0]), `${characterId}: player-selected trend talk must not show actor-initiated trend text`);
  const activeTrendTopic = resolveConversationCommand(social, characterId, "talk:trend", dialogueFor(characterId), { actorInitiated: true, random: deterministicRandom });
  expect(activeTrendTopic.pages.length === 1 && activeTrendTopic.pages[0].lines.flat().some((run) => run.text === dialogueFor(characterId).talk.trend.variants[0].lines[0]), `${characterId}: actor-initiated trend talk must show only its specific CE26 text`);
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
    expect(repeatedTalk.outcome === "repeat" && repeatedTalk.excitement === 30, `${characterId}: consecutive ${topicId} talk must use its legacy repeat result`);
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
    usedPlaceSpecific: firstPlace.usedPlaceSpecific, random: deterministicRandom,
  });
  expect(laterPlace.pages.length === 1 && laterPlace.pages[0].lines.flat().some((run) => run.emphasis === "narration"), `${characterId}: later place talk must fall through to CE31 in one inline message`);

  const talkBaseline = withCharacter(base, characterId, {
    parameters: { ...character.parameters, affection: 0, desire: 0, submission: 0 },
    mood: "normal",
  });
  const baselineTrend = resolveConversationCommand(talkBaseline, characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  const happySceneTrend = resolveConversationCommand(talkBaseline, characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "happy", random: deterministicRandom });
  const romanticSceneTrend = resolveConversationCommand(talkBaseline, characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "romantic", random: deterministicRandom });
  const negativeSceneTrend = resolveConversationCommand(talkBaseline, characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "sad", random: deterministicRandom });
  const sadTargetTrend = resolveConversationCommand(withCharacter(talkBaseline, characterId, { mood: "sad" }), characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  expect(happySceneTrend.excitement === baselineTrend.excitement + 10, `${characterId}: CE30 scene happiness must be independent +10`);
  expect(romanticSceneTrend.excitement === baselineTrend.excitement + 5 && negativeSceneTrend.excitement === baselineTrend.excitement - 10, `${characterId}: CE22's romantic and negative atmospheres must map to CE30's +5 and -10`);
  expect(sadTargetTrend.excitement === baselineTrend.excitement - 10, `${characterId}: CE30 target sadness must be independent -10`);
  const activeProtagonist = { ...talkBaseline, protagonist: { ...talkBaseline.protagonist, activityAxis: 100 } };
  const activeTrend = resolveConversationCommand(activeProtagonist, characterId, "talk:trend", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  const activeHobby = resolveConversationCommand(activeProtagonist, characterId, "talk:hobby", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  const baselineHobby = resolveConversationCommand(talkBaseline, characterId, "talk:hobby", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  expect(activeTrend.excitement === baselineTrend.excitement + 20 && activeHobby.excitement === baselineHobby.excitement - 20, `${characterId}: CE30 must use protagonist activity axis, not target B development`);

  const gentle = resolveConversationCommand(social, characterId, "touch:gentle", dialogueFor(characterId), { random: deterministicRandom });
  expect(gentle.outcome === "headpat", `${characterId}: gentle touch must use the CE33 accepted branch under the fixed state`);

  const hugState = withCharacter(social, characterId, {
    parameters: { ...social.characters[characterId].parameters, affection: 60, desire: 60, submission: 60 },
  });
  const hug = resolveConversationCommand(hugState, characterId, "touch:hug", dialogueFor(characterId), { random: deterministicRandom });
  expect(hug.outcome === "fluttered", `${characterId}: hug must use the CE33 fluttered branch under the fixed state`);

  const secludedKiss = resolveConversationCommand(social, characterId, "touch:kiss", dialogueFor(characterId), { excitement: 60, locationPrivacy: "secluded", random: deterministicRandom });
  expect(secludedKiss.outcome === "accepted" && secludedKiss.gameState.characters[characterId].relationship.hasKissedProtagonist, `${characterId}: secluded kiss must take CE33's accepted branch and record the kiss`);
  const publicKiss = resolveConversationCommand(social, characterId, "touch:kiss", dialogueFor(characterId), { excitement: 60, locationPrivacy: "public", random: deterministicRandom });
  expect(publicKiss.outcome === "publicRejected" && !publicKiss.gameState.characters[characterId].relationship.hasKissedProtagonist, `${characterId}: public kiss must take CE33's 人目 branch without recording a kiss`);

  const tease = resolveConversationCommand(social, characterId, "tease:light", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  expect(tease.outcome === "accepted", `${characterId}: tease must use CE37's unaveraged M development + submission + affection score`);
  const romanticTease = resolveConversationCommand(social, characterId, "tease:light", dialogueFor(characterId), { atmosphere: "romantic", random: deterministicRandom });
  const negativeTease = resolveConversationCommand(social, characterId, "tease:light", dialogueFor(characterId), { atmosphere: "sad", random: deterministicRandom });
  expect(romanticTease.excitement === tease.excitement + 5 && negativeTease.excitement === tease.excitement - 5, `${characterId}: CE22's romantic and negative atmospheres must map to CE37's +5 and -5`);

  const scoldState = withCharacter(social, characterId, {
    parameters: { ...social.characters[characterId].parameters, affection: 80, submission: 40, desire: 150 },
  });
  const scold = resolveConversationCommand(scoldState, characterId, "tease:scold", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  expect(scold.outcome === "aroused" && scold.gameState.protagonist.arousal === 2, `${characterId}: scolding must preserve CE37's M-development/desire success branch and V41 effect`);

  const hurt = resolveConversationCommand(scoldState, characterId, "tease:hurt", dialogueFor(characterId), { atmosphere: "normal", random: deterministicRandom });
  expect(hurt.outcome === "aroused" && hurt.gameState.protagonist.arousal === 2, `${characterId}: hurting must preserve CE37's 150-point arousal branch`);

  const eroticPublicState = withCharacter(social, characterId, {
    parameters: { ...social.characters[characterId].parameters, affection: 60, submission: 30, desire: 100 },
  });
  const eroticPublic = resolveConversationCommand(eroticPublicState, characterId, "tease:eroticCommand", dialogueFor(characterId), { locationPrivacy: "public", atmosphere: "normal", random: deterministicRandom });
  const eroticSecluded = resolveConversationCommand(eroticPublicState, characterId, "tease:eroticCommand", dialogueFor(characterId), { locationPrivacy: "secluded", atmosphere: "normal", random: deterministicRandom });
  expect(eroticPublic.outcome === "deflect" && eroticSecluded.outcome === "aroused" && eroticSecluded.gameState.protagonist.arousal === 3, `${characterId}: erotic command must apply CE37's secluded +20 after low-result branches`);

  const eroticObey = resolveConversationCommand(withCharacter(social, characterId, {
    parameters: { ...social.characters[characterId].parameters, affection: 80, submission: 30, desire: 0 },
  }), characterId, "tease:eroticCommand", dialogueFor(characterId), { locationPrivacy: "public", atmosphere: "normal", random: deterministicRandom });
  expect(eroticObey.outcome === "obey" && eroticObey.gameState.characters[characterId].parameters.development.m === social.characters[characterId].parameters.development.m + 1, `${characterId}: erotic command's CE37 V25=1 branch must add M development`);

  const humiliating = resolveConversationCommand(withCharacter(social, characterId, {
    parameters: { ...social.characters[characterId].parameters, affection: 80, submission: 30, desire: 150 },
  }), characterId, "tease:humiliatingCommand", dialogueFor(characterId), { locationPrivacy: "secluded", atmosphere: "normal", random: deterministicRandom });
  expect(humiliating.outcome === "aroused" && humiliating.gameState.protagonist.arousal === 2, `${characterId}: humiliating command must preserve its secluded threshold and V41 effect`);

  const joking = resolveConversationCommand(social, characterId, "love:joking", dialogueFor(characterId), { random: deterministicRandom });
  expect(joking.outcome === "fluttered", `${characterId}: joking declaration must use CE36's high-affection result`);

  const pressureState = withCharacter(social, characterId, {
    parameters: { ...social.characters[characterId].parameters, affection: 90, development: { ...social.characters[characterId].parameters.development, m: 61 } },
    mood: "sad",
  });
  const pressure = resolveConversationCommand(pressureState, characterId, "love:pressure", dialogueFor(characterId), { random: deterministicRandom });
  expect(pressure.outcome === "fluttered", `${characterId}: pressure declaration must require both its high row and M development > 60`);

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
  protagonist: { arousal?: number };
  world: { locationPrivacy?: "public" | "secluded" };
  characters: Record<string, { relationship: { ignoredReversePickup?: boolean } }>;
};
versionEightSave.schemaVersion = 8;
delete versionEightSave.protagonist.arousal;
delete versionEightSave.world.locationPrivacy;
for (const character of Object.values(versionEightSave.characters)) delete character.relationship.ignoredReversePickup;
const migratedVersionEight = migrateGameState(versionEightSave);
expect(migratedVersionEight.schemaVersion === 11 && migratedVersionEight.protagonist.arousal === 0 && migratedVersionEight.world.locationPrivacy === "public", "a version 8 save must migrate through privacy and arousal states to version 11");
expect(Object.values(migratedVersionEight.characters).every((character) => character.relationship.ignoredReversePickup === false), "a version 8 save must retain its version 9 relationship migration before later state migrations");

function atmosphereFor(moods: Readonly<Record<string, GameState["characters"][string]["mood"]>>, primaryCharacterId: string | null) {
  const state = createInitialGameState({ random: deterministicRandom });
  for (const [characterId, mood] of Object.entries(moods)) state.characters[characterId].mood = mood;
  const presence = { getCharactersAt: () => Object.keys(moods) } as unknown as WorldPresence;
  return resolveAtmosphere(state, presence, "castleFront", primaryCharacterId);
}

expect(atmosphereFor({ "03": "happy", "04": "sad" }, "03") === "sad", "CE22 must let a positive/negative tie resolve to the negative local atmosphere, even when the speaker is happy");
expect(atmosphereFor({ "03": "happy", "04": "happy", "05": "sad" }, "03") === "happy", "CE22 must let the local positive majority select the speaker's happy atmosphere");
expect(atmosphereFor({ "03": "normal", "04": "fluttered", "05": "fluttered", "06": "happy" }, "03") === "romantic", "CE22 must select the local fluttered majority when the speaker has no positive mood");
expect(atmosphereFor({ "03": "displeased", "04": "sad" }, "03") === "sad", "CE22's sad and displeased characters must share the negative web atmosphere");
expect(atmosphereFor({ "03": "erotic", "04": "erotic" }, "03") === "desire", "CE22 must preserve the all-erotic atmosphere");
expect(atmosphereFor({ "03": "happy", "04": "fear" }, "03") === "fear", "CE22 fear must override every other local mood");

const conversationInteraction = createInteraction("03", "maitHome");
const inlineSession = createConversationSession(conversationInteraction, ["あ、主人公。", "ちょっとおしゃべりでもする？"], { id: "03", name: "マイト", portraitLabel: "M" });
expect(inlineSession.mode === "conversation" && !inlineSession.conversation.commandReady, "a multi-page greeting must wait until its final page");
const inlineFinalPage = advanceConversationSession(inlineSession);
expect(inlineFinalPage.mode === "conversation" && inlineFinalPage.conversation.pageIndex === 1 && inlineFinalPage.conversation.commandReady, "the final greeting page must show choices without another dialogue advance");
const onePageSession = createConversationSession(conversationInteraction, ["ちょっとおしゃべりでもする？"], { id: "03", name: "マイト", portraitLabel: "M" });
expect(onePageSession.mode === "conversation" && onePageSession.conversation.commandReady, "a one-page greeting must show choices immediately");
const restarted = restartConversationSession(inlineFinalPage, ["──話は盛り上がった。\nまた話そう。"]);
expect(restarted.mode === "conversation" && restarted.conversation.commandReady, "a command result's one V4–V7 message must show the next command menu inline");

console.log("Conversation core validation passed for Mait and Keith.");
