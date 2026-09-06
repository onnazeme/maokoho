import type { CharacterConversationDialogue } from "../../../game/conversation";
import type { CharacterGreetingDialogue } from "../../../game/dialogue";
import type { CharacterDepartureDialogue } from "../../../game/departure";
import type { CharacterContactDialogueContent } from "../dialogueContract";
import { characterPage, narrationPage, specialNarrationPage } from "../page";
import { CharacterId, CharacterProfile } from "./profile";

export { CharacterId };

/** CE128 cmd 100–183 (旧版 Actor04 キース). Branch conditions are resolved in the shared dialogue module. */
export const GreetingDialogue: CharacterGreetingDialogue = {
  developerTextOwner: { characterId: CharacterId, exportName: "GreetingDialogue" },
  servant: {
    love: ["{{protagonist}}、", "何か手伝えることはありますか？", "僕はあなたの力になりたいんです。"],
    desire: ["{{protagonist}}、あなたが僕を", "男にしてくれた女性です。僕はもう、", "あなたに出会う前の僕には戻れません……。"],
    submission: ["待っていました。", "会いに来てくれてありがとうございます。"],
  },
  /** CE9 cmd121／280–281: 堅物敬語（キース）同日再会。 */
  sameDayNonServant: ["ん？　よく会いますね。", "まだ何かご用でしょうか。"],
  sameDayServant: ["また会いましたね。", "今日は、一緒に居てくれる日ですか？"],
  hostile: ["……！　あ、あなたは……", "どうしてまた……。"],
  normal: ["{{timeGreeting}}。", "何かご用ですか？"],
  friendly: ["{{timeGreeting}}、{{protagonist}}。", "どうかしましたか？"],
  intimate: {
    love: ["{{timeGreeting}}、{{protagonist}}。", "いつも気軽に話しかけてくれて", "うれしいです。"],
    desire: ["{{timeGreeting}}、{{protagonist}}。", "いつも色々教えてくれて", "ありがとうございます。"],
    submission: ["{{timeGreeting}}、{{protagonist}}。", "いつも気にかけてくれて", "ありがとうございます。"],
  },
  createPage: (lines, expression) => characterPage(CharacterProfile, lines, expression),
  /** CE63 cmd67–70: 堅物敬語（スアン、キース）. */
  farewell: ["それじゃあ、また。"],
  createFarewellPage: () => characterPage(CharacterProfile, GreetingDialogue.farewell!, 0),
};

/** CE12 / CE18 / CE63.  The event sequence itself is shared in game/firstContact.ts. */
export const ContactDialogue: CharacterContactDialogueContent = {
  eventId: "keith-first-contact",
  busyEventId: "keith-busy",
  avoidingEventId: "keith-avoiding",
  unknown: characterPage(CharacterProfile, ["…………。"], 0, "？？？"),
  acceptedPreferred: characterPage(CharacterProfile, ["……！　な、なんですか、いきなり……。", "会ったことはないはず……ですよね？"], 0, "？？？"),
  acceptedNeutral: characterPage(CharacterProfile, ["いきなりなんですか？", "……おかしな女性ですね。"], 2, "？？？"),
  acceptedDisliked: characterPage(CharacterProfile, ["いきなりなんですか？", "……おかしな女性ですね。"], 2, "？？？"),
  acceptedAfterRefusal: characterPage(CharacterProfile, ["……！　そんなことを言うなんて、", "おかしな女性ですね。"], 2, "？？？"),
  /** CE17 cmd1185–1187: normal first refusal. */
  rejected: characterPage(CharacterProfile, ["お断りします。"], 2, "？？？"),
  /** CE17 cmd519–522: refused before, first contact of the day. */
  repeatedRejected: characterPage(CharacterProfile, ["またあなたですか。", "迷惑ですよ。"], 2, "？？？"),
  /** CE17 cmd296–301: second refusal after 食い下がる. */
  secondRejected: characterPage(CharacterProfile, ["正直に申し上げますが、", "あなたのような軽薄な女性とは", "関わりたくありません。", "近づかないでください。"], 2, "？？？"),
  impression: {
    excellent: narrationPage(["超バッチリな印象を与えた！"]),
    good: narrationPage(["バッチリ良い印象を与えた！"]),
    terrible: narrationPage(["最悪な印象を与えた。"]),
    bad: narrationPage(["悪い印象を与えた。"]),
    ordinary: narrationPage(["まあまあの印象を与えた。"]),
  },
  acquainted: narrationPage(["キースと知り合った！"]),
  profile: [
    specialNarrationPage(["シモベ候補　\\color[gold]{キース}", "巷で噂の美男騎士。", "騎士団のアイドル的存在。", "生真面目で、現騎士団長を尊敬している。"]),
  ],
  // CE17 cmd769–770 / cmd78–79: trespass or sleep, then persistence.
  rejectedHomeOrSleep: characterPage(CharacterProfile, ["……不法侵入です。", "今すぐ出ていってください。", "通報しますよ。"], 2, "？？？"),
  repeatedRejectedHomeOrSleep: characterPage(CharacterProfile, ["……聞こえませんでしたか？", "今すぐ出ていってください。"], 2, "？？？"),
  sleep: {
    sleeping: characterPage(CharacterProfile, ["Ｚｚｚ……。"], 0),
    unknown: characterPage(CharacterProfile, ["Ｚｚｚ……。"], 0, "？？？"),
    // CE66 cmd522–526 / cmd80–84 / cmd284,300–301.
    refused: characterPage(CharacterProfile, ["んん……。えっ！？　な、なんですか？", "…………え？　急用でもないのに……？", "正直言って迷惑です。", "早く出ていってください。"], 2),
    apologized: characterPage(CharacterProfile, ["……わかりましたから、", "もう出ていってください……。"], 0),
    accepted: ["……ん……、{{protagonist}}……？", "……あっ……す、すみません……。", "まだ頭がぼうっとしてて……。"],
  },
  /** CE116 cmd88–91, 330–335, 575–578, 783–789, 1039–1041, 1284–1287. */
  avoiding: {
    harassment: {
      awake: ["……僕に何か", "言うべきことがあるんじゃないですか？"],
      sleeping: [
        "……ん……。……！",
        "なんで、こんな時間に……！？",
        "いや、それより、僕に何か",
        "言うべきことがあるんじゃないですか？",
      ],
    },
    awkward: {
      awake: ["……{{timeGreeting}}。…………。"],
      sleeping: ["……ん……。……！", "なんで、こんな時間に……。"],
    },
    resentment: {
      awake: ["くっ……どこまで", "性根が腐ってるんだ……。"],
      sleeping: ["……ん……。……！！", "くっ……どこまで", "性根が腐ってるんだ……。"],
    },
  },
  busy: {
    /** CE15 cmd98–101: charm/servant/already-talked busy acceptance. */
    accepted: characterPage(CharacterProfile, ["勤務中ですが……仕方ありませんね。", "少しだけなら、まあ……。"], 0),
    /** CE15 cmd404–405: ordinary first busy refusal. */
    refused: characterPage(CharacterProfile, ["勤務中ですので、後にしてください。"], 2),
    /** CE15 cmd265–268: repeat busy refusal. */
    repeatedRefused: characterPage(CharacterProfile, ["……勤務中です。", "そういうのは本当に困るので", "やめてください。"], 2),
  },
};

/** CE60 cmd85–87／306–309／525–527／910–912／1052–1054, CE61 cmd72–74, CE62 cmd53–55, CE63 cmd67–70. */
export const DepartureDialogue: CharacterDepartureDialogue = {
  developerTextOwner: { characterId: CharacterId, exportName: "DepartureDialogue" },
  leaving: {
    otherDestination: characterPage(CharacterProfile, ["すみません。行くところがありますので、", "これで失礼します。"]),
    returnHome: characterPage(CharacterProfile, ["もうこんな時間……！", "そろそろ帰らなければいけませんので、", "これで失礼します。"]),
    goOut: characterPage(CharacterProfile, ["すみません。そろそろ出かけますので", "これで失礼します。"]),
    work: characterPage(CharacterProfile, ["これからお仕事ですから、", "失礼します。"]),
    sleep: characterPage(CharacterProfile, ["もうこんな時間……！", "あの、僕はもう寝ますので、そろそろ……。"]),
  },
  farewell: characterPage(CharacterProfile, ["それじゃあ、また。"]),
  retainAccepted: characterPage(CharacterProfile, ["うーん、それならいいですが……。"]),
  retainRefused: characterPage(CharacterProfile, ["いいえ、それはダメです。"]),
};

/** Legacy sources: CE26 cmd 239～243; CE38 result blocks cmd 344～2907. */
export const ConversationDialogue: CharacterConversationDialogue = {
  developerTextOwner: { characterId: CharacterId, exportName: "ConversationDialogue" },
  talk: {
    place: {
      home: ["あの、お茶菓子出しましょうか？"],
      special: {
        "04:11": ["いつもこの東門で門番をしているのですが、", "同僚のミョーな視線が少し気になります。", "やはり、男性の門番は迫力が足りなくて", "頼りないと思われているのでしょうか。", "自分では頑張っているつもりですが……。"],
        "04:19": ["この場所の衛兵を任されているのは", "とても名誉なことだと思います。"],
        "04:22": ["モダンシティの商店街は、", "さすが発展してますね。", "色んなお店を見て回るだけで、", "とても楽しそうです。"],
        "04:38": ["王城勤めになって以来、", "この食堂には大変お世話になってます。", "僕のおすすめメニューは……", "シーフードカレーですね。"],
        "04:57": ["ここの武器屋と装備屋は騎士団でも", "噂になっているので、", "前から興味がありました。", "来れてうれしいです。"],
        "04:67": ["ここは古代の氷の魔物によって", "作られた洞窟だと聞きました。", "すごいですね……。大自然の神秘です。"],
        "04:81": ["人の戦い方を観察するのは、", "とても勉強になりますね。"],
      },
      crowded: ["にぎやかなところですね。"],
      known: ["ここで生まれ育ったから、", "この街のことはよく知っています。"],
      unknown: ["{{locationName}}ですか。", "ここはどういうところですか？"],
      repeat: ["えっ、またその話ですか？"],
    },
    trend: { variants: [{ lines: ["クイング山の山賊団を義賊などと言う人も", "いるようですが、賊は賊だと思います。", "他人から金品を略奪するような行為は", "やはりあってはならないことです。"] }], response: { repeat: ["えっ、またその話ですか？"], failure: ["僕に話す意味がわかりません。"], weak: ["それは聞きましたが。"], moderate: ["そういうことですか。"], good: ["はい、その通りです。"], great: ["有意義なお話ができて、うれしく思います。"] } },
    hobby: { variants: [{ requiresAcquainted: true, oneIn: 4, lines: ["小さい頃、魔物に襲われて、当時まだ", "騎士になったばかりのゼネル様に命を", "助けられたことがあって……。あの時から、", "僕はゼネル様をとても尊敬しています。"] }, { oneIn: 3, lines: ["休日はほぼ必ず服屋さんに行くほど、", "服がスキです。", "仕事が忙しくておしゃれする機会が", "あまりないのが残念ですが。"] }, { lines: ["騎士団の仕事を一生懸命に頑張って、", "お金を貯めて、両親と弟に", "少しでも楽にさせたいです。"] }], response: { repeat: ["えっ、またその話ですか？"], failure: ["僕に話す意味がわかりません。"], weak: ["それは聞きましたが。"], moderate: ["そういうことですか。"], good: ["はい、その通りです。"], great: ["有意義なお話ができて、うれしく思います。"] } },
    love: { variants: [{ lines: [] }], response: { repeat: ["えっ、またその話ですか？"], failure: ["……不快な質問です。"], weak: ["それがどうしたんですか。"], moderate: ["それもそうですね……。"], good: ["そうですね……僕もそう思います。"], great: ["恥ずかしいこと言いますね……。"] } },
    erotic: { variants: [{ lines: [] }], response: { repeat: ["えっ、またその話ですか？"], failure: ["……最低の質問です。"], weak: ["それがどうしたんですか。"], moderate: ["あなたがＭだと思うのなら、", "たぶんそうでしょう。", "自分では何とも言えません。"], good: ["……どちらかというとＳじゃないですか？", "自分をＭだと思ったことはありません。"], great: ["正直、恥ずかしいです。"] } },
  },
  compliment: {
    invalid: ["……具体的にどういうことですか？"],
    normal: ["いえ、とんでもないです。"],
    repeat: ["何度も言わなくて大丈夫です。"],
    failure: {
      cute: ["軽々しくそんなことを言うのは、", "どうかと思います。"],
      kind: ["……心にもないお世辞を言わないでください。"],
      cool: ["……それは男性にとっては", "褒め言葉じゃないでしょう。"],
      beautiful: ["……心にもないお世辞を言わないでください。"],
      effort: ["具体的にどのことを言ってるんですか？"],
    },
    success: {
      cute: ["あなたに言われると、照れますね……。"],
      kind: ["そんな風に言ってもらえるのはうれしいです。"],
      cool: ["その……ありがとう。正直うれしいです。"],
      beautiful: ["そ、そんなことないと思いますけど……。", "でも、ありがとうございます。"],
      effort: ["いえ、当たり前のことを", "しているだけですよ。でも……", "ありがとうございます。励みになります。"],
    },
  },
  touch: {
    subtle: {
      rejected: ["あの……近すぎませんか？", "もう少し離れてください。"],
      noticed: ["……？　あれ？"],
      accepted: ["そうですか……。"],
      aware: ["あっ…………。い、いえ、特に何も……。"],
    },
    gentle: {
      rejected: ["いきなり人の体に触るのは非常識ですよ。"],
      insufficient: ["こ、こうされると、", "もっと……ほしくなってしまいます。", "よ、欲ばりで、すみません……。"],
      headpat: ["あの、僕の頭を撫でるのは、", "どういう意味でしょうか……？", "イヤというわけじゃありませんが……。"],
      handholding: ["あなたに手を握られているのは……", "なんだか…………。"],
    },
    hug: {
      rejected: ["断ります！　近づかないでください。"],
      resisted: ["やめてください……あなたは人との", "距離感が近すぎると思います。"],
      uneasy: ["……正直、ハグは苦手ですが……", "あなたにされるのは、大丈夫のようです。"],
      fluttered: ["……あなたにとっては、", "ただの挨拶でしょうか……。"],
      ecstatic: ["……あなたに抱きしめられると、", "とても……幸せな気分になります……。"],
    },
    kiss: {
      firstEcstatic: ["んっ……んふっ……！！　はぁ……はぁ……", "ど、どうして……今までずっと、", "し、してくれなかったんですか……？"],
      firstSecluded: ["ん…………！　……あ、あなたと……", "キスすることになるなんて……あっ、いえ、", "わ、悪い意味じゃないんですよ？"],
      firstPublic: ["ん…………！　……ま、まさか……", "この場所で、なんて……うっ、", "み、見られてしまいますよ……。"],
      ecstatic: ["んんっ！　んっ、んちゅ、んふっ……！", "っはぁ、はぁ……あ、あなたとのキスは", "き、気持ち良すぎて、僕をダメにする……。"],
      fluttered: ["んんっ……ふっ……ちゅ……んふっ……", "っ……もっと……あなたとキスしたいと、", "思ってしまっています……。"],
      accepted: ["んっ……。", "……その……あなたは僕に", "キスをするのがスキ……でしょうか？"],
      publicRejected: ["だ、駄目でしょう……", "場所を考えてください。"],
      rejected: ["それは冗談でできることじゃありませんよ！"],
      stronglyRejected: ["やめてください！　何考えてるんですか？！"],
    },
  },
  love: {
    hint: {
      rejected: ["正直、気味悪いです。"],
      ignored: ["……そうですか。"],
      received: ["そうですか……。", "それは、その……よかったです。"],
      fluttered: ["そ、そうですか。", "……少し……照れくさいですね。"],
    },
    joking: {
      rejected: ["それは冗談で言うことじゃないと思います。"],
      ignored: ["変な気遣いはしないでください。"],
      received: ["はいはい、わかりました。"],
      fluttered: ["ふふっ……信じちゃいますよ？"],
    },
    pressure: {
      rejected: ["もし冗談じゃなかったら、", "あなたを軽蔑します……。"],
      ignored: ["どうしてそのような言い方をするんですか。"],
      received: ["あなたは……", "あ、いえ、なんでもありません。"],
      fluttered: ["あなたにそう言われると、", "ドキドキしてしまいます……。"],
    },
    straight: {
      rejected: ["申し訳ないけど、", "その気持ちには応えられません。"],
      ignored: ["……この雰囲気で言うことじゃないと", "思いますが。"],
      received: ["僕も……あなたを", "尊敬できる方だと思っています。"],
      fluttered: ["そうストレートに言われると、", "なかなか照れますが、", "それ以上に、とてもうれしいんです。"],
    },
    passionate: {
      rejected: ["やめてください。正直気持ち悪いです。"],
      ignored: ["……時と場合を考えてください。"],
      received: ["え、えっと……あなたの", "熱い気持ちはわかりました。"],
      fluttered: ["あ、ありがとうございます……。", "その……うれしいです。"],
    },
  },
  tease: {
    light: {
      angry: ["失礼な人ですね……。"],
      notInMood: ["……笑える気分じゃありません。"],
      accepted: ["も、もう勘弁してください……。"],
    },
    scold: {
      leaveAngry: ["……話の通じない人とは", "関わりたくありません。"],
      angry: ["やめてください。僕はあなたからそのような", "侮辱を受けるいわれは無いはずです。"],
      disappointed: ["そんなことを言う人だとは", "思いませんでした。……ガッカリです。"],
      deflect: ["……つまり、何が言いたいんですか？", "もっと普通に話してください。"],
      obey: ["気に障ったのなら……謝ります。"],
      aroused: ["……っ……！　申し訳、ございません……。"],
    },
    hurt: {
      leaveAngry: ["……暴力的な人とは", "関わりたくありません。"],
      angry: ["っ……暴力はやめてください。"],
      disappointed: ["っ……。そんな乱暴な人だとは", "思いませんでした。……ガッカリです。"],
      deflect: ["っ……親しく接してくれるのは", "うれしいですが、少しは手加減してください。"],
      obey: ["っ！　……ごめんなさいするから、", "痛いのはやめてほしいです……。"],
      aroused: ["……っ！　て、手間を取らせて……", "申し訳、ございません……。"],
    },
    eroticCommand: {
      leaveAngry: ["申し訳ないけどあなたのような変質者とは", "関わりたくありません。"],
      angry: ["申し訳ないけどあなたのような変質者とは", "関わりたくありません。"],
      disappointed: ["……それは完全にセクハラです。", "冗談で言うことじゃありません。"],
      deflect: ["断ります。……はぁ、なんでそういうことを", "思いつくんでしょうかね……。"],
      obey: ["しょうがない人ですね……。", "…………。このくらいで満足してください。"],
      aroused: ["い、今、ですか……？　は、はい……。", "これで、いいですか…………。", "っ……な、なにか言ってください……。"],
    },
    humiliatingCommand: {
      leaveAngry: ["……申し訳ないけど、あなたのような", "無礼者とは関わりたくありません。"],
      angry: ["……申し訳ないけど、あなたのような", "無礼者とは関わりたくありません。"],
      disappointed: ["……それは完全にイジメです。", "冗談で言うことじゃありません。"],
      deflect: ["断ります。", "はぁ、悪乗りもほどほどにしてください……。"],
      obey: ["何が楽しいのかわかりませんが……。", "…………。このくらいで許してください。"],
      aroused: ["は、はい……わかりました…………。", "…………っ……。あ、あなたには……", "そんな風に見えたんですか……あぁ……。"],
    },
  },
  portraitExpressions: {
    "compliment:beautiful": { success: 1 },
    "compliment:effort": { success: 0 },
    "tease:light": { notInMood: 0 },
    "tease:scold": { obey: 0 },
    "tease:hurt": { deflect: 2, obey: 0 },
    "tease:eroticCommand": { obey: 0 },
  },
};
