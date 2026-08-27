import {
  meetsEventConditions,
  resolveEventByPriority,
  type EventContext,
  type EventDefinition,
  type EventPage,
  type EventTextRun,
} from "./eventEngine";
import { assetUrl } from "./assets";
import {
  advanceWorldTurns,
  cancelPendingHaremDepartureForCharacter,
  createInitialGameState,
  type GameState,
} from "./state";
import {
  createPrologueEvent,
  createTournamentIntroductionEvent,
  worldIntroductionEvent,
} from "../content/story/opening";
import {
  MAIT_EVENT_IDS,
  createMaitFirstContactEvent,
  createMaitFixedEvent1,
  createMaitFixedEvent2,
  createMaitOtherDateEvent,
  createMaitReversePickupEvent,
  createMaitSleepingEvent,
  maitAvoidingEvent,
  maitBusyEvent,
  createMaitRivalBarrierEvent,
} from "../content/characters/03/events";
import { maitGreetingDialogue, resolveMaitReversePickupRate } from "../content/characters/03/dialogue";
import { keithContactDialogue, keithGreetingDialogue } from "../content/characters/04/dialogue";
import { createBusyContactEvent, createStandardFirstContactEvent, isDislikedContactApproach, isPreferredContactApproach, resolveStandardFirstContactImpression, resolveStandardFirstContactRate, resolveStandardSecondContactRate } from "./firstContact";
import { isCharacterWorking } from "./working";
import { resolveGreetingDialogue, type DialoguePageContent, type GreetingResolutionOptions } from "./dialogue";
import { DEFAULT_PROTAGONIST_NAME } from "../config/gameDefaults";

const text = (value: string): EventTextRun => ({ text: value });
const KEITH_EVENT_IDS = { firstContact: "keith-first-contact", busy: "keith-busy" } as const;

function createKeithFirstContactEvent(gameState: GameState, sourceLocationId: string): EventDefinition {
  return createStandardFirstContactEvent({
    id: KEITH_EVENT_IDS.firstContact,
    characterId: "04",
    unknown: keithContactDialogue.unknown,
    response: (state, approachId, afterRefusal) => afterRefusal ? keithContactDialogue.acceptedAfterRefusal : state && isPreferredContactApproach(state, "04", approachId) ? keithContactDialogue.acceptedPreferred : keithContactDialogue.acceptedDisliked,
    impression: (state, approachId) => {
      if (!state) return { page: keithContactDialogue.ordinary, affectionDelta: 0 };
      const result = resolveStandardFirstContactImpression(state, "04", approachId);
      return { page: keithContactDialogue[result.kind], affectionDelta: result.affectionDelta };
    },
    acquainted: keithContactDialogue.acquainted,
    profile: keithContactDialogue.profile,
    rejected: (wasRefused) => wasRefused ? keithContactDialogue.repeatedRejected : keithContactDialogue.rejected,
    secondRejected: () => keithContactDialogue.secondRejected,
    isHomeOrSleep: (state, locationId) => locationId === "keithHouse" || Boolean(state?.characters["04"].activity.sleeping),
    acceptanceRate: (state, approachId) => resolveStandardFirstContactRate(state, "04", approachId),
    secondAcceptanceRate: (state) => resolveStandardSecondContactRate(state, "04"),
    responseAffectionDelta: (state, approachId, afterRefusal) => afterRefusal || !state ? 0 : isPreferredContactApproach(state, "04", approachId) ? 3 : isDislikedContactApproach(state, "04", approachId) ? 0 : 1,
  }, gameState, sourceLocationId);
}

function createKeithBusyEvent(gameState: GameState): EventDefinition {
  return createBusyContactEvent(KEITH_EVENT_IDS.busy, "04", gameState, { accepted: keithContactDialogue.busyAccepted, refused: keithContactDialogue.busyRefused, repeatedRefused: keithContactDialogue.busyRepeatedRefused });
}
const red = (value: string): EventTextRun => ({ text: value, emphasis: "redBold" });
const guidePortrait = {
  imageUrl: assetUrl("assets/npcs/castle-guide.png"),
  faceIndex: 0,
  alt: "城の案内係",
  layout: "single" as const,
};
const guidePage = (lines: EventTextRun[][], speaker: string | null = "説明係"): EventPage =>
  speaker ? { speaker, lines, portrait: guidePortrait } : { lines };

const storyEvents: Record<string, EventDefinition> = {
  "castle-guide-tutorial": {
    id: "castle-guide-tutorial",
    priority: 10,
    presentation: "functionalNpc",
    defaultSceneId: "castleEntrance",
    startNodeId: "main-menu",
    conditions: [{ type: "location", locationId: "castleEntrance" }],
    nodes: {
      "main-menu": {
        id: "main-menu",
        pages: [
          guidePage([[{ text: "魔王候補様。" }], [{ text: "何でも聞いてください。" }], [{ text: "私はチュートリアル担当です。" }]]),
        ],
        choices: [
          { id: "harem", label: "男をハーレムに\n連れてくる方法", nextNodeId: "harem-intro" },
          { id: "magic", label: "魔法の使用", nextNodeId: "magic-intro" },
          { id: "teleport-search", label: "テレポートと\nサーチング", nextNodeId: "teleport-search" },
          { id: "training-room", label: "地下調教室とは", nextNodeId: "training-room" },
          { id: "save", label: "セーブの方法", nextNodeId: "save" },
          { id: "leave", label: "[聞かない]", endReason: "declined" },
        ],
      },
      "harem-intro": {
        id: "harem-intro",
        pages: [
          guidePage([[text("まず、魔王城から出て、")], [text("どこかの街へ行ってください。")]]),
          guidePage([[text("あなた様のお眼鏡にかなう男を見かけたら")], [text("話しかけてみて、自由にアプローチして、")], [text("親睦を深めてください。")]]),
        ],
        nextNodeId: "harem-menu",
      },
      "harem-menu": {
        id: "harem-menu",
        choices: [
          { id: "target", label: "アプローチ可能の対象", nextNodeId: "harem-target" },
          { id: "method", label: "具体的な方法", nextNodeId: "harem-method" },
          { id: "caution", label: "注意点", nextNodeId: "harem-caution" },
          { id: "understood", label: "[理解した]", nextNodeId: "harem-conclusion" },
        ],
      },
      "harem-target": {
        id: "harem-target",
        pages: [
          guidePage([[text("例えば……")]]),
          guidePage([[text("こういう風に単色に見える男は、")], [text("あなた様のお眼鏡にかなってない")], [text("モブ男、ということです。")]]),
          guidePage([[text("あなた様はきっと、そういうモブ男を")], [text("口説く気にはならないでしょう。")]]),
          guidePage([[red("※単色のモブキャラには")], [red("　アプローチできません。")], [red("　普通のカラーのキャラに")], [red("　アプローチできます。")]]),
        ],
        nextNodeId: "harem-menu",
      },
      "harem-method": {
        id: "harem-method",
        pages: [
          guidePage([[text("男との会話コマンドの中に")], [red("『正体を明かす』"), text("というのがあります。")]]),
          guidePage([[text("頃合いを見て、そのコマンドで")], [text("相手に正体を明かした後、")], [red("『シモベにする』"), text("という")], [text("コマンドが出てきます。")]]),
          guidePage([[text("もし順調に『シモベにする』ことに")], [text("成功したら、")], [text("その男は"), red("あなた様のシモベになって、")], [red("ハーレムで暮らす"), text("ようになります。")]]),
          guidePage([[text("試験のルール上、")], [text("強制的に相手をシモベに")], [text("することはできません。")], [text("相手に"), red("拒否されることもあります"), text("。")]]),
        ],
        nextNodeId: "harem-menu",
      },
      "harem-caution": {
        id: "harem-caution",
        pages: [
          guidePage([[text("『正体を明かす』『シモベにする』")], [text("といった魔王試験に関するコマンドは")], [red("人目のある場所ではできません"), text("。")]]),
          guidePage([[text("また、相手が")], [red("チャームに掛かっている状態"), text("では、")]]),
          guidePage([[text("ちゃんとした意志がありませんので、")], [text("その場合も魔王試験に関する話をするのは")], [red("禁止"), text("です。")]]),
          guidePage([[red("※人目がある時と")], [red("チャームの魔法を掛けた時は")], [red("　正体を明かすことも、")], [red("　シモベにすることもできません。")]], null),
        ],
        nextNodeId: "harem-menu",
      },
      "harem-conclusion": {
        id: "harem-conclusion",
        pages: [
          guidePage([[red("シモベにする＝")], [red("ハーレムに連れてくる"), text("…です。")]]),
          guidePage([[text("ハーレムの状態は、ハーレムにある")], [red("ピンク色の情報管理水晶"), text("で確認できます。")], [text("ぜひ一度自分のハーレムに")], [text("行ってみてください。")]]),
          guidePage([[text("あなた様のハーレムは"), red("ここから西")], [text("にあります。")]]),
        ],
        nextNodeId: "main-menu",
      },
      "magic-intro": {
        id: "magic-intro",
        pages: [
          guidePage([[text("ただの魔力勝負にならないように、")], [text("魔王試験期間での魔法の")], [text("使用は制限されます。")]]),
          guidePage([[text("しかし、全く使用できないという")], [text("わけではありません。")], [text("試験と関係のないことなら、")], [text("自由に使っても構いません。")]]),
          guidePage([[text("しかし、試験に関するあらゆることでは、")], [text("一定の使用量を越えてはなりません。")], [red("※初期の最大MPが100で、")], [red("　寝ることによって回復します。")]]),
        ],
        nextNodeId: "magic-menu",
      },
      "magic-menu": {
        id: "magic-menu",
        choices: [
          { id: "charm", label: "チャーム", nextNodeId: "magic-charm" },
          { id: "barrier", label: "バリア", nextNodeId: "magic-barrier" },
          { id: "absorb", label: "吸収", nextNodeId: "magic-absorb" },
          { id: "erase-existence", label: "存在を消す", nextNodeId: "magic-erase" },
          { id: "understood", label: "[理解した]", nextNodeId: "main-menu" },
        ],
      },
      "magic-charm": {
        id: "magic-charm",
        pages: [
          guidePage([[{ text: "使用量を越えないのであれば、" }], [{ text: "男にチャームを掛けても構いません。" }]]),
          guidePage([[{ text: "チャームがかかった男は" }], [{ text: "何をされても抵抗しないが、" }], [{ text: "その間の記憶が非常に曖昧になります。" }]]),
          guidePage([[{ text: "※チャーム中は親密度が", emphasis: "redBold" }], [{ text: "　殆ど上がりません。", emphasis: "redBold" }], [{ text: "　しかし体の開発度などは", emphasis: "redBold" }], [{ text: "　そのまま残ります。", emphasis: "redBold" }]]),
          guidePage([[{ text: "また、チャームの効力は" }], [{ text: "一定時間経つか朝になると消えます。" }]]),
        ],
        nextNodeId: "magic-menu",
      },
      "magic-barrier": {
        id: "magic-barrier",
        pages: [
          guidePage([[{ text: "男にバリアを張ることによって、" }], [{ text: "ライバルはその男に" }], [{ text: "接触できなくなります。" }]]),
          guidePage([[{ text: "あなた様の場合、" }], [{ text: "ライバルはつまりルイヴァ様です。" }]]),
          guidePage([[{ text: "バリアはルイヴァ様に" }], [{ text: "破られることもありますが、" }], [{ text: "バリアが破られたことを、" }], [{ text: "あなた様は感じ取るができます。" }]]),
          guidePage([[{ text: "つまり、ルイヴァ様が" }], [{ text: "誰に接触したかがわかります。" }], [{ text: "逆に、ルイヴァ様も" }], [{ text: "バリアを張ることがあります。" }]]),
          guidePage([[{ text: "ルイヴァ様のバリアで男に" }], [{ text: "接触できない場合は、" }], [{ text: "魔力を使ってバリアを" }], [{ text: "破ることができます。" }]]),
        ],
        nextNodeId: "magic-menu",
      },
      "magic-absorb": {
        id: "magic-absorb",
        pages: [
          guidePage([[text("目の前の男を吸収し、")], [text("消し去ることができます。")], [text("これをすると、その男は")], [text("この世から消えますが、")]]),
          guidePage([[text("あなた様のMPの上限が10上がります。")], [text("ただ、あまり吸収しまくると、")], [text("男がいなくなって試験にならないので、")], [text("使用にストップがかかることがあります。")]]),
        ],
        nextNodeId: "magic-menu",
      },
      "magic-erase": {
        id: "magic-erase",
        pages: [
          guidePage([[text("魔力で目の前の男を")], [text("消し去ることができます。")], [text("これをすると、その男は")], [text("この世から消えます。")]]),
          guidePage([[text("ライバルのシモベを消すと")], [text("有利になるかもしれません。")], [text("しかし、確実に報復されます。")]]),
          guidePage([[text("あまり消しまくると、")], [text("男がいなくなって試験に")], [text("ならないので、使用にストップが")], [text("かかることがあります。")]]),
        ],
        nextNodeId: "magic-menu",
      },
      "teleport-search": {
        id: "teleport-search",
        pages: [
          guidePage([[text("魔王城や一般ピープルが")], [text("いないところでは、")], [text("いつでもテレポートができます。")]]),
          guidePage([[red("※キーボード：Xキー　マウス：右クリック")], [red("　スマホ：二本指タップ")]]),
          guidePage([[text("一般ピープルがいるところでは、")], [text("面倒事を避けるために、")], [text("隠れてテレポートしなければ")], [text("なりません。")]]),
          guidePage([[text("このような……")]]),
          guidePage([[text("キラキラの目印があるところが")], [text("隠れてテレポートできる場所です。")]]),
          guidePage([[text("魔王城へは最初から")], [text("テレポートできますが、")], [text("他の場所は一度立ち寄らないと")], [text("そこに飛べません。")]]),
          guidePage([[text("サーチングは居場所を探知する魔法です。")], [text("基本的にどこでも使えます。")], [red("※キーボード：Xキー　マウス：右クリック")], [red("　スマホ：二本指タップ")]]),
          guidePage([[text("探知対象になるのは")], [text("一番最近に接触したか探知した")], [text("5人の男です。")]]),
        ],
        nextNodeId: "main-menu",
      },
      "training-room": {
        id: "training-room",
        pages: [
          guidePage([[text("ハーレムには地下調教室があります。")], [text("なんらかの方法で男を")], [text("そこに連れ込んで調教ができます。")]]),
          guidePage([[text("地下調教室に連れ込まれた男は")], [text("シモベではなく")], [text("試験の勝敗には関係ありません。")]]),
        ],
        nextNodeId: "main-menu",
      },
      save: {
        id: "save",
        pages: [guidePage([[text("ハーレムの自室にある本で")], [text("セーブできます。")], [text("各町の宿屋の受付でもセーブできます。")]])],
        nextNodeId: "main-menu",
      },
    },
  },
};

export type EncounterCandidateKind =
  | "barrier"
  | "otherDate"
  | "fixedEvent"
  | "miniEvent"
  | "sleeping"
  | "avoiding"
  | "busy"
  | "reversePickup"
  | "firstContact"
  | "conversationFallback";

export interface EncounterCandidateDiagnostic {
  id: string;
  priority: number;
  kind: EncounterCandidateKind;
  source: string;
  eligible: boolean;
  reason: string;
  selected: boolean;
}

interface EncounterCandidateRule extends Omit<EncounterCandidateDiagnostic, "selected"> {
  event: EventDefinition | null;
}

function isMaitSleeping(gameState: GameState, sourceLocationId: string) {
  const timeBandTurn = gameState.world.totalTurns % 96;
  return (
    gameState.characters["03"].activity.sleeping ||
    (sourceLocationId === "maitHome" &&
      !gameState.dailyFlags["mait.awakenedFromSleep"] &&
      (timeBandTurn >= 84 || timeBandTurn < 24))
  );
}

function resolveMaitEncounterRules(
  gameState: GameState,
  sourceLocationId: string,
): EncounterCandidateRule[] {
  const character = gameState.characters["03"];
  const protagonistName = gameState.protagonist.name || DEFAULT_PROTAGONIST_NAME;
  const anotherCharacterIsDating = Object.values(gameState.characters).some(
    (candidate) => candidate.characterId !== "03" && candidate.activity.datingProtagonist,
  );
  const sleeping = isMaitSleeping(gameState, sourceLocationId);
  const busy = character.activity.datingProtagonist || character.activity.inPrivateInteraction;
  const fixedEvent1Available =
    sourceLocationId === "quingTown" &&
    !character.eventProgress.maitFixedEvent1Completed &&
    !character.relationship.charmed &&
    !character.daily.talkedInCurrentTimeBand &&
    !["sad", "fear", "displeased"].includes(character.mood) &&
    character.parameters.affection > 14;
  const fixedEvent2Available =
    sourceLocationId === "quingTown" &&
    Boolean(character.eventProgress.maitFixedEvent1Completed) &&
    !character.eventProgress.maitFixedEvent2Completed &&
    !character.relationship.charmed &&
    !character.daily.talkedInCurrentTimeBand &&
    !["sad", "fear", "displeased"].includes(character.mood) &&
    character.parameters.affection > 39;
  const reversePickupAvailable =
    sourceLocationId === "quingTown" &&
    !character.relationship.acquainted &&
    !character.relationship.ignoredReversePickup;
  const reversePickupSelected =
    reversePickupAvailable && Math.random() * 100 < resolveMaitReversePickupRate(gameState);
  const contactEvent = !character.relationship.acquainted
    ? reversePickupSelected
      ? createMaitReversePickupEvent(protagonistName, gameState)
      : createMaitFirstContactEvent(protagonistName, gameState, sourceLocationId)
    : null;
  const rules: EncounterCandidateRule[] = [
    {
      id: MAIT_EVENT_IDS.rivalBarrier,
      priority: 1000,
      kind: "barrier",
      source: "CE 57：ルイヴァのバリア判定",
      eligible: character.relationship.rivalBarrier,
      reason: character.relationship.rivalBarrier
        ? "characters.03.relationship.rivalBarrier = true"
        : "characters.03.relationship.rivalBarrier = false",
      event: createMaitRivalBarrierEvent(gameState),
    },
    {
      id: MAIT_EVENT_IDS.otherDate,
      priority: 900,
      kind: "otherDate",
      source: "CE 57／CE 126：他人とデート中の主人公への接触",
      eligible: anotherCharacterIsDating && !character.activity.datingProtagonist,
      reason: anotherCharacterIsDating
        ? character.activity.datingProtagonist
          ? "characters.03.activity.datingProtagonist = true"
          : "another character activity.datingProtagonist = true"
        : "no other character is datingProtagonist",
      event: createMaitOtherDateEvent(gameState),
    },
    {
      id: MAIT_EVENT_IDS.fixedEvent1,
      priority: 800,
      kind: "fixedEvent",
      source: "Map004 E3 P0 → E31：マイト固定イベント1",
      eligible: fixedEvent1Available,
      reason: fixedEvent1Available
        ? "event 1 prerequisites are satisfied"
        : "requires quingTown, unfinished event 1, affection > 14, first talk in time band, and no charm/negative mood",
      event: createMaitFixedEvent1(),
    },
    {
      id: MAIT_EVENT_IDS.fixedEvent2,
      priority: 800,
      kind: "fixedEvent",
      source: "Map004 E2 P2 → E32：マイト固定イベント2",
      eligible: fixedEvent2Available,
      reason: fixedEvent2Available
        ? "event 2 prerequisites are satisfied"
        : "requires quingTown, completed event 1, affection > 39, first talk in time band, and no charm/negative mood",
      event: createMaitFixedEvent2(gameState),
    },
    {
      id: MAIT_EVENT_IDS.sleeping,
      priority: 700,
      kind: "sleeping",
      source: "CE 2／Map102 E2：就寝中",
      eligible: sleeping,
      reason: sleeping
        ? "sleeping state or Mait home sleeping time is active"
        : "sleeping condition is inactive",
      event: createMaitSleepingEvent(gameState),
    },
    {
      id: MAIT_EVENT_IDS.avoiding,
      priority: 600,
      kind: "avoiding",
      source: "CE 2：主人公を避ける",
      eligible: character.relationship.avoidsProtagonist,
      reason: `characters.03.relationship.avoidsProtagonist = ${character.relationship.avoidsProtagonist}`,
      event: maitAvoidingEvent,
    },
    {
      id: MAIT_EVENT_IDS.busy,
      priority: 500,
      kind: "busy",
      source: "CE 2：デート／個別行動中",
      eligible: busy,
      reason: busy
        ? "characters.03.activity.datingProtagonist or inPrivateInteraction = true"
        : "busy activity flags are false",
      event: maitBusyEvent,
    },
    {
      id: "mait-unacquainted-contact",
      priority: 100,
      kind: reversePickupSelected ? "reversePickup" : "firstContact",
      source: reversePickupSelected
        ? "Map004 E3 → CE 57 → CE 2 → CE 11：逆ナン"
        : "CE 2 → CE 12：通常の初回搭話（逆ナン不成立後）",
      eligible: !character.relationship.acquainted,
      reason: !reversePickupAvailable
        ? "unacquainted contact entry: reverse-pickup condition is inactive; use ordinary first contact"
        : `unacquainted contact entry: reverse-pickup roll ${reversePickupSelected ? "succeeded" : "failed"}; selected ${reversePickupSelected ? "reverse pickup" : "ordinary first contact"}`,
      event: contactEvent,
    },
    {
      id: "mait-conversation-fallback",
      priority: 0,
      kind: "conversationFallback",
      source: "CE 128 → CE 2：一般会話 fallback",
      eligible: character.relationship.acquainted,
      reason: `characters.03.relationship.acquainted = ${character.relationship.acquainted}`,
      event: null,
    },
  ];
  return rules.sort(
    (left, right) => right.priority - left.priority || left.id.localeCompare(right.id),
  );
}

/** CE57 → CE12/CE15 common entry, with Keith's schedule-derived work condition. */
function resolveKeithEncounterRules(
  gameState: GameState,
  sourceLocationId: string,
): EncounterCandidateRule[] {
  const character = gameState.characters["04"];
  const working = isCharacterWorking(gameState, "04");
  const firstContact = !character.relationship.acquainted;
  return [
    {
      id: KEITH_EVENT_IDS.firstContact,
      priority: 100,
      kind: "firstContact",
      source: "CE57 → CE12：通常の初回搭話",
      eligible: firstContact,
      reason: `characters.04.relationship.acquainted = ${character.relationship.acquainted}`,
      event: firstContact ? createKeithFirstContactEvent(gameState, sourceLocationId) : null,
    },
    {
      id: KEITH_EVENT_IDS.busy,
      priority: 50,
      kind: "busy",
      source: "CE57 → CE15：勤務中の知り合いへの接触",
      eligible: !firstContact && working,
      reason: working ? "current schedule placement has legacy work outfit 2" : "current schedule placement is not work",
      event: !firstContact && working ? createKeithBusyEvent(gameState) : null,
    },
    {
      id: "keith-conversation-fallback",
      priority: 0,
      kind: "conversationFallback",
      source: "CE128 → CE2：一般会話 fallback",
      eligible: character.relationship.acquainted && !working,
      reason: character.relationship.acquainted ? "acquainted and not in work branch" : "not acquainted",
      event: null,
    },
  ];
}

function resolveCharacterEncounterRules(
  characterId: string,
  gameState: GameState,
  sourceLocationId: string,
) {
  return characterId === "03"
    ? resolveMaitEncounterRules(gameState, sourceLocationId)
    : characterId === "04"
      ? resolveKeithEncounterRules(gameState, sourceLocationId)
      : [];
}

export function inspectCharacterEncounterCandidates(
  characterId: string,
  gameState: GameState,
  sourceLocationId: string,
): EncounterCandidateDiagnostic[] {
  const context: EventContext = {
    primaryCharacterId: characterId,
    secondaryCharacterIds: [],
    sourceLocationId,
  };
  const rules = resolveCharacterEncounterRules(characterId, gameState, sourceLocationId);
  const selectedRule = rules.find((rule) =>
    rule.eligible && (!rule.event || meetsEventConditions(rule.event.conditions, gameState, context)),
  );
  return rules.map((rule) => {
    const { event: _event, ...diagnostic } = rule;
    return {
      ...diagnostic,
      selected: rule === selectedRule,
    };
  });
}

export function getEventDefinition(
  eventId: string,
  gameState?: GameState,
  sourceLocationId?: string,
) {
  if (eventId === MAIT_EVENT_IDS.firstContact && gameState) {
    return createMaitFirstContactEvent(
      gameState.protagonist.name || DEFAULT_PROTAGONIST_NAME,
      gameState,
      gameState.world.locationId,
    );
  }
  if (eventId === MAIT_EVENT_IDS.reversePickup && gameState) {
    return createMaitReversePickupEvent(gameState.protagonist.name || DEFAULT_PROTAGONIST_NAME, gameState);
  }
  if (eventId === KEITH_EVENT_IDS.firstContact && gameState) {
    return createKeithFirstContactEvent(
      gameState,
      sourceLocationId ?? gameState.world.locationId,
    );
  }
  if (eventId === KEITH_EVENT_IDS.busy && gameState) {
    return createKeithBusyEvent(gameState);
  }
  return storyEvents[eventId] ??
    (eventId === MAIT_EVENT_IDS.rivalBarrier ? createMaitRivalBarrierEvent(gameState) : null) ??
    (eventId === MAIT_EVENT_IDS.otherDate ? createMaitOtherDateEvent(gameState) : null) ??
    (eventId === MAIT_EVENT_IDS.fixedEvent1 ? createMaitFixedEvent1() : null) ??
    (eventId === MAIT_EVENT_IDS.fixedEvent2 ? createMaitFixedEvent2(gameState) : null) ??
    (eventId === MAIT_EVENT_IDS.sleeping ? createMaitSleepingEvent(gameState) : null) ??
    (eventId === MAIT_EVENT_IDS.busy ? maitBusyEvent : null) ??
    (eventId === MAIT_EVENT_IDS.avoiding ? maitAvoidingEvent : null);
}

export function getDialogueLayoutCheckEvents() {
  const highRelationState = createInitialGameState();
  highRelationState.characters["03"].parameters.affection = 40;
  const keithAfterRefusalState = createInitialGameState();
  keithAfterRefusalState.characters["04"].relationship.refusedApproach = true;
  return [
    worldIntroductionEvent,
    createTournamentIntroductionEvent("主人公"),
    createPrologueEvent("主人公"),
    ...Object.values(storyEvents),
    createMaitRivalBarrierEvent(),
    createMaitOtherDateEvent(),
    createMaitOtherDateEvent(highRelationState),
    createMaitFixedEvent1(),
    createMaitFixedEvent2(),
    createMaitSleepingEvent(),
    maitBusyEvent,
    maitAvoidingEvent,
    createMaitFirstContactEvent("主人公"),
    createMaitReversePickupEvent("主人公"),
    createKeithFirstContactEvent(createInitialGameState(), "castleFront"),
    createKeithFirstContactEvent(keithAfterRefusalState, "castleFront"),
    createKeithBusyEvent(createInitialGameState()),
  ];
}

export function resolveCharacterEncounter(
  characterId: string,
  gameState: GameState,
  sourceLocationId: string,
) {
  const context: EventContext = {
    primaryCharacterId: characterId,
    secondaryCharacterIds: [],
    sourceLocationId,
  };
  const candidates = resolveCharacterEncounterRules(characterId, gameState, sourceLocationId)
    .filter((candidate) => candidate.eligible && candidate.event)
    .map((candidate) => candidate.event!);
  return resolveEventByPriority(candidates, gameState, context);
}

export function resolveCharacterGreeting(
  characterId: string,
  gameState: GameState,
  endingAfterGreeting = false,
  options: GreetingResolutionOptions = {},
): DialoguePageContent[] {
  if (characterId === "03") return resolveGreetingDialogue(gameState, characterId, maitGreetingDialogue, endingAfterGreeting, options);
  if (characterId === "04") return resolveGreetingDialogue(gameState, characterId, keithGreetingDialogue, endingAfterGreeting, options);
  return [{ lines: [[{ text: "……" }], [{ text: "…………" }]] }];
}

/** CE63 is shared in timing; each character supplies only its verified farewell text. */
export function resolveCharacterFarewell(characterId: string): DialoguePageContent[] {
  const page = characterId === "03"
    ? maitGreetingDialogue.createFarewellPage?.()
    : characterId === "04"
      ? keithGreetingDialogue.createFarewellPage?.()
      : undefined;
  return page ? [page] : [{ lines: [[{ text: "……" }]] }];
}

export function prepareCharacterConversation(
  gameState: GameState,
  characterId: string,
) {
  const character = gameState.characters[characterId];
  if (!character) throw new Error(`Unknown characterId: ${characterId}`);
  const departureCancelled = cancelPendingHaremDepartureForCharacter(
    gameState,
    characterId,
  );
  const prepared = {
    ...departureCancelled,
    characters: {
      ...departureCancelled.characters,
      [characterId]: {
        ...character,
        daily: {
          ...character.daily,
          talked: true,
          talkedInCurrentTimeBand: true,
        },
      },
    },
  };
  return advanceWorldTurns(prepared, 1);
}
