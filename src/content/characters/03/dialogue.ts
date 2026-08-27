import { assetUrl } from "../../../game/assets";
import type { EventPage } from "../../../game/eventEngine";
import { resolveCharacterTimeGreeting, resolveGreetingDialogue, type CharacterGreetingDialogue, type DialoguePageContent } from "../../../game/dialogue";
import type {
  GameState,
  PreferredProtagonistType,
} from "../../../game/state";
import { resolveProtagonistPersonalityType } from "../../../game/protagonistPersonality";
import type { ContactApproachId } from "../../contactApproaches";
import type { CharacterConversationDialogue } from "../../../game/conversation";

/** Legacy sources: CE26 cmd 202～206; CE38 result blocks cmd 262～2907. */
export const maitConversationDialogue: CharacterConversationDialogue = {
  talk: {
    place: {
      home: ["適当にくつろいでていいよ。"],
      special: {
        "03:4": ["僕はよくここで素振りしたり、", "体を鍛えたりするんだ。", "勇者像を見ると気が引き締まるからね。"],
        "03:6": ["僕、いつか騎士団に入って、", "あの大きいお城で働くのが夢なんだ。"],
        "03:7": ["ここもいいところだけど、", "僕はここの男神像より", "宿屋前の勇者像のほうがスキだから、", "いつもそこで素振りしてる。"],
        "03:23": ["学校か。ちょっと楽しそうだけど、", "僕は剣術一筋だから、", "学校より道場のほうが通いたいかな～。"],
        "03:38": ["こ、ここが騎士団の方たちが", "普段使ってる食堂か……！", "未来の職場を見学しにきたって感じで", "なんかワクワクするな。"],
        "03:49": ["この公園、", "見たことないものがたくさんある！", "あの鉄の棒みたいなヤツはどう遊ぶんだ？"],
        "03:57": ["ここに武器屋と装備屋があるんだ。", "騎士の卵として、将来のために、", "覚えておかないと。"],
        "03:66": ["クイング町は雪降らないから、", "雪を見ただけで、なんかうれしくなっちゃう。", "雪でできる遊びとか、やってみたいな。"],
        "03:170": ["カッコいい男性騎士が主人公のマンガなら、", "ちょっと読んでみたいかもしれないけど……。"],
      },
      crowded: ["ここはにぎやかだな。"],
      known: ["この町で生まれ育ったから", "この辺りのことはよく知ってるよ。"],
      unknown: ["遠くまで来たな。あまり知らない場所だ。"],
      repeat: ["またそれ？　さっき聞いたけど。"],
    },
    trend: { variants: [{ lines: ["クイング山で山賊に襲われた人がいるみたい。", "僕は一度も山賊に会ったことないけど……", "いつか立派な剣士になったら、", "町の人のために山賊退治したいな。"] }], response: { repeat: ["またそれ？　さっき聞いたけど。"], failure: ["ごめん。全く興味無いんだけど。"], weak: ["へー、そうか。"], moderate: ["へえー、そんなことがあるんだ。"], good: ["うんうん、それから？"], great: ["あははっ……楽しいな！"] } },
    hobby: { variants: [{ lines: ["僕、剣術がすごくスキなんだ。剣術を", "教えてくれたのは近くに住んでるお兄さんで、", "その人は今すごく強くてカッコいい", "男性騎士さんになってるんだよ。"] }], response: { repeat: ["またそれ？　さっき聞いたけど。"], failure: ["ごめん。全く興味無いんだけど。"], weak: ["へー、そうか。"], moderate: ["へえー、そんなことがあるんだ。"], good: ["うんうん、それから？"], great: ["あははっ……楽しいな！"] } },
    love: { variants: [{ lines: [] }], response: { repeat: ["またそれ？　さっき聞いたけど。"], failure: ["ちょっと、それセクハラだぞ？"], weak: ["うーん、それはちょっとな～。"], moderate: ["まあ、わかるよ。"], good: ["それ、わかるよ。"], great: ["さ、さすが、カッコいいこと言うなぁ。"] } },
    erotic: { variants: [{ lines: [] }], response: { repeat: ["またそれ？　さっき聞いたけど。"], failure: ["……さすがにそれ、セクハラだぞ。"], weak: ["うーん、それはちょっとな～。"], moderate: ["僕って、", "ちょっとＭなところがあるんだよねー。"], good: ["僕って、", "実はちょっとＳなところがあるんだよねー。"], great: ["も～、エッチだな～。"] } },
  },
  compliment: {
    invalid: ["えっ？　なんのこと？"],
    normal: ["ありがとう。"],
    repeat: ["ん？　大事なことだから２回言った？"],
    failure: {
      cute: ["うーん……本当にそう思って言ってる？", "なんか適当に言ってない？"],
      kind: ["え……今それ言う？"],
      cool: ["うーん、ちょっと複雑かも……。"],
      beautiful: ["いやいや、変なお世辞はいいよ。", "僕ガサツだし、全然きれい系じゃないから。"],
      effort: ["それは褒められるようなことじゃない。"],
    },
    success: {
      cute: ["えへへ、ありがとう。"],
      kind: ["そんなこと言われたら照れちゃうよ。"],
      cool: ["ははっ、それはうれしいな。ありがとう。"],
      beautiful: ["うれしいけど、は、恥ずかしい……。", "そんなこと、あまり言われないから。"],
      effort: ["ありがとう。", "そう言ってもらえると、元気が出るよ。"],
    },
  },
  touch: {
    subtle: {
      rejected: ["あのさ……さっきからなんかちょっと", "触ってくるけど、やめてくれないか？"],
      noticed: ["……ん？　なんかした？"],
      accepted: ["なるほど……。"],
      aware: ["あっ……。"],
    },
    gentle: {
      rejected: ["触らないでくれ。"],
      insufficient: ["こ、これだけじゃ……足りないよ……。"],
      headpat: ["こ、この歳で頭をなでられるのは", "ちょっとヘンな気分だけど……", "い、いやじゃない。"],
      handholding: ["あったかいな……。"],
    },
    hug: {
      rejected: ["ちょっと！　やめてくれ！", "いきなり何すんのさ！"],
      resisted: ["ちょっ……それはいやだよ！", "まだそんなんじゃないし……。"],
      uneasy: ["えっ？　……その……なんかあった？"],
      fluttered: ["すごくあんしんする……。"],
      ecstatic: ["ずっとこのままでいたい……。"],
    },
    kiss: {
      firstEcstatic: ["っ……んんぅ……んふっ……！", "はぁ……やっと……キスしてくれた……！", "もっとキスして……お願いだ……んっ……！"],
      firstSecluded: ["んっ……！", "……え、えっと……", "キ、キスしちゃった……。"],
      firstPublic: ["んっ……！？　キ、キスしちゃった……。", "も、もうちょっと時と場合も考えてくれ……。"],
      ecstatic: ["んんっ、ちゅっ、んふっ、ちゅっ……！", "はぁ、はぁ……キスだけで……", "す、すごく、興奮しちゃった……。"],
      fluttered: ["んっ……ちゅっ……んんっ……！", "っはぁ……ドキドキしすぎてやばいっ……。"],
      accepted: ["んっ……！", "っ……ま、まだ、慣れないな……。"],
      publicRejected: ["や、やだ……人が見てるよ……！"],
      rejected: ["さ、さすがにそれはダメだよ！"],
      stronglyRejected: ["おい！？　何する気だ変態！！"],
    },
  },
  love: {
    hint: {
      rejected: ["…なんだそれ。イヤミか？"],
      ignored: ["そうなんだ～。"],
      received: ["ん？　それって……？"],
      fluttered: ["ちょっ、よくよく考えたら……", "は、恥ずかしいじゃないか。"],
    },
    joking: {
      rejected: ["正直ちょっと気持ち悪いんだけど……。"],
      ignored: ["空気読めない人だなぁ……。"],
      received: ["またまたぁ、他の男性にも", "同じこと言ってるだろう？"],
      fluttered: ["もう、口がうまいな。", "ちょっとドキッとした。"],
    },
    pressure: {
      rejected: ["ひどい……そんなこと言うなんて……。"],
      ignored: ["その言い方は無いんじゃないかな。"],
      received: ["そ、そんな言い方……。"],
      fluttered: ["えっ……う、うん……うれしい。"],
    },
    straight: {
      rejected: ["ごめん。その気は無いんだ。"],
      ignored: ["えーっと……それ、今言うことか？"],
      received: ["ありがとう。"],
      fluttered: ["ありがとう……！", "言葉にしてくれるの、すっごくうれしい。"],
    },
    passionate: {
      rejected: ["うっ……やめてくれよ。", "気持ち悪いし、意味わからないし……。"],
      ignored: ["へ？　……それ、今言うことか？", "違和感すごいんだけど……。"],
      received: ["あ、ありがとう……。", "そ、そこまで思ってくれてるなんて……。"],
      fluttered: ["恥ずかしい……でもうれしい……！"],
    },
  },
  tease: {
    light: {
      angry: ["そういうイジり方、いやだ。"],
      notInMood: ["からかわれて", "笑える気分じゃないんだけど……。"],
      accepted: ["ちょ、ちょっと……もう～、いじわるだな～。"],
    },
    scold: {
      leaveAngry: ["なんなんだよ！　もう顔も見たくない！"],
      angry: ["なんだよその言い方は……", "さすがにひどすぎるだろう。"],
      disappointed: ["……そんなこと言われたら", "いくら僕でもおこるよ。"],
      deflect: ["ちょ、ちょっと落ち着いてくれ。", "なんかイライラすることでもあった？"],
      obey: ["それは……ごめん……。"],
      aroused: ["っ……ごめんなさい……！", "あなたの言う通り、ですっ……！"],
    },
    hurt: {
      leaveAngry: ["だから痛いって言ってるだろう！"],
      angry: ["ちょっ、痛い！　いきなり何するんだ？！"],
      disappointed: ["……そんな強くされたら痛いし、", "いくら冗談でもおこるよ。"],
      deflect: ["おいっ、それは痛いって～！", "ほーら、お返しだ、くらえ～！"],
      obey: ["いっ……！　ご、ごめん！", "痛くしないでくれ！"],
      aroused: ["っ……あぁっ……そ、それ、強くされるの、", "ちょっと気持ちいいかも……。"],
    },
    eroticCommand: {
      leaveAngry: ["な、なに言ってるんだ……", "ただの変質者じゃないか！"],
      angry: ["な、なに言ってるんだ……", "ただの変質者じゃないか！"],
      disappointed: ["ちょっと……その冗談、全然笑えないよ？", "ただのセクハラだ。"],
      deflect: ["い・や・だ！", "やるわけないじゃん、もうっ……。"],
      obey: ["もう……ちょっとだけだぞ？", "……はい、終わり！"],
      aroused: ["うぅ……わ、わかった……。", "ほ、ほら、こ、これで……いいだろう……？", "はぁ……はぁ……。"],
    },
    humiliatingCommand: {
      leaveAngry: ["な、なに言ってるんだ！？", "あなた、頭おかしいよ！"],
      angry: ["な、なに言ってるんだ！？", "あなた、頭おかしいよ！"],
      disappointed: ["ちょっと……その冗談、全然笑えないよ？", "ただのいやがらせだ。"],
      deflect: ["なんだそれ？　なんかのプレイ？", "もう、ド変態だなぁ。"],
      obey: ["わ、わかったよ…………。", "…………もういいだろう？"],
      aroused: ["ハ、ハイッ！", "や、やる、やりますっ……！", "はぁ……はぁ……。"],
    },
  },
};

/** CE128 cmd 20–98. Branch conditions are resolved in the shared dialogue module. */
export const maitGreetingDialogue: CharacterGreetingDialogue = {
  servant: {
    love: ["えへへ……{{protagonist}}に", "会っただけで、なんでこんなに", "うれしくなっちゃうんだろうね。"],
    desire: ["{{protagonist}}！", "会いに来てくれてうれしいよ！", "はぁ……やっぱり夢より本物のほうが", "もっとかっこいいな……えへへ"],
    submission: ["あっ、{{protagonist}}！　{{timeGreeting}}！", "あの、僕、いい子してたよ。", "ご褒美欲しいな、なんて……。"],
  },
  /** CE9 cmd94／253: 元気中庸（マイト）同日再会。 */
  sameDayNonServant: ["また会ったね。"],
  sameDayServant: ["{{protagonist}}！", "また会いに来てくれてうれしい。"],
  hostile: ["……！　な、なにか用事？", "用が無ければ僕……その……。"],
  normal: ["あ、{{protagonist}}。", "{{timeGreeting}}。"],
  friendly: ["{{timeGreeting}}、{{protagonist}}。", "ちょっとおしゃべりでもする？"],
  intimate: {
    love: ["やあ、{{protagonist}}！", "おしゃべり大歓迎だよ♪"],
    desire: ["やあ、{{protagonist}}、", "今日もかっこいいね！", "あ、お世辞じゃないよ？"],
    submission: ["あ、{{protagonist}}。", "僕、今日も頑張ってるよ。"],
  },
  expressionByBranch: { charmedNegative: 2, hostile: 2 },
  expressionByRelationship: {
    "servant:love": 5,
    "servant:desire": 1,
    "servant:submission": 5,
    "intimate:love": 1,
    "intimate:desire": 1,
  },
  createPage: (lines, expression) => maitPage(lines, expression),
  createFarewellPage: () => maitPage(["じゃ、また。"], 2),
};

const maitPreferredApproach: Record<PreferredProtagonistType, ContactApproachId> = {
  dom: "assertive",
  cool: "cool",
  bright: "cheerful",
  gentle: "gentle",
};

const maitDislikedProtagonistType: Record<PreferredProtagonistType, PreferredProtagonistType> = {
  dom: "gentle",
  cool: "bright",
  bright: "cool",
  gentle: "dom",
};

const maitDislikedApproach: Record<PreferredProtagonistType, ContactApproachId> = {
  dom: "gentle",
  cool: "cheerful",
  bright: "cool",
  gentle: "assertive",
};

export function isMaitPreferredApproach(
  gameState: GameState,
  approachId: ContactApproachId,
) {
  return approachId === maitPreferredApproach[gameState.characters["03"].preferredProtagonistType];
}

export function isMaitDislikedApproach(
  gameState: GameState,
  approachId: ContactApproachId,
) {
  return approachId === maitDislikedApproach[gameState.characters["03"].preferredProtagonistType];
}

function resolveMaitFirstContactBaseRate(
  currentProtagonistType: PreferredProtagonistType | null,
  preferredProtagonistType: PreferredProtagonistType,
) {
  if (currentProtagonistType === preferredProtagonistType) return 120;
  if (currentProtagonistType === maitDislikedProtagonistType[preferredProtagonistType]) {
    return 70;
  }
  return 100;
}

function resolveMaitSecondContactBaseRate(
  currentProtagonistType: PreferredProtagonistType | null,
  preferredProtagonistType: PreferredProtagonistType,
) {
  if (currentProtagonistType === preferredProtagonistType) return 140;
  if (currentProtagonistType === maitDislikedProtagonistType[preferredProtagonistType]) {
    return 70;
  }
  return 110;
}

export function resolveMaitContactAcceptanceRate(
  gameState: GameState,
  approachId: ContactApproachId,
  sourceLocationId: string | null = null,
) {
  const character = gameState.characters["03"];
  if (!character) return 0;
  if (sourceLocationId === "maitHome" || character.activity.sleeping) return 0;
  const currentProtagonistType = resolveProtagonistPersonalityType(gameState);
  let rate = resolveMaitFirstContactBaseRate(
    currentProtagonistType,
    character.preferredProtagonistType,
  );
  if (approachId === maitPreferredApproach[character.preferredProtagonistType]) {
    rate += 30;
  } else if (approachId === maitDislikedApproach[character.preferredProtagonistType]) {
    rate -= 30;
  }
  return rate;
}

export function resolveMaitSecondContactAcceptanceRate(
  gameState: GameState,
  sourceLocationId: string | null = null,
) {
  const character = gameState.characters["03"];
  if (!character) return 0;
  if (sourceLocationId === "maitHome" || character.activity.sleeping) return 0;
  return resolveMaitSecondContactBaseRate(
    resolveProtagonistPersonalityType(gameState),
    character.preferredProtagonistType,
  );
}

export function resolveMaitReversePickupRate(gameState: GameState) {
  const character = gameState.characters["03"];
  if (!character) return 0;
  let rate = character.parameters.initiative + 20; // CE 2: 元気っ子 bonus.
  const currentType = resolveProtagonistPersonalityType(gameState);
  if (currentType === character.preferredProtagonistType) rate += 20;
  else if (currentType === maitDislikedProtagonistType[character.preferredProtagonistType]) rate -= 40;
  rate += character.parameters.affection * 5;
  return rate;
}

export function resolveMaitReversePickupGreeting(gameState: GameState) {
  return resolveCharacterTimeGreeting(gameState, "03");
}

export function resolveMaitFirstImpression(
  gameState: GameState,
  approachId: ContactApproachId,
  source: "active" | "reverse",
) {
  const character = gameState.characters["03"];
  const preferred = approachId === maitPreferredApproach[character.preferredProtagonistType];
  const disliked = approachId === maitDislikedApproach[character.preferredProtagonistType];
  const currentType = resolveProtagonistPersonalityType(gameState);
  const personalityPreferred = currentType === character.preferredProtagonistType;
  const personalityDisliked =
    currentType === maitDislikedProtagonistType[character.preferredProtagonistType];
  if (preferred && source === "active" && character.relationship.ignoredReversePickup) {
    return { kind: "ordinary" as const, delta: 0 };
  }
  if (preferred && personalityPreferred) return { kind: "excellent" as const, delta: 8 };
  if (preferred) return { kind: "good" as const, delta: 4 };
  if (disliked && personalityDisliked) return { kind: "terrible" as const, delta: -5 };
  if (disliked) return { kind: "bad" as const, delta: source === "active" ? -3 : -2 };
  return { kind: "ordinary" as const, delta: 2 };
}

export const maitContactDialogue = {
  unknown: maitPage(["…………。"], 0, "？？？"),
  reversePickup: (greeting: string) => maitPage(
    [
      `……ん？　あ、${greeting}。`,
      "おねえさんは剣士さん？　旅人さん？",
      "なんか強そうだし、",
      "タダモノじゃないよね？",
    ],
    0,
    "？？？",
  ),
  otherDateCasual: maitPage(["あ…………。"], 5),
  otherDateImpressed: maitPage(["あ…………。"], 5),
  sleeping: maitPage(["Ｚｚｚ……。"], 0),
  waking: maitPage(["……ん……は？　あっ……え、ええぇ？！", "なんだなんだ？！　ちょ、ちょっと！", "いくらなんでも、非常識すぎるよ。", "出てってくれ！"], 2),
  woken: maitPage(["……わかったならいいけど……。", "こんな時間に男の子の部屋に来るのは", "本当に失礼だよ？　……もう寝る。"], 2),
  wokenAccepted: (protagonistName: string): DialoguePageContent[] => [
    maitPage([`ん……んん……あ、${protagonistName}……？`, "こんな時間なのに会いに来てくれたんだ？"], 5),
  ],
  busy: maitPage(["ごめん。", "今は仕事中で、おしゃべりできないよ。"], 2),
  rejected: maitPage(["うーん、怪しい人だな……。", "ごめん。断るよ。"], 2),
  rejectedHomeOrSleep: maitPage(["だ、誰だよ。", "勝手にひとんちに入らないでくれ。", "早く出てって！　兵士さん呼ぶよ？"], 2),
  rejectedAfterPreviousOutdoor: maitPage(["はぁ、また来たよ……", "断るって言ったじゃん。", "なんてしつこいんだ。"], 2),
  rejectedAfterPreviousHomeOrSleep: maitPage(["だ・か・ら！　早く出てって！"], 2),
  secondRejected: maitPage(["だ・か・ら！　断るってば！"], 2),
  acceptedPreferred: maitPage(["あ……ああ、うん。なに？"], 5, "？？？"),
  // CE18（元気中庸）: V8 is the target's first-person pronoun, not the protagonist name.
  acceptedNeutral: (disliked = false) =>
    maitPage(["えっ、僕？", "ああ、別にいいよ。なに？"], disliked ? 2 : 0, "？？？"),
  acceptedAfterRefusal: maitPage(
    ["…………ふーん……そう……？", "……やっぱりなんか怪しいけど、", "悪い人じゃなさそう……？", "まあ、話くらい聞こうかな。"],
    0,
    "？？？",
  ),
  reverseIgnored: maitPage(["…………。"], 0),
  avoiding: maitPage(["……まだおこってるんだからな。"], 2),
} as const;

export const maitFirstContactResultDialogue = {
  excellent: narrationPage(["超バッチリな印象を与えた！"]),
  good: narrationPage(["バッチリ良い印象を与えた！"]),
  terrible: narrationPage(["最悪な印象を与えた。"]),
  bad: narrationPage(["悪い印象を与えた。"]),
  ordinary: narrationPage(["まあまあの印象を与えた。"]),
  acquainted: narrationPage(["マイトと知り合った！"]),
  profile: narrationPage(["シモベ候補：マイト", "剣術がスキで、", "騎士団に入るのが目標の純朴な元気少男。", "憧れている男性騎士がいる。"]),
} as const;

export function maitPortrait(expression: number = 0) {
  return {
    imageUrl: assetUrl(`assets/characters/03/portraits/0/${expression}_${[
      "futuu",
      "good",
      "bad",
      "kowai",
      "sulk",
      "shy",
      "edge",
      "ecstasy",
    ][expression] ?? "futuu"}.webp`),
    faceIndex: 0,
    alt: "マイト",
    layout: "single" as const,
  };
}

export function maitPage(
  lines: readonly string[],
  expression: number = 0,
  speaker: string | null = "マイト",
): EventPage {
  return {
    ...(speaker ? { speaker } : {}),
    lines: lines.map((line) => [{ text: line }]),
    portrait: maitPortrait(expression),
  };
}

export function narrationPage(
  lines: readonly string[],
  portrait?: EventPage["portrait"],
): EventPage {
  return {
    lines: lines.map((line) => [{ text: line, emphasis: "narration" as const }]),
    ...(portrait ? { portrait } : {}),
  };
}

// Compatibility entry point for legacy event imports; branch conditions remain shared.
export function resolveMaitGreeting(gameState: GameState, endingAfterGreeting = false): DialoguePageContent[] {
  return resolveGreetingDialogue(gameState, "03", maitGreetingDialogue, endingAfterGreeting);
}
