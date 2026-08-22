import {
  resolveEventByPriority,
  type EventContext,
  type EventDefinition,
  type EventPage,
  type EventTextRun,
} from "./eventEngine";
import { assetUrl } from "./assets";
import type { GameState } from "./state";

const text = (value: string): EventTextRun => ({ text: value });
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
    enforceDialogueLayout: true,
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

const characterEncounterEventIds: Partial<Record<string, string[]>> = {};

export function getEventDefinition(eventId: string) {
  return storyEvents[eventId] ?? null;
}

export function getDialogueLayoutCheckEvents() {
  return Object.values(storyEvents).filter((event) => event.enforceDialogueLayout);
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
  const candidates = (characterEncounterEventIds[characterId] ?? [])
    .map((eventId) => getEventDefinition(eventId))
    .filter((event): event is EventDefinition => event !== null);
  return resolveEventByPriority(candidates, gameState, context);
}
