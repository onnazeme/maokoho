import type { EventDefinition, EventEffect } from "../../../game/eventEngine";
import { DEFAULT_PROTAGONIST_NAME } from "../../../config/gameDefaults";
import { ContactDialogue } from "./dialogue";
import { createInitialGameState, type GameState } from "../../../game/state";
import { resolveProtagonistPersonalityType } from "../../../game/protagonistPersonality";
import { createBarrierContactBlockedPage } from "../../commonDialogue";
import {
  contactApproaches,
  contactApproachAxisEffects,
  contactIgnoreChoice,
  contactFollowUpChoices,
  stateAfterContactApproach,
} from "../../contactApproaches";
import { resolveFirstContactImpression, resolveReversePickupRate } from "../../../game/firstContact";
import { resolveCharacterTimeGreeting } from "../../../game/dialogue";
import { characterPage, characterPortrait, narrationPage } from "../page";
import { CharacterId, CharacterProfile } from "./profile";
import type { CharacterEncounterRule } from "../eventContract";

export { CharacterId };

export const MAIT_EVENT_IDS = {
  rivalBarrier: "mait-rival-barrier",
  otherDate: "mait-other-date",
  fixedEvent1: "mait-fixed-event-1",
  fixedEvent2: "mait-fixed-event-2",
  fixedEvent3: "mait-fixed-event-3",
  firstContact: "mait-first-contact",
  reversePickup: "mait-reverse-pickup",
} as const;

const characterId = CharacterId;

export interface DeferredMaitFixedEventEntry {
  id: string;
  priority: number;
  kind: "fixedEvent";
  source: string;
  deferredToPhase: 6;
}

/**
 * Phase 5 registers the fixed-event slots for the shared encounter resolver.
 * The entries are metadata only: no unfinished fixed-event content is active.
 */
export const maitDeferredFixedEventEntries: readonly DeferredMaitFixedEventEntry[] = [
  {
    id: MAIT_EVENT_IDS.fixedEvent1,
    priority: 800,
    kind: "fixedEvent",
    source: "Map004 E3／E31：マイト固定イベント1",
    deferredToPhase: 6,
  },
  {
    id: MAIT_EVENT_IDS.fixedEvent2,
    priority: 800,
    kind: "fixedEvent",
    source: "Map004 E3／E32：マイト固定イベント2",
    deferredToPhase: 6,
  },
  {
    id: MAIT_EVENT_IDS.fixedEvent3,
    priority: 800,
    kind: "fixedEvent",
    source: "Map004 E3／E33：マイト固定イベント3",
    deferredToPhase: 6,
  },
];

/** Map004 E31 cmd7–263: 稽古の相手探し。 */
export function createMaitFixedEvent1(): EventDefinition {
  const complete = (turns: number, effects: EventEffect[] = []): EventEffect[] => [
    ...effects,
    { type: "setCharacterEventProgress", characterId, key: "maitFixedEvent1Completed", value: true },
    { type: "setCharacterDailyFlag", characterId, flag: "talked", value: true },
    { type: "setCharacterDailyFlag", characterId, flag: "talkedInCurrentTimeBand", value: true },
    { type: "advanceTurns", turns },
  ];
  return {
    id: MAIT_EVENT_IDS.fixedEvent1,
    priority: 800,
    presentation: "specialEvent",
    specialEventStyle: "storyDialogue",
    developerTextSource: { kind: "characterEvent", characterId, rootKind: "factory", rootName: "createMaitFixedEvent1" },
    startNodeId: "opening",
    nodes: {
      opening: {
        id: "opening",
        pages: [
          characterPage(CharacterProfile, ["あ、こんにちは、あなた。", "ちょっと聞いてもいいかな？"], 0),
          characterPage(CharacterProfile, ["あなたってたしか", "魔道士、なんだよね？", "じゃあ、やっぱり剣術は、", "そんなに得意じゃないの？"], 0),
        ],
        choices: [
          { id: "skilled", label: "剣術も得意だという事実を淡々と言う", nextNodeId: "skilled" },
          { id: "modest", label: "剣術もそこそこできると謙遜する", nextNodeId: "modest" },
          { id: "boast", label: "剣術も非常に得意だ、などと言う", nextNodeId: "boast" },
        ],
      },
      skilled: { id: "skilled", pages: [characterPage(CharacterProfile, ["えっ、剣術も得意分野なのか？！", "魔武両道ってこと？　すごいな！"], 1)], onEnterEffects: [{ type: "adjustProtagonistAxis", axis: "coldAxis", delta: 2 }], nextNodeId: "request" },
      modest: { id: "modest", pages: [characterPage(CharacterProfile, ["え、つまり……剣術もできるの？", "魔武両道ってこと？　すごいな！"], 1)], onEnterEffects: [{ type: "adjustProtagonistAxis", axis: "coldAxis", delta: -2 }], nextNodeId: "request" },
      boast: { id: "boast", pages: [characterPage(CharacterProfile, ["本当？！　魔法も剣術も得意なんだ！", "すごいなー、尊敬しちゃうな！"], 1)], onEnterEffects: [{ type: "adjustProtagonistAxis", axis: "activityAxis", delta: 2 }], nextNodeId: "request" },
      request: {
        id: "request",
        pages: [
          characterPage(CharacterProfile, ["僕は昔から剣術が大スキで、", "騎士になりたいってずっと思ってるんだ。"], 0),
          characterPage(CharacterProfile, ["年齢的に、入団試験は", "まだ受けれないけど、", "いつか騎士団の一員になる", "ために、"], 0),
          characterPage(CharacterProfile, ["日々鍛錬してるんだよ！"], 0),
          characterPage(CharacterProfile, ["基礎体力作りや素振りとかは、", "１人でもなんとかできてる。", "でも、剣術をもっと磨くためには、", "やっぱり相手がいないとダメでしょ？"], 0),
          characterPage(CharacterProfile, ["そこで……ちょっと図々しい", "お願いかもしれないけど……", "時々でいいから、剣の稽古を", "つけてくれないか？　お願い！"], 0),
        ],
        choices: [
          { id: "okay", label: "別にいいけど、などと言う", nextNodeId: "okay" },
          { id: "gladly", label: "喜んで稽古に付き合うよ、などと言う", nextNodeId: "gladly" },
          { id: "hard", label: "男で騎士になるのは難しい、などと言う", nextNodeId: "hard" },
          { id: "bother", label: "面倒だな…などと言う", nextNodeId: "bother" },
        ],
      },
      okay: { id: "okay", pages: [characterPage(CharacterProfile, ["ありがとう！　僕の周りに剣術が得意な子が", "全然いなくて困ってたから、", "あなたのような剣術ができる人と", "知り合ってよかった！"], 1)], onEnterEffects: [{ type: "adjustProtagonistAxis", axis: "coldAxis", delta: 1 }], nextNodeId: "spar" },
      gladly: { id: "gladly", pages: [characterPage(CharacterProfile, ["やったー！　僕の周りに剣術が得意な子が", "全然いなくて困ってたから、", "あなたのような剣術ができる人と", "知り合ってよかった！"], 1)], onEnterEffects: [{ type: "adjustRelationship", characterId, stat: "affection", delta: 2 }, { type: "adjustRelationship", characterId, stat: "submission", delta: -2 }, { type: "adjustProtagonistAxis", axis: "coldAxis", delta: -2 }], nextNodeId: "spar" },
      hard: { id: "hard", pages: [characterPage(CharacterProfile, ["難しいのはわかってる。", "でも、不可能じゃないだろう？", "僕は本気で剣術がスキだし、", "本気で騎士を目指している。"], 0), characterPage(CharacterProfile, ["あなたも一度", "僕と手合わせしてみたら", "きっと僕の本気がわかるよ！"], 0)], onEnterEffects: [{ type: "adjustRelationship", characterId, stat: "desire", delta: 2 }, { type: "adjustProtagonistAxis", axis: "activityAxis", delta: -2 }], nextNodeId: "spar" },
      bother: { id: "bother", pages: [characterPage(CharacterProfile, ["うっ……でも本当、", "時間は取らせないから！", "周りに剣術が得意な子が", "全然いなくて困ってるんだ。"], 2), characterPage(CharacterProfile, ["ちょっとだけでいいから！　ね！"], 2)], onEnterEffects: [{ type: "adjustRelationship", characterId, stat: "affection", delta: -2 }, { type: "adjustRelationship", characterId, stat: "submission", delta: 2 }, { type: "adjustProtagonistAxis", axis: "coldAxis", delta: 2 }], nextNodeId: "spar" },
      spar: {
        id: "spar",
        pages: [characterPage(CharacterProfile, ["今なら僕と喋ってるし、", "時間はあるでしょ？", "この予備の木剣を貸すから、"], 0), characterPage(CharacterProfile, ["さっそくちょっと稽古に", "付き合ってくれない？", "あなたの剣捌きも見たいし！"], 0), narrationPage(["唐突に試合形式の稽古がはじまった。", "さて、どうするか……"])],
        choices: [
          { id: "gentle", label: "レベルに合わせて最大限の手加減をする", nextNodeId: "gentle" },
          { id: "teach", label: "適度に手加減してちゃんと稽古をつける", nextNodeId: "teach" },
          { id: "overwhelm", label: "稽古にならない程の実力差を見せつける", nextNodeId: "overwhelm" },
          { id: "disarm", label: "ダルいから一瞬で剣を撃ち落とす", nextNodeId: "disarm" },
        ],
      },
      gentle: { id: "gentle", pages: [characterPage(CharacterProfile, ["はぁ、はぁ……久しぶりの手合わせ、", "とっても楽しかった……", "稽古に付き合ってくれて", "本当にありがとう！"], 0), characterPage(CharacterProfile, ["それにしても、あなたは", "本当に剣術も得意だったね……", "僕がどんな攻め方をしても", "軽々といなされちゃって……すごかった。"], 1), characterPage(CharacterProfile, ["あなたは僕のレベルに合わせて", "すごく手加減をしてくれたんだよね？", "……そのぐらいわかるよ。", "全然本気出してない感じだったもん。"], 0), characterPage(CharacterProfile, ["でも、手加減してくれてなかったら、", "たぶん全然稽古にならなかったな。", "色々気遣ってくれて本当にありがとう。"], 0), characterPage(CharacterProfile, ["あなたは強いだけじゃなくて。", "とても優しいんだね……憧れるなぁ～。"], 1), characterPage(CharacterProfile, ["僕、もっともっと鍛錬するから", "また機会があったら", "稽古に付き合ってほしい。"], 0)], onEnterEffects: complete(3, [{ type: "adjustRelationship", characterId, stat: "affection", delta: 2 }, { type: "adjustRelationship", characterId, stat: "submission", delta: -1 }, { type: "adjustProtagonistAxis", axis: "activityAxis", delta: -2 }, { type: "adjustProtagonistAxis", axis: "coldAxis", delta: -2 }]), endReason: "completed" },
      teach: { id: "teach", pages: [characterPage(CharacterProfile, ["はぁ、はぁ……すごく充実した", "稽古だった。", "なんか、たくさん学んだ気がするよ。", "色々とアドバイスをくれたおかげで"], 0), characterPage(CharacterProfile, ["克服すべき課題もたくさん見つけた。"], 0), characterPage(CharacterProfile, ["ここまで親身に", "稽古に付き合ってくれるとは", "思わなかった。", "本当に、本当にありがとうございました！"], 0), characterPage(CharacterProfile, ["それにしても、あなたは", "本当に剣術もすごかったね。", "魔道士なのに、剣術も", "そんなに強いなんて"], 1), characterPage(CharacterProfile, ["かっこよすぎ！　もう大尊敬だよ～！"], 1), characterPage(CharacterProfile, ["僕、もっともっと鍛錬するから", "また機会があったら", "稽古に付き合ってほしい。"], 0)], onEnterEffects: complete(3, [{ type: "adjustRelationship", characterId, stat: "affection", delta: 2 }, { type: "adjustProtagonistAxis", axis: "activityAxis", delta: 2 }, { type: "adjustProtagonistAxis", axis: "coldAxis", delta: -2 }]), endReason: "completed" },
      overwhelm: { id: "overwhelm", pages: [characterPage(CharacterProfile, ["……はぁ……はぁ……怖かった……", "こ、殺されるかと思った……", "木剣なのにすごい迫力……。"], 2), characterPage(CharacterProfile, ["あっ……お手合わせ、", "ありがとうございました……。"], 0), characterPage(CharacterProfile, ["レベルの差がありすぎて、", "あまり稽古にならなかったね……ははっ。", "でも、自分がまだまだ駄目だなってことを", "思い知れただけでもよかった。"], 0), characterPage(CharacterProfile, ["それにしても、あなた、", "本当に剣術が超絶うまかったね！", "もうびっくりしたよ！　見る目が変わった！", "あ、もちろんいい意味でね。"], 1), characterPage(CharacterProfile, ["僕、もっともっと鍛錬するから", "また機会があったら", "稽古に付き合ってほしい。"], 0)], onEnterEffects: complete(2, [{ type: "adjustRelationship", characterId, stat: "desire", delta: 1 }, { type: "adjustRelationship", characterId, stat: "submission", delta: 2 }, { type: "adjustProtagonistAxis", axis: "activityAxis", delta: 1 }, { type: "adjustProtagonistAxis", axis: "coldAxis", delta: 2 }]), endReason: "completed" },
      disarm: { id: "disarm", pages: [characterPage(CharacterProfile, ["あッ！！？？　えっ、今のなに！？", "は、早すぎて見えなかった……。"], 0), characterPage(CharacterProfile, ["も、木剣が折れた……うぅっ……", "これじゃ、もう手合わせは", "できないな……。"], 2), characterPage(CharacterProfile, ["……うん、自分がまだまだ", "あなたに相手してもらえるような", "実力が無いってことがわかったよ。", "ごめん、いきなり稽古に"], 0), characterPage(CharacterProfile, ["付き合えだなんて。"], 0), characterPage(CharacterProfile, ["それにしても、あなたは", "本当に強い人だったんだね。"], 1), characterPage(CharacterProfile, ["あ、疑ってたわけじゃないよ？", "ただ、魔導士だって認識してるし、まさか", "剣もそこまで強いとは思わなかったんだ。"], 0), characterPage(CharacterProfile, ["僕、もっともっと鍛錬して、", "今度は瞬殺されないように頑張るから", "また稽古に付き合ってくれたら", "うれしいな。"], 0)], onEnterEffects: complete(1, [{ type: "adjustRelationship", characterId, stat: "submission", delta: 3 }, { type: "adjustProtagonistAxis", axis: "coldAxis", delta: 2 }]), endReason: "completed" },
    },
  };
}

/** Map004 E32 cmd17–598: 奇襲と質問タイム。 */
export function createMaitFixedEvent2(gameState?: GameState): EventDefinition {
  const complete: EventEffect[] = [
    { type: "setCharacterEventProgress", characterId, key: "maitFixedEvent2Completed", value: true },
    { type: "setCharacterDailyFlag", characterId, flag: "talked", value: true },
    { type: "setCharacterDailyFlag", characterId, flag: "talkedInCurrentTimeBand", value: true },
    { type: "advanceTurns", turns: 1 },
  ];
  const questionEffects = (key: string): EventEffect[] => [{ type: "setCharacterEventProgress", characterId, key, value: true }];
  const asked = (key: string) => [{ type: "characterEventProgress" as const, characterId, key, operator: "notEquals" as const, value: true }];
  const questionKeys = ["maitFixedEvent2AskedOrigin", "maitFixedEvent2AskedKnight", "maitFixedEvent2AskedClothes", "maitFixedEvent2AskedUnderwear"] as const;
  const noneAsked = questionKeys.map((key) => ({ type: "characterEventProgress" as const, characterId, key, operator: "notEquals" as const, value: true }));
  const underwearOnly = [
    { type: "characterEventProgress" as const, characterId, key: "maitFixedEvent2AskedUnderwear", operator: "equals" as const, value: true },
    ...questionKeys.slice(0, 3).map((key) => ({ type: "characterEventProgress" as const, characterId, key, operator: "notEquals" as const, value: true })),
  ];
  const mentorTitle = gameState?.characters["04"].existence === "eliminated" ? "お兄さん" : "キース兄さん";
  const underwearPages = (() => {
    switch (gameState ? resolveProtagonistPersonalityType(gameState) : "bright") {
      case "dom": return [characterPage(CharacterProfile, ["もうっ！　またいつもの意地悪？", "な、なんでも答えるとは言ったけど……", "エッチな質問は禁止！　今決めた！"], 4)];
      case "cool": return [characterPage(CharacterProfile, ["そ、そんな真顔で聞いてもダメだよ！", "もう……普段は無口でカッコいいのに、", "いきなりセクハラ発言するんだから、", "天然なのか何なのか、ホントわからないな。"], 4)];
      case "gentle": return [characterPage(CharacterProfile, ["あなたはそういう変なことを", "聞くような人じゃないと思ってた……。", "……いや、恥ずかしくて答えられないよ！", "もう……意外とイジワルなんだな。"], 4)];
      default: return [characterPage(CharacterProfile, ["そ、そんな明るいトーンで", "聞かれても……。", "もしかしてあなたにとって、", "これは何でもない質問なのか？？？"], 2), characterPage(CharacterProfile, ["……いやいやいや、絶対セクハラだって！"], 2)];
    }
  })();
  return {
    id: MAIT_EVENT_IDS.fixedEvent2,
    priority: 800,
    presentation: "specialEvent",
    specialEventStyle: "storyDialogue",
    developerTextSource: { kind: "characterEvent", characterId, rootKind: "factory", rootName: "createMaitFixedEvent2" },
    startNodeId: "opening",
    nodes: {
      opening: { id: "opening", pages: [narrationPage(["少しミョウな気配を感じて、", "周囲を軽く探ってみたら……"]), narrationPage(["……マイトが物陰に隠れて、", "こちらの様子をうかがっている。"]), characterPage(CharacterProfile, ["隙ありーッ！！！"], 1), narrationPage(["──突然マイトが木剣で", "斬りかかってきた。"]),], choices: [
        { id: "barrier", label: "魔法障壁でマイトを弾く", effects: [{ type: "adjustProtagonistAxis", axis: "coldAxis", delta: 2 }, { type: "adjustRelationship", characterId, stat: "submission", delta: 2 }], nextNodeId: "barrier" },
        { id: "magicSword", label: "魔力で形成した剣で受け流す", effects: [{ type: "adjustProtagonistAxis", axis: "coldAxis", delta: -2 }, { type: "adjustRelationship", characterId, stat: "affection", delta: 2 }], nextNodeId: "magicSword" },
        { id: "bareHand", label: "素手で剣を受け止める", effects: [{ type: "adjustProtagonistAxis", axis: "activityAxis", delta: -2 }, { type: "adjustProtagonistAxis", axis: "coldAxis", delta: 1 }], nextNodeId: "bareHand" },
        { id: "restrain", label: "避けて羽交い絞めにする", effects: [{ type: "adjustProtagonistAxis", axis: "activityAxis", delta: 2 }, { type: "adjustRelationship", characterId, stat: "desire", delta: 2 }, { type: "adjustRelationship", characterId, stat: "submission", delta: 1 }], nextNodeId: "restrain" },
      ] },
      barrier: { id: "barrier", pages: [characterPage(CharacterProfile, ["うわっ！！"], 2), characterPage(CharacterProfile, ["痛たた……。ちょっともう～", "魔法を使うなんて、反則だよ～！", "なにかカッコいい剣の技で", "反撃してくるのかと期待したのにー。"]), characterPage(CharacterProfile, ["えへへ、ごめんねいきなり。", "でも、あなたなら", "絶対防げるって知ってるから、", "こんなことができたんだよ。"]), characterPage(CharacterProfile, ["今更だけど、あなたは", "やっぱり魔道士だったんだね。", "いきなり襲われてもすぐにあんな", "障壁を張れるなんて、すごいな。"]), characterPage(CharacterProfile, ["えっ？　最初から気づいてた？　うわー、", "じゃあ、全然「隙あり」じゃ", "なかったんだ。", "なのに僕、あんなに意気揚々と叫んで……"], 5), characterPage(CharacterProfile, ["くぁー、はずかしーっ！"], 5)], nextNodeId: "practice" },
      magicSword: { id: "magicSword", pages: [characterPage(CharacterProfile, ["うぁっとっと……！"]), narrationPage(["──マイトはバランスが崩れて", "こっちに寄りかかってきた。"]), characterPage(CharacterProfile, ["わわっ、じ、自分で立てるよ。"], 5), characterPage(CharacterProfile, ["……うぅ……斬りかかった相手に", "抱きかかえられちゃうなんて、", "完敗だな……僕。"], 2), characterPage(CharacterProfile, ["あっ、あなた。", "ごめんね、いきなりこんなことして。"]), characterPage(CharacterProfile, ["でも、あなたほどの猛者なら", "絶対に攻撃を受け止められるって", "わかってるから、", "あんしんして技を試せたよ、へへ。"]), characterPage(CharacterProfile, ["実際、僕の技を華麗に", "受け流したじゃないか！", "やっぱりあなたは", "すごいな～、かっこいいな～！"], 1)], nextNodeId: "practice" },
      bareHand: { id: "bareHand", pages: [characterPage(CharacterProfile, ["はぇ？！　手、手で受け止めた？！", "す、すごーい！", "僕の動き、完全に見抜かれてたんだ。"], 1), characterPage(CharacterProfile, ["あははっ、ごめんねいきなり。", "ちょっとイタズラしたく", "なっちゃった。", "あなたなら僕の攻撃を"], 0), characterPage(CharacterProfile, ["受け止められるだろうし、いいかなって。"]), characterPage(CharacterProfile, ["実際、軽々と受け止めて", "くれたじゃないか！", "やっぱりあなたは", "強いな～、かっこいいな～！"], 1)], nextNodeId: "practice" },
      restrain: { id: "restrain", pages: [characterPage(CharacterProfile, ["あれ？！　うっ、うわっ！！", "ちょっ、ちょっと、苦しい……！"], 2), characterPage(CharacterProfile, ["ごめんなさい！　あなた！", "ぼ、僕だよ！　マイトだよ！", "そんなに強く締めないで～！"], 2), characterPage(CharacterProfile, ["もう～、ちょっと", "驚かしてみたかっただけだよ。"]), characterPage(CharacterProfile, ["さすがあなたなんだね。", "完璧な奇襲だと思ったのに、", "こんな簡単に拘束されてしまったもん。", "まだまだだなぁ僕。"], 1), characterPage(CharacterProfile, ["…………？　えっと……？", "そろそろ離してくれてもいい？", "ずっとこのままって、なんか変じゃない？"]), characterPage(CharacterProfile, ["あ、あははっ、く、くすぐったいー！", "あうっ、ちょっ、ちょっと、", "どこ触ってるんだよ～！　エッチ！", "もう離して！　はーなーしーてー！"], 4), characterPage(CharacterProfile, ["……ふぅ……やっと離してくれた。"]),], nextNodeId: "practice" },
      practice: { id: "practice", pages: [characterPage(CharacterProfile, ["それより、今日、時間ある？", "また稽古に付き合ってくんない？　お願い！"])], choices: [{ id: "yes", label: "承諾する", effects: [{ type: "advanceTurns", turns: 2 }, { type: "adjustRelationship", characterId, stat: "affection", delta: 2 }], nextNodeId: "afterPractice" }, { id: "no", label: "拒否する", effects: [{ type: "adjustProtagonistAxis", axis: "coldAxis", delta: 2 }, { type: "adjustRelationship", characterId, stat: "affection", delta: -2 }, { type: "adjustRelationship", characterId, stat: "submission", delta: 2 }], nextNodeId: "askTalk" }] },
      afterPractice: { id: "afterPractice", pages: [narrationPage(["・", "・", "・", "・"]), characterPage(CharacterProfile, ["ふぅー！　ありがとうございました！"]), characterPage(CharacterProfile, ["あなたに一撃でも", "浴びせるにはどうすればいいか、", "この前の稽古から色々考えたけど……", "やっぱり敵わなかったな。"]), characterPage(CharacterProfile, ["あなたのような強い人と", "手合わせすると、すっごく楽しいし、", "成長できるし、いい事ずくめだね。"], 1), characterPage(CharacterProfile, ["ねえ、ちょっと休憩も兼ねて、", "いつものようにおしゃべりしようよ。", "あなたに色々", "聞きたいことがあるんだ。"]), narrationPage(["・", "・", "・", "・"])], nextNodeId: "questions" },
      askTalk: { id: "askTalk", pages: [characterPage(CharacterProfile, ["そ、そうか……しょうがないね。"]), characterPage(CharacterProfile, ["あ、じゃあ……", "僕、しばらくここで素振りしてるから", "ちょっと話相手になってもいい？"])], choices: [{ id: "yes", label: "承諾する", effects: [{ type: "advanceTurns", turns: 1 }], nextNodeId: "questions" }, { id: "no", label: "拒否する", effects: [...complete, { type: "adjustProtagonistAxis", axis: "coldAxis", delta: 2 }, { type: "adjustRelationship", characterId, stat: "affection", delta: -2 }, { type: "adjustRelationship", characterId, stat: "submission", delta: 2 }], nextNodeId: "declined" }] },
      questions: { id: "questions", pages: [narrationPage(["しばらく色々な質問を聞かれた。"]), characterPage(CharacterProfile, ["……そっか～。", "それがあなたの", "強さの秘訣かもしれないね。"], 1), characterPage(CharacterProfile, ["あ、なんかずっと僕が", "質問してる気がする。", "それじゃ不公平だから、", "あなたも僕に色々聞いてよ。"]), characterPage(CharacterProfile, ["なんでも答えるよ！"])], choices: [
        { id: "origin", label: "剣術をスキになったきっかけ", conditions: asked("maitFixedEvent2AskedOrigin"), effects: [...questionEffects("maitFixedEvent2AskedOrigin"), { type: "setCharacterEventProgress", characterId, key: "maitFixedEvent2AskedNormal", value: true }], nextNodeId: "origin" },
        { id: "knight", label: "男の子なのに騎士になりたい理由", conditions: asked("maitFixedEvent2AskedKnight"), effects: [...questionEffects("maitFixedEvent2AskedKnight"), { type: "setCharacterEventProgress", characterId, key: "maitFixedEvent2AskedNormal", value: true }], nextNodeId: "knight" },
        { id: "clothes", label: "その服装について聞く", conditions: asked("maitFixedEvent2AskedClothes"), effects: [...questionEffects("maitFixedEvent2AskedClothes"), { type: "setCharacterEventProgress", characterId, key: "maitFixedEvent2AskedNormal", value: true }], nextNodeId: "clothes" },
        { id: "underwear", label: "パンツの色を聞く", conditions: asked("maitFixedEvent2AskedUnderwear"), effects: questionEffects("maitFixedEvent2AskedUnderwear"), nextNodeId: "underwear" },
        { id: "none", label: "特に聞きたいことはない", conditions: noneAsked, nextNodeId: "farewellNone" },
        { id: "underwearOnly", label: "もう聞きたいことはない", conditions: underwearOnly, nextNodeId: "farewellUnderwear" },
        { id: "end", label: "もう聞きたいことはない", conditions: [{ type: "characterEventProgress", characterId, key: "maitFixedEvent2AskedNormal", operator: "equals", value: true }], nextNodeId: "farewell" },
      ] },
      origin: { id: "origin", pages: [characterPage(CharacterProfile, ["あれ？　そういえば", "言ったことなかったっけ？"]), characterPage(CharacterProfile, ["えっとね、きっかけはやっぱり……", "近所に住んでる", `${mentorTitle}の影響かな。`]), characterPage(CharacterProfile, ["子供の頃に、近所によく遊んでくれる", "お兄さんがいて、", "僕はお兄さんにすごく懐いてた。"]), characterPage(CharacterProfile, [`その${mentorTitle}がある日、`, "護身用の剣術を教えてくれて……", "気が付いたら僕、剣術そのものを", "すっごくスキになったんだよね。"]), characterPage(CharacterProfile, ["元々体動かすのはスキだし、", "剣術は性に合ってるんだ。"], 1), characterPage(CharacterProfile, [`昔は${mentorTitle}が時々`, "稽古に付き合ってくれたけど、", "最近は仕事が忙しいらしくて", "なかなか会う機会が無いんだよね。"]), characterPage(CharacterProfile, [`${mentorTitle}は今、すっごく`, "綺麗で強い男性騎士になったんだよ。", "僕、すごく憧れてて、いつか", "絶対に僕も騎士になりたいって思った。"]),], nextNodeId: "questions" },
      knight: { id: "knight", pages: [characterPage(CharacterProfile, ["うーん、人々を守れる騎士になりたいって", "そんなにおかしいことなのかな？", "誰かを、例えば家族や友人を守りたい", "気持ちは、女でも男でも一緒じゃない？"]), characterPage(CharacterProfile, ["なんて、それらしいこと言ってみたけど、", "正直、カッコいいからなりたい！", "っていう単純な理由だったよ。", "スキな剣術を活かせるってのもあるし。"]), characterPage(CharacterProfile, ["……あなたはさ、", "カッコいい男の子は", "あまりスキじゃないの？"])], choices: [{ id: "cute", label: "マイトはカッコいいというより可愛いと言う", effects: [{ type: "adjustProtagonistAxis", axis: "activityAxis", delta: 2 }, { type: "adjustRelationship", characterId, stat: "affection", delta: 1 }], nextNodeId: "knightCute" }, { id: "preferCute", label: "可愛い男の子のほうがスキだと言う", effects: [{ type: "adjustProtagonistAxis", axis: "coldAxis", delta: 2 }, { type: "adjustRelationship", characterId, stat: "affection", delta: -1 }], nextNodeId: "knightPreferCute" }, { id: "alsoCool", label: "カッコいい男の子もスキだと言う", effects: [{ type: "adjustProtagonistAxis", axis: "coldAxis", delta: -1 }, { type: "adjustRelationship", characterId, stat: "affection", delta: 1 }], nextNodeId: "knightAlsoCool" }] },
      knightCute: { id: "knightCute", pages: [characterPage(CharacterProfile, ["も、もー！　僕のことじゃなくて～！", "カッコいい系の男の子を", "どう思うかって話だよー！"], 4), characterPage(CharacterProfile, ["ま、まあ、一応褒めてくれた……のかな？", "ありがとう……。"], 5), characterPage(CharacterProfile, ["いや、でも僕はカッコいい騎士を", "目指してるんだけどな……", "うーん、ちょっと複雑……？"])], nextNodeId: "questions" },
      knightPreferCute: { id: "knightPreferCute", pages: [characterPage(CharacterProfile, ["そ、そうか……女の人からしたら、", "やっぱりそうなのかな……。"], 2), characterPage(CharacterProfile, ["あ、でも、カッコいい同性に", "憧れる気持ちはわかるでしょ？"]), characterPage(CharacterProfile, ["男性騎士さんのかっこよさって", "自分に無いものだから、", "すごく憧れちゃうんだよね。"])], nextNodeId: "questions" },
      knightAlsoCool: { id: "knightAlsoCool", pages: [characterPage(CharacterProfile, ["へー、そうなんだ！", "てっきりキライなのかと思ったよ。", "なんかうれしいな。"], 1)], nextNodeId: "questions" },
      clothes: { id: "clothes", pages: [characterPage(CharacterProfile, ["あー、この服？", "騎士の制服はさすがに着ちゃダメだから、", "剣士っぽい服を着たいと思って", "ちょっと前にバイトして買ったんだよ。"]), characterPage(CharacterProfile, ["えっへん、", "剣士さんみたいでカッコいいでしょ！", "お気に入りの服なんだ。"], 1), characterPage(CharacterProfile, ["うん？　……うん、女性用の服だけど……", "だってしかたないよ。", "カッコいい剣士っぽい服は", "これしか見つからなかったもん。"]), characterPage(CharacterProfile, ["……そういえば、あの時、店員さんに", "男性剣士用の服も何着か薦められたけど、", "どれもあまり強そうじゃなくて……", "スカートだし……なんか露出多いし……。"])], choices: [{ id: "agility", label: "男剣士は身軽さが大事だからだと説明する", nextNodeId: "clothesAgility" }, { id: "exposure", label: "男剣士は露出してなんぼ、などと力説する", effects: [{ type: "adjustProtagonistAxis", axis: "activityAxis", delta: 1 }, { type: "adjustRelationship", characterId, stat: "desire", delta: 2 }, { type: "adjustRelationship", characterId, stat: "affection", delta: -1 }], nextNodeId: "clothesExposure" }, { id: "notSkirt", label: "マイトにスカートは似合わない、などと言う", effects: [{ type: "adjustProtagonistAxis", axis: "coldAxis", delta: 2 }, { type: "adjustRelationship", characterId, stat: "affection", delta: -2 }], nextNodeId: "clothesNotSkirt" }, { id: "recommend", label: "そういう服も似合うのだとすすめる", effects: [{ type: "adjustProtagonistAxis", axis: "coldAxis", delta: -2 }, { type: "adjustRelationship", characterId, stat: "affection", delta: 1 }], nextNodeId: "clothesRecommend" }] },
      clothesAgility: { id: "clothesAgility", pages: [characterPage(CharacterProfile, ["へー、そうだったのか……。", "確かに、男性剣士は力技で押すより、", "素早さで相手を翻弄するほうが", "いいもんな。"]), characterPage(CharacterProfile, ["そうか……ああいう男性剣士の服は", "今まで着たことないけど、", "今度試着ぐらいはしてみてもいいかもね。"])], nextNodeId: "questions" },
      clothesExposure: { id: "clothesExposure", pages: [characterPage(CharacterProfile, ["ちょ、ちょっと落ち着いてよ。", "そこまで熱く語るようなこと？？？", "……女の人って、皆そんなに", "男の人の体が見たくて仕方ないのか……？"], 2)], nextNodeId: "questions" },
      clothesNotSkirt: { id: "clothesNotSkirt", pages: [characterPage(CharacterProfile, ["うっ……確かに僕は普段", "全然スカート履かないけど……", "これでも一応男の子なんだし、", "そんなこと言われたら"], 2), characterPage(CharacterProfile, ["さすがに凹むよ……。"], 2)], nextNodeId: "questions" },
      clothesRecommend: { id: "clothesRecommend", pages: [characterPage(CharacterProfile, ["そ、そうかな？ そう言われると、", "ちょっと試してみたくなるけど……", "普段全然スカート履かない僕が", "ああいう服着るの、結構勇気いるなぁ。"], 5)], nextNodeId: "questions" },
      underwear: { id: "underwear", pages: [characterPage(CharacterProfile, ["……へ？　今なんて……。", "パ……パンツの色？！"], 2), ...underwearPages], nextNodeId: "questions" },
      farewellNone: { id: "farewellNone", pages: [characterPage(CharacterProfile, ["え……そっか。", "僕にあまり興味が無いのかな……。", "あ、色々話してくれてありがとうね。", "じゃ、バイバイ。"], 2)], onEnterEffects: [...complete, { type: "adjustProtagonistAxis", axis: "activityAxis", delta: -1 }, { type: "adjustProtagonistAxis", axis: "coldAxis", delta: 2 }, { type: "adjustRelationship", characterId, stat: "affection", delta: -2 }, { type: "adjustRelationship", characterId, stat: "submission", delta: 2 }], endReason: "completed" },
      farewellUnderwear: { id: "farewellUnderwear", pages: [characterPage(CharacterProfile, ["えっ？　唯一の質問がアレだったのか……？", "ま、まあいいや。うん。", "色々話してくれてありがとう。", "またね、バイバイ。"], 2)], onEnterEffects: [...complete, { type: "adjustRelationship", characterId, stat: "affection", delta: -2 }, { type: "adjustRelationship", characterId, stat: "desire", delta: 1 }], endReason: "completed" },
      farewell: { id: "farewell", pages: [characterPage(CharacterProfile, ["そっか。じゃあ、もうたくさん喋ったし、", "ここまでにしようか。", "色々話してくれてありがとう。", "またね、バイバイ。"] )], onEnterEffects: complete, endReason: "completed" },
      declined: { id: "declined", pages: [characterPage(CharacterProfile, ["そ、そうなんだ……。", "なんか邪魔したみたいで、ごめん。", "僕、１人で頑張るよ。"], 2)], endReason: "declined" },
    },
  };
}

export function createMaitRivalBarrierEvent(gameState?: GameState): EventDefinition {
  const character = gameState?.characters[characterId];
  const acquainted = Boolean(character?.relationship.acquainted);
  const canBreakBarrier = (gameState?.protagonist.currentMp ?? 0) >= 30;
  return {
    id: MAIT_EVENT_IDS.rivalBarrier,
    priority: 1000,
    presentation: "interaction",
    developerTextSource: { kind: "characterEvent", characterId, rootKind: "factory", rootName: "createMaitRivalBarrierEvent" },
    resumeCharacterEncounterOnComplete: true,
    startNodeId: "blocked",
    nodes: {
      blocked: {
        id: "blocked",
        pages: [
          createBarrierContactBlockedPage(
            acquainted ? "マイト" : "この人",
            characterPortrait(CharacterProfile),
          ),
        ],
        choices: [
          ...(canBreakBarrier
            ? [
                {
                  id: "breakBarrier",
                  label: "バリアを破る　MP:30",
                  effects: [
                    { type: "spendMp" as const, amount: 30 },
                    {
                      type: "setCharacterRelationshipFlag" as const,
                      characterId,
                      flag: "rivalBarrier" as const,
                      value: false,
                    },
                  ],
                  endReason: "completed" as const,
                },
              ]
            : []),
          { id: "leave", label: "やめとく", endReason: "declined" },
        ],
      },
    },
  };
}

export function createMaitOtherDateEvent(gameState?: GameState): EventDefinition {
  const character = gameState?.characters[characterId];
  const relationTotal = character
    ? character.parameters.affection + character.parameters.desire + character.parameters.submission
    : 0;
  return {
    id: MAIT_EVENT_IDS.otherDate,
    priority: 900,
    presentation: "interaction",
    developerTextSource: {
      kind: "characterDialogue",
      characterId,
      eventRootKind: "factory",
      eventRootName: "createMaitOtherDateEvent",
    },
    startNodeId: "otherDate",
    nodes: {
      otherDate: {
        id: "otherDate",
        pages: [relationTotal >= 40 ? ContactDialogue.otherDateImpressed : ContactDialogue.otherDateCasual],
        endReason: "declined",
      },
    },
  };
}

export function createMaitReversePickupEvent(
  protagonistName: string,
  gameState?: GameState,
): EventDefinition {
  const reverseResult = gameState
    ? (approachId: (typeof contactApproaches)[number]["id"]) =>
        resolveFirstContactImpression(gameState, CharacterId, approachId, "reverse")
    : () => ({ kind: "ordinary" as const, affectionDelta: 0 });
  const nodes: EventDefinition["nodes"] = {
    prompt: {
      id: "prompt",
      pages: [ContactDialogue.reversePickup(
        gameState ? resolveCharacterTimeGreeting(gameState, CharacterId) : "こんにちは",
      )],
      choices: [
        ...contactApproaches.map((approach) => ({
          id: approach.id,
          label: approach.responseLabel,
          effects: contactApproachAxisEffects(approach.id),
          nextNodeId: `accepted-${approach.id}`,
        })),
        contactIgnoreChoice,
      ],
    },
    ignored: {
      id: "ignored",
      pages: [ContactDialogue.reverseIgnored],
      onEnterEffects: [
        { type: "setCharacterRelationshipFlag", characterId, flag: "ignoredReversePickup", value: true },
        { type: "adjustRelationship", characterId, stat: "affection", delta: -2 },
      ],
      endReason: "declined",
    },
  };
  for (const approach of contactApproaches) {
    const postChoiceState = gameState && stateAfterContactApproach(gameState, approach.id);
    const result = postChoiceState
      ? resolveFirstContactImpression(postChoiceState, CharacterId, approach.id, "reverse")
      : reverseResult(approach.id);
    nodes[`accepted-${approach.id}`] = {
      id: `accepted-${approach.id}`,
      pages: [
        ContactDialogue.impression[result.kind],
        ContactDialogue.acquainted,
        ...ContactDialogue.profile,
      ],
      onEnterEffects: [
        { type: "setCharacterRelationshipFlag", characterId, flag: "acquainted", value: true },
        ...(result.affectionDelta === 0
          ? []
          : [{ type: "adjustRelationship" as const, characterId, stat: "affection" as const, delta: result.affectionDelta }]),
      ],
      endReason: "completed",
    };
  }
  return {
    id: MAIT_EVENT_IDS.reversePickup,
    // CE11（逆ナン）成功後に CE12（初次搭話）へ落ちないよう、
    // eventEngine の再ソートでも旧版の判定順を維持する。
    priority: 110,
    presentation: "interaction",
    startNodeId: "prompt",
    developerTextSource: { kind: "characterDialogue", characterId, choiceSource: "contactApproaches" },
    nodes,
  };
}

export function resolveCharacterEncounterRules(
  gameState: GameState,
  sourceLocationId: string,
): CharacterEncounterRule[] {
  const character = gameState.characters["03"];
  const protagonistName = gameState.protagonist.name || DEFAULT_PROTAGONIST_NAME;
  const anotherCharacterIsDating = Object.values(gameState.characters).some(
    (candidate) => candidate.characterId !== "03" && candidate.activity.datingProtagonist,
  );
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
    reversePickupAvailable && Math.random() * 100 < resolveReversePickupRate(gameState, "03");
  const contactEvent = !character.relationship.acquainted && reversePickupSelected
    ? createMaitReversePickupEvent(protagonistName, gameState)
    : null;
  const rules: CharacterEncounterRule[] = [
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


export function getCharacterEventDefinition(eventId: string, gameState?: GameState): EventDefinition | null {
  if (eventId === MAIT_EVENT_IDS.reversePickup && gameState) {
    return createMaitReversePickupEvent(gameState.protagonist.name || DEFAULT_PROTAGONIST_NAME, gameState);
  }
  return (eventId === MAIT_EVENT_IDS.rivalBarrier ? createMaitRivalBarrierEvent(gameState) : null)
    ?? (eventId === MAIT_EVENT_IDS.otherDate ? createMaitOtherDateEvent(gameState) : null)
    ?? (eventId === MAIT_EVENT_IDS.fixedEvent1 ? createMaitFixedEvent1() : null)
    ?? (eventId === MAIT_EVENT_IDS.fixedEvent2 ? createMaitFixedEvent2(gameState) : null);
}

export function getCharacterEventLayoutCheckEvents(): EventDefinition[] {
  const highRelationState = createInitialGameState();
  highRelationState.characters[CharacterId].parameters.affection = 40;
  return [
    createMaitRivalBarrierEvent(),
    createMaitOtherDateEvent(),
    createMaitOtherDateEvent(highRelationState),
    createMaitFixedEvent1(),
    createMaitFixedEvent2(),
    createMaitReversePickupEvent("主人公"),
  ];
}
