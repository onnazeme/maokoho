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
  // CE98 cmd2962 switches to face 2 after the pause in 7009.
  trainingOpeningExpressions: { roomAcceptingFollowup: 2 },
  trainingOpening: {
    devoted: ["{{protagonistAddress}}……。"],
    practiced: ["あ、あなたに……ゆだねます……。"],
    charmed: ["あ……。"],
    away: ["あ、あの……こういう場所で", "することじゃないと思うんですが……。"],
    atHome: ["あ、あの……", "よ、よろしくお願いします……。"],
    acceptedServant: ["……ん…………なに……？"],
    wake: ["……ん…………なに……？"],
    acceptedAsleepWoken: ["ちょ、ちょっと待ってください……！"],
    refusedAsleepWoken: ["ッ！？　な、何するんですか！", "やめてください！！", "気でも狂ったんですか？！"],
    acquainted: ["！？　な、何するんですか！", "やめてください！", "ちょっと、気でも狂ったんですかっ？！", "こんなことしても、何にもなりませんよ！"],
    unknown: ["！？　な、なんですかあなたは？！"],
    roomResistant: ["……………………。"],
    roomResigned: ["……くっ…………。"],
    roomAccepting: ["っ……！　来ましたか……。"],
    roomAcceptingFollowup: ["こんなこと……いつまで……。"],
  },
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

/** CE60 cmd85–87／306–309／525–527／718–720／910–912／1052–1054, CE61 cmd72–74, CE62 cmd53–55, CE63 cmd67–70. */
export const DepartureDialogue: CharacterDepartureDialogue = {
  developerTextOwner: { characterId: CharacterId, exportName: "DepartureDialogue" },
  leaving: {
    otherDestination: characterPage(CharacterProfile, ["すみません。行くところがありますので、", "これで失礼します。"]),
    returnHome: characterPage(CharacterProfile, ["もうこんな時間……！", "そろそろ帰らなければいけませんので、", "これで失礼します。"]),
    goOut: characterPage(CharacterProfile, ["すみません。そろそろ出かけますので", "これで失礼します。"]),
    work: characterPage(CharacterProfile, ["これから仕事ですので", "失礼します。"]),
    sleep: characterPage(CharacterProfile, ["もうこんな時間……！", "あの、僕はもう寝ますので、そろそろ……。"]),
  },
  farewell: characterPage(CharacterProfile, ["それじゃあ、また。"]),
  retainAccepted: characterPage(CharacterProfile, ["うーん、それならいいですが……。"]),
  retainRefused: characterPage(CharacterProfile, ["いいえ、それはダメです。"]),
  extensionEnded: characterPage(CharacterProfile, ["そろそろ時間ですよ？", "今度こそ失礼します。"]),
};

/** Legacy sources: CE26 cmd 239～243; CE38 result blocks cmd 344～2907. */
export const ConversationDialogue: CharacterConversationDialogue = {
  developerTextOwner: { characterId: CharacterId, exportName: "ConversationDialogue" },
  /** CE98 cmd2972-3070; CE65 cmd130-132 V80=あなた, first-person 僕. */
  dateInvitation: {
    refused: [
      { expression: 0, lines: ["お誘いはありがたいんですが、", "あなたとはまだそこまで", "親しい間柄ではないと認識しています。"] },
      { expression: 0, lines: ["申し訳ないですが、", "遠慮させてもらいます。"] },
    ],
    repeatedRefusal: [{ expression: 2, lines: ["……さっきすでに", "丁重に断ったはずです。", "何度聞いても結果は変わりません。"] }],
    accepted: [{ expression: 0, lines: ["問題無いです。", "じゃ、一緒に行きましょう。"] }],
    tooEarly: [{ expression: 2, lines: ["この時間から誘うのは", "非常識じゃないですか？", "僕は遠慮させてもらいます。"] }],
    tooLateHome: [{ expression: 2, lines: ["この遅い時間に誘うのは", "非常識でしょう。", "遠慮させてもらいます。"] }],
    tooLateAway: [{ expression: 2, lines: ["僕はそろそろ帰るつもりです。", "今から出歩く気にはなりませんので、", "遠慮させてもらいます。"] }],
    workSoon: [{ expression: 0, lines: ["いいえ。僕は今から仕事がありますから、", "遠慮させてもらいます。"] }],
    working: [{ expression: 0, lines: ["いいえ。僕はまだ仕事がありますから、", "遠慮させてもらいます。"] }],
    schoolSoon: [{ expression: 0, lines: ["いいえ。僕は今から学校がありますから、", "遠慮させてもらいます。"] }],
    atSchool: [{ expression: 0, lines: ["いいえ。僕はまだ授業がありますから、", "遠慮させてもらいます。"] }],
    persuasionRefused: [{ expression: 2, lines: ["……さっきすでに断りました。", "理由も言いました。", "何度聞いても結果は変わりません。"] }],
    persuasionAccepted: [
      { expression: 0, lines: ["そうですか……。"] },
      { expression: 5, lines: ["ま、まあ、", "そういうことなら、付き合いましょう。"] },
    ],
  },
  /** CE98 8005–80085 / 910–913; complete branch provenance in dateFlowSources.json. */
  // CE98 9010/9020/9030/9040; author-approved revision and semantic pages.
  witness: {
  "conversation": [
    {
      "expression": 0,
      "lines": [
        "この前、あなたと",
        "楽しく話してた男性はあなたと",
        "どういう関係なんでしょうか……。"
      ]
    },
    {
      "expression": 0,
      "lines": [
        "い、いえ、答えづらかったら",
        "別にいいです。",
        "ちょっと気になっただけです。"
      ]
    }
  ],
  "date": [
    {
      "expression": 0,
      "lines": [
        "この前、あなたと連れ立って",
        "歩いてた男性はあなたと",
        "どういう関係なんでしょうか……。"
      ]
    },
    {
      "expression": 0,
      "lines": [
        "い、いえ、答えづらかったら",
        "別にいいです。",
        "ちょっと気になっただけです。"
      ]
    }
  ],
  "intimacy": [
    {
      "expression": 5,
      "lines": [
        "この前、あなたと",
        "親密そうにしてた男性は",
        "やはりあなたの恋人なんでしょうか……。"
      ]
    },
    {
      "expression": 5,
      "lines": [
        "い、いえ、答えづらかったら",
        "別にいいです。",
        "ちょっと気になっただけです。"
      ]
    }
  ],
  "servantIntimacy": [
    {
      "expression": 5,
      "lines": [
        "この前、あなたが男性と……",
        "親しくしてるところを",
        "見かけたんですが……。"
      ]
    },
    {
      "expression": 5,
      "lines": [
        "い、いいえ。そのこと自体は",
        "別にいいです。ただ、場所は",
        "選んだほうが良いと思います……。"
      ]
    }
  ]
},
  dateFlow: {
    /** CE9 cmd442 (V60=5, Actor≠11); CE146 cmd21 (V59=3). */
    dateTalkOrdinary: [{ expression: 0, lines: ["ここですか？　わかりました。"] }],
    dateTalkSecluded: [{ expression: 5, lines: ["ここは……。"] }],
  "910": [
    {
      "expression": 0,
      "lines": [
        "何を企んでるんですか。",
        "その手には乗りません。"
      ]
    }
  ],
  "911": [
    {
      "expression": 0,
      "lines": [
        "そのひつようはありません。",
        "ここでいいでしょう。"
      ]
    }
  ],
  "912": [
    {
      "expression": 0,
      "lines": [
        "ただのヘリクツにしか聞こえません。"
      ]
    }
  ],
  "913": [
    {
      "expression": 0,
      "lines": [
        "あなたがそこまで言うなら、",
        "まあ、いいでしょう……。"
      ]
    }
  ],
  "914": [{ "expression": 0, "lines": ["それで、ここで何を話したいんですか。"] }],
  "915": [{ "expression": 5, "lines": ["……静かですね。", "な、何か言ってください……。"] }],
  "8005": [
    {
      "expression": 0,
      "lines": [
        "ん？　そこは行き止まりじゃないんですか",
        "？",
        "引き返しましょう。"
      ]
    }
  ],
  "8006": [
    {
      "expression": 2,
      "lines": [
        "……その冗談は笑えません。",
        "まさか本気じゃないでしょうね？"
      ]
    }
  ],
  "8007": [
    {
      "expression": 2,
      "lines": [
        "……{{protagonistAddress}}？",
        "　何してるんですか。",
        "お知り合いですか？",
        "とてもそうは見えませんが。"
      ]
    }
  ],
  "80071": [
    {
      "expression": 2,
      "lines": [
        "……{{protagonistAddress}}。",
        "今じゃなくても……いえ、",
        "なんでもありません。"
      ]
    }
  ],
  "80081": [
    {
      "expression": 0,
      "lines": [
        "ああ、あなたですか。",
        "……ん？　その人をほったらかして、",
        "{{firstPerson}}と話していていいのですか？"
      ]
    }
  ],
  "80082": [
    {
      "expression": 0,
      "lines": [
        "ああ、{{protagonistAddress}}ですか。",
        "ん？　その人は……。",
        "……い、いえ、なんでもありません。",
        "２人で楽しんでいってください……。"
      ]
    }
  ],
  "80083": [
    {
      "expression": 2,
      "lines": [
        "あ、ああ、{{protagonistAddress}}",
        "ですか……。",
        "お疲れ様……はさすがに失礼ですよね。",
        "すみません。"
      ]
    },
    {
      "expression": 2,
      "lines": [
        "えっと……頑張ってください。"
      ]
    }
  ],
  "80084": [
    {
      "expression": 1,
      "lines": [
        "ああ、{{protagonistAddress}}ですか。",
        "……ふっ、さすがですね。",
        "まあ、楽しんでいってください。"
      ]
    }
  ],
  "80085": [
    {
      "expression": 0,
      "lines": [
        "あ、ああ、{{protagonistAddress}}か……。",
        "その人は……。い、いえ、",
        "なんでもないです。",
        "２人で……楽しんでいってください。。"
      ]
    }
  ]
},
  /** Legacy CE98 cmd3141–3195; CE123 ending variants 8101–8107. */
  dateEnding: {
    homeLowHeat: [{ expression: 0, lines: ["急用ならしかたありませんが……", "事前にわからなかったのですか？", "まあいいです。では、また。"] }],
    timeUp: [{ expression: 0, lines: ["ああ、もうこんな時間ですか……。"] }],
    homeEscort: [{ expression: 1, lines: ["わざわざここまで", "送ってくれたんですね。", "ありがとうございます。"] }],
    lowHeat: [
      { expression: 2, lines: ["あまり有意義な時間の", "過ごし方じゃありませんでしたが、", "気分転換になりました。"] },
      { expression: 2, lines: ["ありがとうございます。", "では、また。"] },
    ],
    heat5To9: [
      { expression: 0, lines: ["あなたのおかげで、", "有意義な時間の過ごし方が", "できました。", "ありがとうございます。"] },
      { expression: 0, lines: ["では、また。"] },
    ],
    heat10To14: [{ expression: 1, lines: ["あなたのおかげで、有意義で", "楽しい時間を過ごせました。", "ありがとうございます。", "では、また。"] }],
    heat15Plus: [{ expression: 1, lines: ["今日は楽しかったです。", "その……とても良い時間を", "過ごせました。これも", "{{protagonistAddress}}のおかげでしょうね。"] }, { expression: 1, lines: ["ありがとうございます。", "では……また。"] }],
  },
  talk: {
    place: {
      home: ["あの、お茶菓子出しましょうか？"],
      special: {
        "04:11": ["いつもこの東門で", "門番をしているのですが、", "同僚のミョーな視線が少し気になります。", "やはり、男性の門番は迫力が足りなくて", "頼りないと思われているのでしょうか。", "自分では頑張っているつもりですが……。"],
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
    hobby: { variants: [{ requiresAcquainted: true, oneIn: 4, lines: ["小さい頃、新人騎士だったゼネル様に", "命を助けられたことがあります。", "あの時から、僕はゼネル様を", "とても尊敬しています。"] }, { oneIn: 3, lines: ["休日はほぼ必ず服屋さんに行くほど、", "服がスキです。", "仕事が忙しくておしゃれする機会が", "あまりないのが残念ですが。"] }, { lines: ["騎士団の仕事を一生懸命に頑張って、", "お金を貯めて、両親と弟に", "少しでも楽にさせたいです。"] }], response: { repeat: ["えっ、またその話ですか？"], failure: ["僕に話す意味がわかりません。"], weak: ["それは聞きましたが。"], moderate: ["そういうことですか。"], good: ["はい、その通りです。"], great: ["有意義なお話ができて、うれしく思います。"] } },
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
      rejected: ["いきなり人の体に触るのは非常識ですよ。"],
      noticed: ["……？　あれ？"],
      repeatedNotice: ["あの……近すぎませんか？", "もう少し離れてください。"],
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
  initiative: {
    prompts: {
      "loveQuestion.type": { lines: ["参考までに少しお聞きしたいのですが、", "{{protagonist}}は、その……", "どのような男性をこのましいと", "考えているのでしょうか？"], expression: 5 },
      "loveQuestion.age": { lines: ["女性は、年上派より年下派のほうが", "多いらしいですが……", "あの、{{protagonist}}はどうですか？"], expression: 5 },
      "intimateQuestion.0": { lines: ["あなたは自分のことを", "サドとマゾのどちらだと思っていますか？"], expression: 0 },
      "intimateQuestion.1": { lines: ["女性は全員下心を持っていると", "聞いたことがあります。", "本当でしょうか？"], expression: 0 },
      "intimateQuestion.2": { lines: ["{{protagonist}}は……", "その、なんというか……", "せ、性欲の強い男性は", "きらい、ですか……？"], expression: 0 },
      action7: { lines: ["……あなたはやさしいですね。"], expression: 0 },
      action11: { lines: ["そういえば……。"], expression: 0 },
      action12: { lines: ["手をつないでも……いいですか？"], expression: 0 },
      action13: { lines: ["じっとしていてください……。"], expression: 5 },
      action14: { lines: ["あの……目を閉じてください……。"], expression: 5 },
      "affection.servant": { lines: ["僕は、{{protagonist}}だけのものです。", "{{protagonist}}以外、考えられません。"], expression: 5 },
      "affection.love": { lines: ["{{protagonist}}のことがスキです。", "……たまには自分の気持ちを", "素直に伝えようと思って。"], expression: 5 },
      action22: { lines: ["あなたのような人とは", "関わりたくありません。", "どこか行ってください。"], expression: 2 },
      action26: { lines: ["あの……今日、あなたと過ごしたいです。", "デ、デートに連れて行ってくれませんか？"], expression: 5 },
    },
    reactions: {
      1: { lines: ["なるほど。"], expression: 0 },
      2: { lines: ["な、なるほど……。"], expression: 0 },
      3: { lines: ["…………そう、ですか。"], expression: 2 },
      4: { lines: ["フフッ……。"], expression: 1 },
      5: { lines: ["フフ……。"], expression: 5 },
      6: { lines: ["えっ？"], expression: 0 },
      7: { lines: ["むっ……。"], expression: 2 },
      8: { lines: ["わかりました。"], expression: 0 },
      10: { lines: ["まあ、そうですね……。"], expression: 0 },
      11: { lines: ["確かにそうですね。"], expression: 0 },
      12: { lines: ["はい。まったくその通りですね。"], expression: 0 },
      13: { lines: ["そ、そう……ですね……。"], expression: 5 },
      14: { lines: ["僕と同じ考えですね。"], expression: 0 },
      15: { lines: ["はい、同感です。"], expression: 0 },
      16: { lines: ["僕もです。"], expression: 0 },
      20: { lines: ["そうとは言い切れないと思いますが。"], expression: 0 },
      21: { lines: ["いいえ、それは違います。"], expression: 0 },
      22: { lines: ["いいえ、まったく違います。"], expression: 2 },
      23: { lines: ["それは……今言うことじゃないでしょう。"], expression: 2 },
      24: { lines: ["そうですか？　あまり納得できませんが。"], expression: 2 },
      25: { lines: ["正直、僕には理解できません。"], expression: 0 },
      26: { lines: ["正直、僕には全く理解できません。"], expression: 2 },
      30: { lines: ["そうですか。正直あまり", "興味はありませんが……。"], expression: 0 },
      31: { lines: ["なかなか興味深い話ですね。"], expression: 0 },
      32: { lines: ["とても興味深い話ですね。", "もっと知りたくなりました。"], expression: 0 },
      40: { lines: ["……その言い方は", "あまりよくないでしょう。"], expression: 0 },
      41: { lines: ["……その言い方はよくないでしょう。"], expression: 2 },
      42: { lines: ["……その言い方はひどいと思います。"], expression: 2 },
      43: { lines: ["……それはよくないでしょう。"], expression: 2 },
      44: { lines: ["それは絶対にやめてください。"], expression: 2 },
      45: { lines: ["……？　何をじろじろ", "見てるんですか……。"], expression: 2 },
      50: { lines: ["えっ……頭がおかしくなったんですか？"], expression: 2 },
      51: { lines: ["い、いえ……それは違う……と思います。"], expression: 5 },
      52: { lines: ["そ、そうですか……。", "す、すみません……どう答えたら", "いいのか、よくわかりません……。"], expression: 5 },
      53: { lines: ["そ、それはやめてください……。"], expression: 4 },
      54: { lines: ["そ、その……う、うれしいですね……。"], expression: 5 },
      55: { lines: ["…………っ……", "そ、その視線、すごく、", "気になります……。"], expression: 5 },
      60: { lines: ["それは……本当でしょうか？"], expression: 0 },
      61: { lines: ["少し疑問の余地がありますね……。"], expression: 0 },
      62: { lines: ["正直言って、それは", "信じられませんね……。"], expression: 2 },
      63: { lines: ["あの……おっしゃる意味がわかりません。"], expression: 0 },
      64: { lines: ["あの……意味がわかりません。"], expression: 0 },
      70: { lines: ["あ、ありがとうございます……。"], expression: 5 },
      71: { lines: ["ありがとうございます。"], expression: 0 },
      72: { lines: ["ありがとうございます。", "とてもうれしく思います。"], expression: 1 },
      73: { lines: ["それは……本当にすみません……。"], expression: 2 },
      74: { lines: ["！　す、すみません……！"], expression: 0 },
      75: { lines: ["……すみません。", "正直納得できませんが……。"], expression: 2 },
      80: { lines: ["ええ、まあ、はい。そうしましょう。"], expression: 0 },
      81: { lines: ["はい。そうしましょう。"], expression: 0 },
      82: { lines: ["いいですね。そうしましょう。"], expression: 1 },
      83: { lines: ["正直あまり気が進みません……。"], expression: 0 },
      84: { lines: ["正直言って、気が進みません……。"], expression: 0 },
      85: { lines: ["やめましょう。全く気が進みません。"], expression: 2 },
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
