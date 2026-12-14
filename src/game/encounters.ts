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
import { getAllCharacterDialogueModules, getCharacterDialogue } from "../content/characters/interactionRegistry";
import { createBusyContactEvent, createStandardFirstContactEvent, isDislikedContactApproach, isPreferredContactApproach, resolveReversePickupRate, resolveStandardFirstContactImpression, resolveStandardFirstContactRate, resolveStandardSecondContactRate } from "./firstContact";
import { createAvoidingContactEvent } from "./avoidance";
import { isCharacterOnDuty } from "./working";
import { resolveGreetingDialogue, type DialoguePageContent, type GreetingResolutionOptions } from "./dialogue";
import { characterScheduleDefinitions } from "../content/characters/scheduleRegistry";
import { isScheduleHomeLocation, type CharacterPresenceContext } from "./schedule";
import { createSleepContactEvent, isCharacterSleeping, sleepContactEventId } from "./sleeping";
import { CharacterEventModules } from "../content/characters/characterEventManifest.generated";
import { getDateAdmissionEvent } from "./dateAdmissions";
import type { CharacterEncounterKind, CharacterEncounterRule, CharacterEventModule } from "../content/characters/eventContract";
import { resolveAtmosphere } from "./atmosphere";
import { WorldPresence } from "./worldPresence";
import { createRivalBarrierEvent, rivalBarrierEventId } from "./characterMagicEvents";
import { characterIds } from "./characterCatalog";

const text = (value: string): EventTextRun => ({ text: value });
function createCommonFirstContactEvent(characterId: string, gameState: GameState, sourceLocationId: string, sleeping = false): EventDefinition | null {
  const contact = getCharacterDialogue(characterId, "ContactDialogue");
  if (!contact) return null;
  return createStandardFirstContactEvent({
    id: contact.eventId,
    characterId,
    unknown: contact.unknown,
    response: (state, approachId, afterRefusal) => afterRefusal
      ? contact.acceptedAfterRefusal
      : state && isPreferredContactApproach(state, characterId, approachId)
        ? contact.acceptedPreferred
        : state && isDislikedContactApproach(state, characterId, approachId)
          ? contact.acceptedDisliked
          : contact.acceptedNeutral,
    impression: (state, approachId) => {
      if (!state) return { page: contact.impression.ordinary, affectionDelta: 0 };
      const result = resolveStandardFirstContactImpression(state, characterId, approachId);
      return { page: contact.impression[result.kind], affectionDelta: result.affectionDelta };
    },
    acquainted: contact.acquainted,
    profile: contact.profile,
    rejected: (wasRefused, homeOrSleep) => wasRefused
      ? contact.repeatedRejected
      : homeOrSleep ? contact.rejectedHomeOrSleep : contact.rejected,
    secondRejected: (homeOrSleep) => homeOrSleep ? contact.repeatedRejectedHomeOrSleep : contact.secondRejected,
    isHomeOrSleep: (state, locationId) => isScheduleHomeLocation(characterScheduleDefinitions[characterId], locationId ?? undefined)
      || Boolean(state && isCharacterSleeping(state, characterId)),
    acceptanceRate: (state, approachId, locationId) => resolveStandardFirstContactRate(state, characterId, approachId, locationId),
    secondAcceptanceRate: (state, locationId) => resolveStandardSecondContactRate(state, characterId, locationId),
    responseAffectionDelta: (state, approachId, afterRefusal) => afterRefusal || !state
      ? 0
      : isPreferredContactApproach(state, characterId, approachId)
        ? 3
        : isDislikedContactApproach(state, characterId, approachId) ? 0 : 1,
  }, gameState, sourceLocationId, { sleeping, promptPage: sleeping ? contact.sleep?.unknown : undefined });
}

export function createCommonSleepContactEvent(characterId: string, gameState: GameState, sourceLocationId: string) {
  const firstContact = createCommonFirstContactEvent(characterId, gameState, sourceLocationId, true);
  return firstContact && getCharacterDialogue(characterId, "ContactDialogue")?.sleep
    ? createSleepContactEvent(
        characterId,
        gameState,
        firstContact,
        (nextState, sleeping) => resolveAtmosphere(
          nextState,
          WorldPresence.refreshAll(nextState),
          sourceLocationId,
          characterId,
          sleeping ? [] : [characterId],
        ),
      ) : null;
}

function createCommonAvoidingEvent(
  eventId: string,
  characterId: string,
  gameState: GameState,
  sourceLocationId: string,
) {
  return createAvoidingContactEvent(
    eventId,
    characterId,
    gameState,
    (nextState, sleeping) => resolveAtmosphere(
      nextState,
      WorldPresence.refreshAll(nextState),
      sourceLocationId,
      characterId,
      sleeping ? [] : [characterId],
    ),
  );
}

function createCommonBusyEvent(characterId: string, gameState: GameState): EventDefinition | null {
  const contact = getCharacterDialogue(characterId, "ContactDialogue");
  if (!contact?.busy || !contact.busyEventId) return null;
  return createBusyContactEvent(contact.busyEventId, characterId, gameState, contact.busy);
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

export type EncounterCandidateKind = CharacterEncounterKind;

export interface EncounterCandidateDiagnostic extends Omit<CharacterEncounterRule, "event"> {
  selected: boolean;
}

type EncounterCandidateRule = CharacterEncounterRule;

/** CE57 → CE12/CE15 common entry, with Keith's schedule-derived work condition. */
function resolveCommonEncounterRules(
  characterId: string,
  gameState: GameState,
  sourceLocationId: string,
  presenceContext: CharacterPresenceContext = {},
): EncounterCandidateRule[] {
  const character = gameState.characters[characterId];
  const contact = getCharacterDialogue(characterId, "ContactDialogue");
  if (!character) return [];
  const barrierRule: EncounterCandidateRule = {
    id: rivalBarrierEventId(characterId), priority: 1000, kind: "barrier", source: "CE57 cmd5–29：共通バリア接触",
    eligible: character.relationship.rivalBarrier,
    reason: `relationship.rivalBarrier=${character.relationship.rivalBarrier}`,
    event: createRivalBarrierEvent(characterId, gameState),
  };
  if (!contact) return [barrierRule];
  // An escorted partner stays available for conversation. The stored outfit
  // remains fixed even if the ordinary placement moves into a duty slot.
  const escortedContact = presenceContext.privateInteractionCharacterId === characterId
    || (presenceContext.dateCompanionCharacterId === characterId && presenceContext.dateConversationCharacterId === characterId);
  const onDuty = !escortedContact && isCharacterOnDuty(gameState, characterId);
  const otherwiseBusy = (presenceContext.dateCompanionCharacterId === characterId
      && presenceContext.dateConversationCharacterId !== characterId);
  const firstContact = !character.relationship.acquainted;
  const avoiding = character.relationship.avoidsProtagonist && Boolean(contact.avoiding);
  return [
    barrierRule,
    {
      id: sleepContactEventId(characterId), priority: 700, kind: "sleeping",
      source: "CE2 → CE66／CE12：共通睡眠接觸",
      eligible: Boolean(contact.sleep) && isCharacterSleeping(gameState, characterId),
      reason: `shared schedule/activity sleep=${isCharacterSleeping(gameState, characterId)}`,
      event: contact.sleep ? createCommonSleepContactEvent(characterId, gameState, sourceLocationId) : null,
    },
    {
      id: contact.avoidingEventId ?? `${contact.eventId}-avoiding`,
      priority: 600,
      kind: "avoiding",
      source: "CE57 → CE2：主人公を避ける共通分岐",
      eligible: avoiding,
      reason: `current character relationship.avoidsProtagonist=${character.relationship.avoidsProtagonist}, dialogue=${Boolean(contact.avoiding)}`,
      event: avoiding && contact.avoiding
        ? createCommonAvoidingEvent(
            contact.avoidingEventId ?? `${contact.eventId}-avoiding`,
            characterId,
            gameState,
            sourceLocationId,
          )
        : null,
    },
    {
      id: contact.eventId,
      priority: 100,
      kind: "firstContact",
      source: "CE57 → CE12：通常の初回搭話",
      eligible: firstContact && !otherwiseBusy,
      reason: `current character relationship.acquainted = ${character.relationship.acquainted}`,
      event: firstContact && !otherwiseBusy ? createCommonFirstContactEvent(characterId, gameState, sourceLocationId) : null,
    },
    {
      id: contact.busyEventId ?? `${contact.eventId}-busy`,
      priority: 500,
      kind: "busy",
      source: "CE57 → CE15：勤務／別行動中の知り合いへの接触",
      eligible: otherwiseBusy || (!firstContact && onDuty),
      reason: `current character onDuty=${onDuty}, activityBusy=${otherwiseBusy}`,
      event: otherwiseBusy || (!firstContact && onDuty) ? createCommonBusyEvent(characterId, gameState) : null,
    },
    {
      id: `${contact.eventId}-conversation-fallback`,
      priority: 0,
      kind: "conversationFallback",
      source: "CE128 → CE2：一般会話 fallback",
      eligible: character.relationship.acquainted && !onDuty && !otherwiseBusy,
      reason: character.relationship.acquainted ? "acquainted and no common blocking branch" : "not acquainted",
      event: null,
    },
  ];
}

function resolveCharacterEncounterRules(
  characterId: string,
  gameState: GameState,
  sourceLocationId: string,
  presenceContext: CharacterPresenceContext = {},
) {
  const commonRules = resolveCommonEncounterRules(characterId, gameState, sourceLocationId, presenceContext);
  const eventModule: CharacterEventModule | undefined = (CharacterEventModules as Readonly<Record<string, CharacterEventModule>>)[characterId];
  const existingNonCommonRules = eventModule
    ? (eventModule.resolveCharacterEncounterRules?.(gameState, sourceLocationId, presenceContext) ?? []).filter((rule) =>
        !["firstContact", "busy", "avoiding", "conversationFallback"].includes(rule.kind),
      )
    : [];
  return [...existingNonCommonRules, ...commonRules].sort(
    (left, right) => right.priority - left.priority || left.id.localeCompare(right.id),
  );
}

export function inspectCharacterEncounterCandidates(
  characterId: string,
  gameState: GameState,
  sourceLocationId: string,
  presenceContext: CharacterPresenceContext = {},
): EncounterCandidateDiagnostic[] {
  const context: EventContext = {
    primaryCharacterId: characterId,
    secondaryCharacterIds: [],
    sourceLocationId,
  };
  const rules = resolveCharacterEncounterRules(characterId, gameState, sourceLocationId, presenceContext);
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
  const barrierCharacterId = characterIds.find((id) => rivalBarrierEventId(id) === eventId);
  if (gameState) {
    const admission = getDateAdmissionEvent(eventId, gameState);
    if (admission) return admission;
  }
  if (barrierCharacterId && gameState) return createRivalBarrierEvent(barrierCharacterId, gameState);
  const commonEntry = getAllCharacterDialogueModules()
    .find((dialogueModule) => [
      dialogueModule.ContactDialogue.eventId,
      dialogueModule.ContactDialogue.busyEventId,
      dialogueModule.ContactDialogue.avoidingEventId,
      sleepContactEventId(dialogueModule.CharacterId),
    ].includes(eventId));
  if (commonEntry && gameState) {
    const characterId = commonEntry.CharacterId;
    if (sleepContactEventId(characterId) === eventId) return createCommonSleepContactEvent(characterId, gameState, sourceLocationId ?? gameState.world.locationId);
    if (commonEntry.ContactDialogue.eventId === eventId) {
      return createCommonFirstContactEvent(characterId, gameState, sourceLocationId ?? gameState.world.locationId);
    }
    if (commonEntry.ContactDialogue.busyEventId === eventId) return createCommonBusyEvent(characterId, gameState);
    if (commonEntry.ContactDialogue.avoidingEventId === eventId && commonEntry.ContactDialogue.avoiding) {
      return createCommonAvoidingEvent(
        eventId,
        characterId,
        gameState,
        sourceLocationId ?? gameState.world.locationId,
      );
    }
  }
  if (storyEvents[eventId]) return storyEvents[eventId];
  for (const eventModule of Object.values(CharacterEventModules) as CharacterEventModule[]) {
    if (eventModule.EventDialogue?.id === eventId) return eventModule.EventDialogue;
    const event = eventModule.getCharacterEventDefinition?.(eventId, gameState);
    if (event) return event;
  }
  return null;
}

export function getDialogueLayoutCheckEvents() {
  const commonCharacterEvents = getAllCharacterDialogueModules().flatMap((dialogueModule) => {
    const characterId = dialogueModule.CharacterId;
    const initialState = createInitialGameState();
    const afterRefusalState = createInitialGameState();
    afterRefusalState.characters[characterId].relationship.refusedApproach = true;
    return [
      createCommonFirstContactEvent(characterId, initialState, initialState.world.locationId),
      createCommonFirstContactEvent(characterId, afterRefusalState, afterRefusalState.world.locationId),
      createCommonSleepContactEvent(characterId, initialState, initialState.world.locationId),
      dialogueModule.ContactDialogue.busy ? createCommonBusyEvent(characterId, initialState) : null,
      dialogueModule.ContactDialogue.avoiding && dialogueModule.ContactDialogue.avoidingEventId
        ? createCommonAvoidingEvent(
            dialogueModule.ContactDialogue.avoidingEventId,
            characterId,
            initialState,
            initialState.world.locationId,
          )
        : null,
    ].filter((event): event is EventDefinition => event !== null);
  });
  return [
    worldIntroductionEvent,
    createTournamentIntroductionEvent("主人公"),
    createPrologueEvent("主人公"),
    ...Object.values(storyEvents),
    ...(Object.values(CharacterEventModules) as CharacterEventModule[]).flatMap((eventModule) =>
      [...(eventModule.getCharacterEventLayoutCheckEvents?.() ?? []), ...(eventModule.EventDialogue ? [eventModule.EventDialogue] : [])]
    ),
    ...commonCharacterEvents,
    ...characterIds.map((id) => createRivalBarrierEvent(id, createInitialGameState())),
  ];
}

export function resolveCharacterEncounter(
  characterId: string,
  gameState: GameState,
  sourceLocationId: string,
  presenceContext: CharacterPresenceContext = {},
) {
  const context: EventContext = {
    primaryCharacterId: characterId,
    secondaryCharacterIds: [],
    sourceLocationId,
  };
  const candidates = resolveCharacterEncounterRules(characterId, gameState, sourceLocationId, presenceContext)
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
  const dialogue = getCharacterDialogue(characterId, "GreetingDialogue");
  if (dialogue) return resolveGreetingDialogue(gameState, characterId, dialogue, endingAfterGreeting, options);
  return [{ lines: [[{ text: "……" }], [{ text: "…………" }]] }];
}

/** CE63 is shared in timing; each character supplies only its verified farewell text. */
export function resolveCharacterFarewell(characterId: string): DialoguePageContent[] {
  const page = getCharacterDialogue(characterId, "GreetingDialogue")?.createFarewellPage?.();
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
