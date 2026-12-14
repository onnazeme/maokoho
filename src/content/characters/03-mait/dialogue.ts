import type { CharacterGreetingDialogue, DialoguePageContent } from "../../../game/dialogue";
import type { CharacterConversationDialogue } from "../../../game/conversation";
import type { CharacterDepartureDialogue } from "../../../game/departure";
import type { CharacterContactDialogueContent } from "../dialogueContract";
import { characterPage, narrationPage, specialNarrationPage } from "../page";
import { CharacterId, CharacterProfile } from "./profile";

export { CharacterId };

/** Legacy sources: CE26 cmd 202～206; CE38 result blocks cmd 262～2907. */
export const ConversationDialogue: CharacterConversationDialogue = {
  developerTextOwner: { characterId: CharacterId, exportName: "ConversationDialogue" },
  dateSpotHeroCompliment: [
    { expression: 5, lines: ["な、なにを言ってんの～！", "僕みたいなのと一緒にされたら、", "さすがにマリー様に失礼だよ。"] },
    { expression: 5, lines: ["いや、褒めてくれるのは", "うれしいけど……。"] },
  ],
  /** CE90 cmd3082-3177; full conditions/indexes: phase7-date-core-source-audit.md. */
  dateInvitation: {
    refused: [{ expression: 0, lines: ["……は？　いきなりそんなこと", "言われても……。", "悪いけど遠慮するよ。"] }],
    repeatedRefusal: [{ expression: 2, lines: ["いやだからイヤだって言ってんじゃん……", "しつこい女はキラわれるよ？"] }],
    accepted: [{ expression: 0, lines: ["今から？", "えっと……うん、いいよ。"] }],
    tooEarly: [{ expression: 2, lines: ["え～、まだちょっと早すぎない？", "朝っぱらから歩き回りたくないよ……。"] }],
    tooLateHome: [{ expression: 2, lines: ["いや、もうすぐ寝る時間だから、", "今からデートはちょっと……。"] }],
    tooLateAway: [{ expression: 2, lines: ["いや、もうこんな時間だから、", "今からデートはちょっと……。"] }],
    workSoon: [{ expression: 0, lines: ["今日これから仕事があるんで", "無理なんだ。ごめん。", "休日なら大丈夫だけど……。"] }],
    working: [{ expression: 0, lines: ["まだ仕事中だから無理だ。ごめん。", "休日なら大丈夫だけど……。"] }],
    schoolSoon: [{ expression: 0, lines: ["今日これから学校があるんで", "無理なんだ。ごめん。", "休日なら大丈夫だけど……。"] }],
    atSchool: [{ expression: 0, lines: ["まだ授業があるから無理だ。ごめん。", "休日なら大丈夫だけど……。"] }],
    persuasionRefused: [{ expression: 2, lines: ["やっぱりちょっと……無理かな。"] }],
    persuasionAccepted: [
      { expression: 0, lines: ["そうだな…………。"] },
      { expression: 5, lines: ["じゃあ、行っちゃおっか。"] },
    ],
  },
  /** CE90 8005–80085 / 910–913; complete branch provenance in dateFlowSources.json. */
  // CE90 9010/9020/9030/9040; author-approved revision and semantic pages.
  witness: {
  "conversation": [
    {
      "expression": 0,
      "lines": [
        "{{protagonistAddress}}って、他の男の人とも",
        "楽しそうにしゃべるんだね。",
        "……あっ、ちょっと見てたってだけ。"
      ]
    }
  ],
  "date": [
    {
      "expression": 0,
      "lines": [
        "ほかの男の人とデートしてたね。",
        "もしかして、ボーイフレンド？"
      ]
    }
  ],
  "intimacy": [
    {
      "expression": 5,
      "lines": [
        "あ、あのー、実は……見てたよ。男の人と",
        "なんか……イチャイチャしてるところ。",
        "{{protagonistAddress}}って……えーっと、",
        "人目を気にしないタイプなのかな？"
      ]
    }
  ],
  "servantIntimacy": [
    {
      "expression": 5,
      "lines": [
        "あ、あのー、実は……見てたよ。",
        "他の男の人を、その、",
        "触ったりしてるところ。"
      ]
    },
    {
      "expression": 5,
      "lines": [
        "い、いや、わかるよ。",
        "例の試験のためだよね。",
        "ただ、人前で、というのは、",
        "どうかなって……。"
      ]
    }
  ]
},
  dateFlow: {
    /** CE9 cmd431 (V60=3); CE146 cmd17 (V59=2), through CE2→CE9. */
    dateTalkOrdinary: [{ expression: 0, lines: ["ここで話す？"] }],
    dateTalkSecluded: [{ expression: 5, lines: ["こ、こんなところで……？"] }],
  "910": [
    {
      "expression": 0,
      "lines": [
        "話ならここですればいいんじゃないか？",
        "場所を変えるひつようなんて……。"
      ]
    }
  ],
  "911": [
    {
      "expression": 0,
      "lines": [
        "いや、ここでいいよ。",
        "わざわざ場所を変えなくても……。"
      ]
    }
  ],
  "912": [
    {
      "expression": 0,
      "lines": [
        "あやしい……。",
        "なんか変なこと企んでるだろう。",
        "やっぱりイヤだ。"
      ]
    }
  ],
  "913": [
    {
      "expression": 0,
      "lines": [
        "へ？　そうなの？",
        "じゃあ……。"
      ]
    }
  ],
  "914": [{ "expression": 0, "lines": ["なんでわざわざこんなところに……。"] }],
  "915": [{ "expression": 5, "lines": ["ふ、ふたりっきり、だね……。"] }],
  "8005": [
    {
      "expression": 0,
      "lines": [
        "ちょっと、どこに行こうとしてんの？",
        "そこ行き止まりじゃん。戻ろうよ。"
      ]
    }
  ],
  "8006": [
    {
      "expression": 2,
      "lines": [
        "ちょっ、ちょっとちょっとちょっと！！",
        "何泊まろうとしてんの？",
        "　……冗談だよね？"
      ]
    }
  ],
  "8007": [
    {
      "expression": 2,
      "lines": [
        "ちょっとちょっと、{{protagonistAddress}}！",
        "{{firstPerson}}の存在、忘れてない？",
        "デート中にナンパしようとするなんて、",
        "さすがの{{firstPerson}}でもオコるよ？"
      ]
    }
  ],
  "80071": [
    {
      "expression": 2,
      "lines": [
        "ねえ、{{protagonistAddress}}……",
        "今日は{{firstPerson}}とデートしてくれる日",
        "じゃなかったの……？",
        "正直やめてほしいんだけど……。"
      ]
    }
  ],
  "80081": [
    {
      "expression": 0,
      "lines": [
        "お、デート中？",
        "あなたモテモテだね～。"
      ]
    }
  ],
  "80082": [
    {
      "expression": 0,
      "lines": [
        "へ、へえー……",
        "その人とデートしてるんだ……",
        "やっぱりモテるんだね……。"
      ]
    }
  ],
  "80083": [
    {
      "expression": 2,
      "lines": [
        "あっ、{{protagonistAddress}}……。",
        "頭では理解してるけど、やっぱり……"
      ]
    },
    {
      "expression": 0,
      "lines": [
        "い、いや、なんでもない。",
        "デート、がんばってね。"
      ]
    }
  ],
  "80084": [
    {
      "expression": 1,
      "lines": [
        "ヒューヒュー、色女！",
        "　今日もモテてるね！"
      ]
    }
  ],
  "80085": [
    {
      "expression": 0,
      "lines": [
        "あっ、{{protagonistAddress}}、お疲れ様。"
      ]
    }
  ]
},
  /** Legacy CE90 cmd3245–3293; CE123 ending variants 8101–8107. */
  dateEnding: {
    homeLowHeat: [{ expression: 0, lines: ["えっ？　もう？", "なんかよくわからないけど、", "じゃ……。"] }],
    timeUp: [{ expression: 0, lines: ["あ、もうこんな時間！"] }],
    homeEscort: [{ expression: 1, lines: ["送ってくれてありがとう！"] }],
    lowHeat: [{ expression: 2, lines: ["正直言って、今日は", "全然楽しくなかった……", "でも一応ありがとう。", "それじゃ。"] }],
    heat5To9: [{ expression: 0, lines: ["それじゃ、{{firstPerson}}はこれで。", "またね。"] }],
    heat10To14: [{ expression: 1, lines: ["今日は楽しかった。", "色々ありがとう！", "じゃあ、{{firstPerson}}はこれで、", "またね！"] }],
    heat15Plus: [{ expression: 1, lines: ["今日は本当に、本当に楽しかった！", "絶対またデートしよう！", "絶対だよ？", "それじゃ、またね！"] }],
  },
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
        "03:66": ["クイング町は雪降らないから、", "雪を見ただけで、なんか", "うれしくなっちゃう。", "雪でできる遊びとか、やってみたいな。"],
        "03:170": ["カッコいい男性騎士が", "主人公のマンガなら、", "ちょっと読んでみたいかも", "しれないけど……。"],
      },
      crowded: ["ここはにぎやかだな。"],
      known: ["この町で生まれ育ったから", "この辺りのことはよく知ってるよ。"],
      unknown: ["遠くまで来たな。あまり知らない場所だ。"],
      repeat: ["またそれ？　さっき聞いたけど。"],
    },
    trend: { variants: [{ lines: ["山で山賊に襲われた人がいるみたい。", "僕は一度も山賊に会ったことないけど……", "いつか立派な剣士になったら、", "町の人のために山賊退治したいな。"] }], response: { repeat: ["またそれ？　さっき聞いたけど。"], failure: ["ごめん。全く興味無いんだけど。"], weak: ["へー、そうか。"], moderate: ["へえー、そんなことがあるんだ。"], good: ["うんうん、それから？"], great: ["あははっ……楽しいな！"] } },
    hobby: { variants: [{ lines: ["僕、剣術がすごくスキなんだ。僕に剣を", "教えてくれたのは近所のお兄さんで、", "その人は今すごく強くてカッコいい", "男性騎士さんになってるんだよ。"] }], response: { repeat: ["またそれ？　さっき聞いたけど。"], failure: ["ごめん。全く興味無いんだけど。"], weak: ["へー、そうか。"], moderate: ["へえー、そんなことがあるんだ。"], good: ["うんうん、それから？"], great: ["あははっ……楽しいな！"] } },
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
      rejected: ["触らないでくれ。"],
      noticed: ["……ん？　なんかした？"],
      repeatedNotice: ["あのさ……さっきからなんかちょっと", "触ってくるけど、やめてくれないかな？"],
      accepted: ["なるほど……。"],
      aware: ["あっ……。"],
    },
    gentle: {
      rejected: ["触らないで。"],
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
      stronglyRejected: ["ちょっ、おい！？　何する気だよ変態！！"],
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
  initiative: {
    prompts: {
      "loveQuestion.type": { lines: ["あのさ、{{protagonist}}の", "スキなタイプってどんな感じ？"], expression: 5 },
      "loveQuestion.age": { lines: ["ちょっと聞いていい？", "あなたは年下男子と年上男子、", "どっちがコノミなのかな？"], expression: 5 },
      "intimateQuestion.0": { lines: ["そういえばさ、", "{{protagonist}}は自分のことを", "サドとマゾのどっちだと思ってるんだ？"], expression: 0 },
      "intimateQuestion.1": { lines: ["女の人はエッチなことばかり", "考えてるって、聞いたことあるけど、", "それ本当か？"], expression: 0 },
      "intimateQuestion.2": { lines: ["ちょ、ちょっと変なこと聞くけとさ……", "エッチな男の子は……きらい？"], expression: 0 },
      action7: { lines: ["{{protagonist}}、やさしいなー。"], expression: 0 },
      action11: { lines: ["あのさ……。"], expression: 0 },
      action12: { lines: ["あのさ、手、つないでいい？"], expression: 0 },
      action13: { lines: ["あのさ、僕から抱きしめても……いい？"], expression: 5 },
      action14: { lines: ["あのさ、キ、キスしていい？"], expression: 5 },
      "affection.servant": { lines: ["{{protagonist}}、", "僕はあなたのものだよ。", "ずっとあなたのもので", "いさせてほしい……。"], expression: 5 },
      "affection.love": { lines: ["{{protagonist}}、スキだよ！", "……改めて言うの、恥ずかしいな……。"], expression: 5 },
      action22: { lines: ["あなたの顔なんか見たくないよ！", "どっか行ってくれ！"], expression: 2 },
      action26: { lines: ["あのさ、今から一緒にどっか行かない？", "……そうだよ。デ、デートしてほしい。"], expression: 0 },
    },
    reactions: {
      1: { lines: ["そっか。"], expression: 0 },
      2: { lines: ["そ、そうなんだ……。"], expression: 0 },
      3: { lines: ["あー、そっか…………。"], expression: 2 },
      4: { lines: ["へへっ！"], expression: 1 },
      5: { lines: ["えへへ……。"], expression: 5 },
      6: { lines: ["へ？？"], expression: 0 },
      7: { lines: ["むっ……なんだよ……。"], expression: 2 },
      8: { lines: ["ああ、わかった。"], expression: 0 },
      10: { lines: ["う～ん、まあね。"], expression: 0 },
      11: { lines: ["ああ、そうだね！"], expression: 0 },
      12: { lines: [], expression: 0 },
      13: { lines: ["そ、そうかもな。"], expression: 5 },
      14: { lines: ["おっ、へへ、気が合うな！"], expression: 0 },
      15: { lines: ["わかるわかる～。"], expression: 0 },
      16: { lines: ["へえー、僕もだ。"], expression: 0 },
      20: { lines: ["うーん、それはちょっと", "違うんじゃないかな。"], expression: 0 },
      21: { lines: ["うーん、違うと思うよ？"], expression: 0 },
      22: { lines: ["いや、絶対違うって！"], expression: 2 },
      23: { lines: ["それ、今言う？"], expression: 2 },
      24: { lines: ["そりゃそうだけど、うーん……。"], expression: 2 },
      25: { lines: ["ふーん、僕と違うな。"], expression: 0 },
      26: { lines: ["ふーん、僕と全然違うな。"], expression: 2 },
      30: { lines: ["ふーん……まあ、いいんじゃないかな。"], expression: 0 },
      31: { lines: ["へえー、そうなんだ！"], expression: 0 },
      32: { lines: ["へえー！　すごいな！"], expression: 0 },
      40: { lines: ["うーん、それはちょっとないかな。"], expression: 0 },
      41: { lines: ["むっ、なんだよその言い方。"], expression: 2 },
      42: { lines: ["ひどい！　なんでそんなこと言うんだ！"], expression: 2 },
      43: { lines: ["ちょっと！　やめてくれ。"], expression: 2 },
      44: { lines: ["なんてことするんだ！　やめてくれ！"], expression: 2 },
      45: { lines: ["……ん？　なんだ？", "なんでいきなり黙ってるんだ？"], expression: 0 },
      50: { lines: ["な、何言ってるんだ……", "正直気持ち悪いぞ？"], expression: 2 },
      51: { lines: ["えっ！　……ち、ち、違うよ？"], expression: 5 },
      52: { lines: ["ちょ、ちょっと、恥ずかしいな……。"], expression: 5 },
      53: { lines: ["も、もう！　意地悪だな。やめてよ～！"], expression: 4 },
      54: { lines: ["あっ……えへへ、うれしい。"], expression: 5 },
      55: { lines: ["……えっ？　……えっと……", "僕の顔に何か……？"], expression: 0 },
      60: { lines: ["……ん？　そうかな……？"], expression: 0 },
      61: { lines: ["うーん、そうか？"], expression: 0 },
      62: { lines: ["えー？　本当に？", "それはないと思うよ。"], expression: 2 },
      63: { lines: ["？　何言ってるんだ？"], expression: 0 },
      64: { lines: ["？　何やってるんだ？"], expression: 0 },
      70: { lines: ["あ、ありがと……。"], expression: 5 },
      71: { lines: ["ありがと！"], expression: 0 },
      72: { lines: ["うれしいなぁ、ありがと！"], expression: 1 },
      73: { lines: ["ごめんなさい……。"], expression: 2 },
      74: { lines: ["あっ、ご、ごめん！"], expression: 0 },
      75: { lines: ["むっ……はいはい、悪かったよ！"], expression: 2 },
      80: { lines: ["うーん、まあ、いいかな。"], expression: 0 },
      81: { lines: ["ああ、いいよ！"], expression: 0 },
      82: { lines: ["いいね！　そうしようそうしよう！"], expression: 1 },
      83: { lines: ["うーん、ちょっと気が進まないかな。"], expression: 0 },
      84: { lines: ["それはやめようよ。"], expression: 0 },
      85: { lines: ["絶対反対！　イヤだよ……。"], expression: 2 },
    },
  },
  portraitExpressions: {
    "touch:hug": { rejected: 3 },
    "tease:hurt": { leaveAngry: 3, obey: 3 },
    "tease:humiliatingCommand": { leaveAngry: 3 },
  },
};

/** CE128 cmd 20–98. Branch conditions are resolved in the shared dialogue module. */
export const GreetingDialogue: CharacterGreetingDialogue = {
  developerTextOwner: { characterId: CharacterId, exportName: "GreetingDialogue" },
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
  createPage: (lines, expression) => characterPage(CharacterProfile, lines, expression),
  farewell: ["じゃ、また。"],
  createFarewellPage: () => characterPage(CharacterProfile, GreetingDialogue.farewell!, 2),
};

/** CE60 cmd42–43／255–256／475–476／674–677／1000–1003, CE61 cmd23–24, CE62 cmd20–22, CE63 cmd27–30. */
export const DepartureDialogue: CharacterDepartureDialogue = {
  developerTextOwner: { characterId: CharacterId, exportName: "DepartureDialogue" },
  leaving: {
    otherDestination: characterPage(CharacterProfile, ["あっ、僕、そろそろ行かないと。"]),
    returnHome: characterPage(CharacterProfile, ["あっ、僕、そろそろ帰らないと。"]),
    goOut: characterPage(CharacterProfile, ["あっ、僕、そろそろ出かけないと。"]),
    sleep: characterPage(CharacterProfile, ["ふわ～ぁ……眠い。", "僕、もう寝たい。"]),
  },
  farewell: characterPage(CharacterProfile, ["じゃ、また。"]),
  retainAccepted: characterPage(CharacterProfile, ["そう？　ま、そこまで言うなら……。"]),
  retainRefused: characterPage(CharacterProfile, ["えー、やだ。また今度にしようよ。"]),
  extensionEnded: characterPage(CharacterProfile, ["あ、もうこんな時間。", "また今度話そう。"]),
};

const busyPage = characterPage(CharacterProfile, ["ごめん。", "今は仕事中で、おしゃべりできないよ。"], 2);

export const ContactDialogue = {
  // Author-approved expression for CE68 cmd338. The original uses 2.
  trainingOpeningExpressions: { "atHome": 5, away: 4 },
  trainingOpening: {
    devoted: ["{{protagonistAddress}}……。"],
    practiced: ["は、恥ずかしい……。"],
    charmed: ["あ……。"],
    away: ["は、恥ずかしいよ……", "こんなところで……。"],
    atHome: ["そ、その……", "や、やさしく……してね。"],
    acceptedServant: ["んん……？　{{protagonistAddress}}？"],
    wake: ["……っ……んん……ふぁ？", "なに…………"],
    acceptedAsleepWoken: ["ああもう、ちょっと待って、", "まっ……！"],
    refusedAsleepWoken: ["あっ、ちょっ、やめっ……やめろ！！"],
    acquainted: ["やめろ！　やめてくれ！！　……くっ、", "なんでこんなひどいことができるんだ……", "おまえ、ホント最低……！"],
    unknown: ["くそっ、なんで誰もいないの！？"],
    roomResistant: ["早くここから出せっ！"],
    roomResigned: ["またオマエか……もういいだろ……。"],
    roomAccepting: ["あ……オマエか……。"],
  },
  eventId: "mait-first-contact",
  busyEventId: "mait-busy",
  avoidingEventId: "mait-avoiding",
  unknown: characterPage(CharacterProfile, ["…………。"], 0, "？？？"),
  reversePickup: (greeting: string) => characterPage(CharacterProfile, 
    [
      `……ん？　あ、${greeting}。`,
      "おねえさんは剣士さん？　旅人さん？",
      "なんか強そうだし、",
      "タダモノじゃないよね？",
    ],
    0,
    "？？？",
  ),
  otherDateCasual: characterPage(CharacterProfile, ["あ…………。"], 5),
  otherDateImpressed: characterPage(CharacterProfile, ["あ…………。"], 5),
  sleep: {
    sleeping: characterPage(CharacterProfile, ["Ｚｚｚ……。"], 0),
    unknown: characterPage(CharacterProfile, ["Ｚｚｚ……。"], 0, "？？？"),
    // CE66 cmd443–447; retain the author's edited final line.
    refused: characterPage(CharacterProfile, ["……ん……は？　あっ……え、ええぇ？！", "なんだなんだ？！　ちょ、ちょっと！", "いくらなんでも、非常識すぎるよ。", "出てってよ！"], 2),
    // CE66 cmd36–39 (S48 ON; expression reset to 0).
    apologized: characterPage(CharacterProfile, ["……わかったならいいけど……。", "こんな時間に男の子の部屋に来るのは", "本当に失礼だよ？　……もう寝る。"], 0),
    // CE66 cmd245/249, shared charm OR servant branch.
    accepted: ["ん……んん……あ、{{protagonist}}……？", "こんな時間なのに会いに来てくれたんだ？"],
  },
  busyPage,
  rejected: characterPage(CharacterProfile, ["うーん、怪しい人だな……。", "ごめん。断るよ。"], 2),
  // CE17 cmd703–705; CE57→CE65 cmd103–105 sets V80=あなた for Actor03 (Class3).
  rejectedHomeOrSleep: characterPage(CharacterProfile, ["だ、誰だよあなた。", "勝手にひとんちに入らないでくれ。", "早く出てって！　兵士さん呼ぶよ？"], 2, "？？？"),
  repeatedRejected: characterPage(CharacterProfile, ["はぁ、また来たよ……", "断るって言ったじゃん。", "なんてしつこいんだ。"], 2),
  repeatedRejectedHomeOrSleep: characterPage(CharacterProfile, ["だ・か・ら！　早く出てって！"], 2, "？？？"),
  secondRejected: characterPage(CharacterProfile, ["だ・か・ら！　断るってば！"], 2),
  acceptedPreferred: characterPage(CharacterProfile, ["あ……ああ、うん。なに？"], 5, "？？？"),
  // CE18（元気中庸）: V8 is the target's first-person pronoun, not the protagonist name.
  acceptedNeutral: characterPage(CharacterProfile, ["えっ、僕？", "ああ、別にいいよ。なに？"], 0, "？？？"),
  acceptedDisliked: characterPage(CharacterProfile, ["えっ、僕？", "ああ、別にいいよ。なに？"], 2, "？？？"),
  acceptedAfterRefusal: characterPage(CharacterProfile, 
    ["…………ふーん……そう……？", "……やっぱりなんか怪しいけど、", "悪い人じゃなさそう……？", "まあ、話くらい聞こうかな。"],
    0,
    "？？？",
  ),
  reverseIgnored: characterPage(CharacterProfile, ["…………。"], 0),
  /** CE116 cmd37–39, 258–262, 533–535, 735–738, 977–981, 1215–1220. */
  avoiding: {
    harassment: {
      awake: ["……僕はまだおこってるんだからな。"],
      sleeping: [
        "……うぅん…………！！",
        "な、なに勝手に",
        "入ってくるんだ！　それに、",
        "僕はまだおこってるんだからなっ……！",
      ],
    },
    awkward: {
      awake: ["え、あ……えっと……なんか用か？"],
      sleeping: ["……うぅん…………！", "……なに勝手に入ってくるんだよ……。"],
    },
    resentment: {
      awake: [
        "ひっ……いやっ……もうやめて……",
        "もう二度と僕の前に現れないでくれ……",
        "こんなの、耐えられない……！",
      ],
      sleeping: [
        "……うぅん…………！！！",
        "ひっ……いやっ……もうやめて……",
        "もう二度と僕の前に現れないでくれ……",
        "こんなの、耐えられない……！",
      ],
    },
  },
  impression: {
    excellent: narrationPage(["超バッチリな印象を与えた！"]),
    good: narrationPage(["バッチリ良い印象を与えた！"]),
    terrible: narrationPage(["最悪な印象を与えた。"]),
    bad: narrationPage(["悪い印象を与えた。"]),
    ordinary: narrationPage(["まあまあの印象を与えた。"]),
  },
  acquainted: narrationPage(["マイトと知り合った！"]),
  profile: [specialNarrationPage(["シモベ候補　\\color[gold]{マイト}", "剣術がスキで、", "騎士団に入るのが目標の純朴な元気少男。", "憧れている男性騎士がいる。"])],
  busy: {
    accepted: busyPage,
    refused: busyPage,
    repeatedRefused: busyPage,
  },
} satisfies CharacterContactDialogueContent & Record<string, unknown>;
