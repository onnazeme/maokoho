export const CommonContactDialogue = {
  developerTextOwner: { exportName: "CommonContactDialogue" },
  /** CE126 cmd9, 23–24, 32–37, 63, 120. */
  dateThirdPerson: {
    unknownSpeaker: ["？？？"], blank: [""], silence: ["…………。"],
    leaving: ["またナンパしようとした", "{{protagonist}}を見て", "{{target}}は立ち去ろうとしている……"],
    pause: ["・", "・", "・", "・"],
    retained: ["なんとか{{target}}の", "キゲンを直した。"],
    charmed: ["あ…………。"],
  },
  magic: {
    charm: ["あっ…………。"],
    barrier: ["……？"],
    angryCharm: ["…………？"],
    charmExpired: ["──{{target}}にかけた", "チャームの効力が消えた──"],
    harassmentMemoryReaction: ["………………？？"],
    resentmentMemoryReaction: ["………………？？？"],
    harassmentMemoryResult: ["{{target}}はこの間のことを", "きれいサッパリ忘れた。"],
    resentmentMemoryResult: ["{{target}}は", "{{protagonist}}への恨みを", "きれいサッパリ忘れた。"],
    barrierKnown: ["ルイヴァに張られたバリアで、", "{{target}}に接触できない。"],
    barrierUnknown: ["ルイヴァに張られたバリアで、", "この人に接触できない。"],
  },
  avoidance: {
    harassmentPrompt: [
      "{{target}}はこの間のことでおこっていて、",
      "話に応じる気がまったく無いようだ。",
    ],
    awkwardPrompt: ["{{target}}は{{protagonist}}に会うのが", "気まずいようだ。"],
    resentmentPrompt: ["{{target}}は目におこりと", "恐怖を浮かべている。"],
    wait: ["・", "・", "・", "・"],
    harassmentSuccess: ["なんとか許してもらえたようだ。"],
    harassmentFailure: ["まだおこっているようだ。"],
    awkwardSuccess: ["しばらく話したら", "気まずい雰囲気が薄らいでいった。"],
    awkwardFailure: ["しばらく話したが、", "まだ気まずい雰囲気が漂っている。"],
  },
} as const;

/** CE46 cmd348／352／355／366: shared result text for subtle touch during conversation. */
export const CommonConversationDialogue = {
  developerTextOwner: { exportName: "CommonConversationDialogue" },
  /** Shared residential interaction banner, author-approved automatic position. */
  interactionLocation: { roomName: ["{{target}}の部屋"], secludedName: ["{{location}} 物陰"] },
  /** CE9 initializes empty lines; CE146 has no energetic/strict branch. */
  /** Map004 E13/E30 P1: original common result narration, indexed by choice and score tier. */
  dateSpots: {
    /** Map005 E25 = Map021 E21 P1; cmd99–383, explicit 19-character lines. */
    demonStatue: {
      compare: {
        great: ["{{target}}は少し", "恥ずかしそうに同意した。"],
        moderate: ["{{target}}はその喩えが", "よくわからないようだ。"],
        poor: ["{{target}}はその喩えに", "全く同意できないようだ。"],
      },
      lore: {
        great: ["{{target}}は興味津々な感じで", "楽しそうに聞いていた。"],
        moderate: ["{{target}}は少し感心したようだ。"],
        poor: ["{{target}}はつまらなさそうだった。"],
      },
      question: {
        great: ["{{target}}はその疑問に共感し、", "会話は盛り上がった。"],
        moderate: ["{{target}}はその疑問に共感し、", "会話は少し盛り上がった。"],
        neutral: ["{{target}}はそんな疑問に", "全く興味が無いようだ。"],
      },
      neutral: {
        agrees: ["当たり障りのない感想だが、", "会話は少しだけ盛り上がった。"],
        other: ["会話は特に盛り上がらなかった。"],
      },
      complaint: {
        demonfolk: ["魔族の{{target}}はその言い方に", "傷ついたようだ。"],
        great: ["{{target}}はその文句に全く共感できず、", "会話が盛り下がった。"],
        moderate: ["{{target}}はその文句に共感できず、", "会話は盛り上がらなかった。"],
        poor: ["{{target}}は共感し、", "会話がすごく盛り上がった。"],
      },
      silence: {
        reply: ["……………。"],
        great: ["{{target}}はこの沈黙が", "きらいではないようだ。"],
        moderate: ["{{target}}はちょっと", "間がもたないと感じているようだ。"],
        poor: ["ちょっと気まずい空気が流れた。"],
      },
    },
    hero: {
      compliment: {
        great: ["{{target}}はちょっとうれしそうだ。"],
        moderateBoy: ["勇者に喩えられても、", "それが男の子にとって褒め言葉かどうか", "{{target}}は疑問に思っているようだ。"],
        moderateMan: ["勇者に喩えられても、", "それが男性にとって褒め言葉かどうか", "{{target}}は疑問に思っているようだ。"],
        poor: ["{{target}}は褒められたとは", "全く思えなかったようだ。"],
      },
      lore: {
        great: ["{{target}}は興味津々な感じで", "楽しそうに聞いていた。"],
        moderate: ["{{target}}は少し感心したようだ。"],
        poor: ["{{target}}は興味無さそうだった。"],
      },
      positive: {
        great: ["{{target}}の共感を得て、", "会話が盛り上がった。"],
        moderate: ["会話はちょっとだけ盛り上がった。"],
        poor: ["{{target}}はこれぼっちも", "興味が無さそうだった。"],
      },
      neutral: {
        great: ["当たり障りのない感想だが、", "会話は少しだけ盛り上がった。"],
        moderate: ["会話は特に盛り上がらなかった。"],
        poor: ["当たり障りのない感想だが、", "会話は少しだけ盛り上がった。"],
      },
      negative: {
        great: ["{{target}}はこの感想に", "全く共感できないようだ。"],
        moderate: ["会話はちょっとだけ盛り上がった。"],
        poor: ["{{target}}の共感を得て、", "会話がすごく盛り上がった。"],
      },
      silence: {
        reply: ["……………。"],
        great: ["{{target}}はこの沈黙が", "きらいではないようだ。"],
        moderate: ["{{target}}はちょっと", "間がもたないと感じているようだ。"],
        poor: ["ちょっと気まずい空気が流れた。"],
      },
    },
    pond: {
      court: {
        great: ["{{target}}はまんざらではないようだ。"],
        poor: ["こんな池に例えられても", "{{target}}はまったくうれしくないようだ。"],
        moderate: ["こんな池に例えられても", "意味不明なだけのようだ。"],
      },
      feed: {
        pause: ["・", "・", "・", "・"],
        great: ["{{target}}と一緒に", "しばらく餌やりをした。", "{{target}}はなかなか楽しんだようだ。"],
        moderate: ["{{target}}と一緒に", "しばらく餌やりをした。", "{{target}}は少し楽しんだようだ。"],
        poorLocal: ["{{target}}はクイング町出身なので", "この池の鯉はもう", "見飽きたかもしれない。"],
        poorOther: ["{{target}}は餌やりに", "あまり興味が無いようだ。"],
      },
      push: {
        great: ["{{target}}と少しイチャイチャした。"],
        moderate: ["{{target}}はちょっとムッとしたようだ。"],
        poor: ["{{target}}はすごくイヤがった。"],
      },
      cool: {
        moderate: ["会話は少し盛り上がった。"],
        poor: ["会話はあまり盛り上がらなかった。"],
      },
      danger: {
        great: ["会話は盛り上がった。"],
        moderate: ["淡々とした会話になった。"],
        poor: ["会話は少し盛り下がった。"],
      },
      silence: {
        reply: ["……………。"],
        great: ["{{target}}はこの沈黙が", "きらいではないようだ。"],
        moderate: ["{{target}}はちょっと", "間がもたないと感じているようだ。"],
        poor: ["ちょっと気まずい空気が流れた。"],
      },
    },
  },
  subtleTouchNarration: ["──会話中にさりげなく触れた。"],
  initiative: {
    choices: {
      // CE20 cmd287 / 392: witness replies share the global choice skeleton.
      witnessChat: ["あの人は友達だと言う", "甘い言葉で誤魔化す", "ヤキモチか？とからかって誤魔化す", "冷たくつっぱねる", "聞き流して話題を変える"],
      witnessIntimacy: ["軽いスキンシップだと言う", "甘い言葉で誤魔化す", "からかって誤魔化す", "冷たくつっぱねる", "聞き流して話題を変える"],
      topicReply: ["軽く相槌を打つ", "楽しそうに相槌を打つ", "共感を表す", "話を茶化す", "上の空で聞き流す"],
      loveType: ["{{target}}と\n似たタイプを答える", "{{target}}と\n真逆なタイプを答える", "抽象的で\n無難なことを答える", "スキになった人がタイプ", "{{target}}がタイプ", "質問自体を\n否定する"],
      age: ["年下派", "年上派", "タメ派", "年は気にしない派"],
      intimate0: ["サド", "マゾ", "どっちも行ける", "ノーマル"],
      intimate1: ["肯定する", "否定する", "曖昧に答える"],
      intimate2: ["大スキ", "スキ", "スキでもキライでもない", "スキじゃない"],
      kindPraise: ["謙遜する", "今更気づいた？などと言う", "それはどうかな？などと意地悪に言う", "{{target}}だから…などと言う", "特に反応しない"],
      subtleTouch: ["気にしないで\n話し続ける", "このことをネタに\nからかう", "うれしそうに\n話し続ける"],
      contact: ["了承", "拒否", "自分からする"],
      affection: ["同じようにラブを伝える", "ありがとう…などと言う", "知ってる…などと言う", "意地悪にからかう", "特に答えない"],
      inviteDate: ["ＯＫする", "婉曲に断る", "冷たく断る"],
      action151: ["その体を触る", "意地悪にからかう", "鬱陶しそうに振り払う", "スキにさせる"],
      action153: ["まさぐり返す", "意地悪にからかう", "鬱陶しそうに振り払う", "スキにさせる"],
    },
    topicResult: {
      great: ["──会話はバッチリ盛り上がった。"],
      moderate: ["──会話はそれなりに盛り上がった。"],
      weak: ["──会話はあまり盛り上がらなかった。"],
    },
    shortKiss: ["……チュッ。"],
    kissSoft: [
      ["んっ……ちゅ……んんっ……。"],
      ["んふっ……んんっ、ちゅっ……。"],
      ["ちゅっ……っ、ちゅっ……んっ……。"],
      ["んっ……んぅっ……ちゅっ……ふっ……。"],
      ["っ……ちゅっ……んぅっ……んんっ……。"],
      ["んっ……んんぅっ……。"],
      ["んふっ……んっ……。"],
      ["んっ……ちゅっ……ちゅぅっ……。"],
      ["ふぅっ……んっ……んんっ……。"],
      ["んんっ……ちゅっ……っ……。"],
      ["ちゅっ……ちゅっ……。"],
      ["んっ……んんっ……。"],
      ["んちゅっ……んんっ……。"],
      ["っ……んんっ……。"],
      ["んんっ……ふぅっ……。"],
      ["ん……ふぅ……んっ……。"],
      ["っ……んふっ……。"],
      ["んっ……ふっ……ん……。"],
      ["んん……んっ、ちゅ……。"],
      ["んっ……んぅっ……。"],
    ],
    kissDeep: [
      ["っ、んっ！　んんぅっ……！", "　れろっ……！"],
      ["んふぅっ！　んっ、んくっ、", "んんっ……！"],
      ["はぁっ……あっ、ちゅっ……", "ちゅぱっ……！"],
      ["んっ！　んんぅっ……ふぅっ、", "ちゅっ……！"],
      ["んあっ、じゅっ！　ちゅぱっ、", "んちゅっ！"],
      ["ちゅっ、ちゅぅっ！　じゅる……", "んっ！"],
      ["んふっ！　んっ、ちゅっ、", "んんぅっ！"],
      ["んっ、ふぅっ！　んんっ……んっ！"],
      ["ちゅっ、じゅる……れるっ……！"],
      ["んんんっ！　んふっ、んんっ、", "ちゅぅっ！"],
      ["ふぅっ！　んっ、んんっ……！", "　んふっ！"],
      ["んっ、んふっ！　ふぅっ、んっ、", "んふっ！"],
      ["っ、んんっ！　ちゅるっ、", "じゅるっ……！"],
      ["んぅっ！　ふっ、あぅっ、", "んんんっ……！"],
      ["ちゅぶっ、っ！　んんっ！　ぅっ、", "んふっ！"],
      ["ちゅるっ！　んふっ、んんっ、", "んっ！"],
      ["んっ、ちゅぷっ！　んっ、んっ！"],
      ["んんっ、んふっ、ちゅっ！", "　ちゅぷっ……！"],
      ["ふぅっ、んんっ！　んふっ、", "んちゅっ！"],
      ["ちゅっ、れるっ、んふぅっ、", "じゅるっ……！"],
    ],
    prompts: {
      subtleTouch: ["──意識的か無意識か、", "　　{{target}}が話しながら", "　　軽くボディタッチしてくる。"],
      hug: ["──{{target}}は自分から", "　　抱きしめようとしている。"],
      kiss: ["──{{target}}は自分から", "　　キスしようとしている。"],
      "action151.reserved": ["{{protagonist}}……。", "──{{target}}は遠慮がちに", "　　体をくっつけてきた。"],
      "action151.subtle": ["{{protagonist}}……。", "──{{target}}はさりげなく", "　　体をくっつけてきた。"],
      "action151.hesitant": ["{{protagonist}}……。", "──{{target}}はためらいながらも", "　　体をくっつけてきた。"],
      "action151.suggestive": ["{{protagonist}}……。", "──{{target}}は意味ありげに", "　　体をくっつけてきた。"],
      "action153.reserved": ["{{protagonist}}、{{firstPerson}}……。", "──{{target}}は遠慮がちに", "　　股間をまさぐってきた。"],
      "action153.subtle": ["{{protagonist}}、{{firstPerson}}……。", "──{{target}}はさりげなく", "　　股間をまさぐってきた。"],
      "action153.hesitant": ["{{protagonist}}、{{firstPerson}}……。", "──{{target}}はためらいながらも", "　　股間をまさぐってきた。"],
      "action153.suggestive": ["{{protagonist}}、{{firstPerson}}……。", "──{{target}}は意味ありげに", "　　股間をまさぐってきた。"],
      action151Touch: ["っ……。"],
      action153Touch: ["あっ……！"],
    },
  },
  /** CE45 cmd6, explicitly wrapped for the shared 19-character layout. */
  angryDeparture: ["{{target}}は", "立ち去ろうとしている。"],
} as const;

/** Shared ChoiceDefinition data; stable point IDs, independently writable labels. */
/** CE165–169 and Map035. Neutral transition pages stand in for the original scenes. */
export const QuickTrainingDialogue = {
  pages: {
    bed: ["ここで調教を始める？"],
    standard: ["これから調教を行う。"],
    standardRefused: ["相手は申し出を断った。"],
    acceptedServant: ["相手は申し出を受け入れた。"],
    acceptedAsleep: ["目を覚ました相手は", "申し出を受け入れた。"],
    refusedAsleep: ["目を覚ました相手は", "戸惑っている。"],
    unknownAsleep: ["見知らぬ相手が目を覚ました。"],
    acquainted: ["相手は警戒している。"],
    unknown: ["見知らぬ相手は警戒している。"],
    roomResistant: ["相手はまだ抵抗している。"],
    roomResigned: ["相手はあきらめた様子だ。"],
    roomAccepting: ["相手は落ち着いている。"],
    policy: ["調教の方針"],
    intensity: ["調教の強度"],
    length: ["調教の時間"],
    result: ["上手に攻めた回数：\\var[trainingSuccesses] 回", "下手に攻めた回数：\\var[trainingFailures] 回", "ピーク回数：\\var[trainingPeaks] 回"],
    resultRefusals: ["拒否された回数：\\var[trainingRefusals] 回"],
    ending: ["― 終了 ―"],
    confinement: ["この後、どうする？"],
    roomOccupied: ["\\var[targetName]は拘束されている。"],
    roomEmpty: ["地下調教室には誰もいない。"],
    roomReleased: ["\\var[targetName]をここから解放した。"],
  },
  summary: {
    affection: {
      up: ["恋心がほんの少し育ったようだ。", "恋心が少し育ったようだ。", "恋心が育ったようだ。", "恋心がかなり育ったようだ。"],
      down: ["恋心がほんの少し冷めたようだ。", "恋心が少し冷めたようだ。", "恋心が冷めたようだ。", "恋心がかなり冷めたようだ。"],
    },
    desire: {
      up: ["欲深さがほんの少し増したようだ。", "欲深さが少し増したようだ。", "欲深さが増したようだ。", "欲深さがかなり増したようだ。"],
      down: ["欲深さがほんの少し減ったようだ。", "欲深さが少し減ったようだ。", "欲深さが減ったようだ。", "欲深さがかなり減ったようだ。"],
    },
    submission: {
      up: ["従順さがほんの少し増したようだ。", "従順さが少し増したようだ。", "従順さが増したようだ。", "従順さがかなり増したようだ。"],
      down: ["反抗心がほんの少し育ったようだ。", "反抗心が少し育ったようだ。", "反抗心が育ったようだ。", "反抗心がかなり育ったようだ。"],
    },
    initiative: {
      up: ["積極性がほんの少し増したようだ。", "積極性が少し増したようだ。", "積極性が増したようだ。", "積極性がかなり増したようだ。"],
      down: ["積極性がほんの少し減ったようだ。", "積極性が少し減ったようだ。", "積極性が減ったようだ。", "積極性がかなり減ったようだ。"],
    },
    development: {
      up: ["身体の開発がほんの少し進んだようだ。", "身体の開発が少し進んだようだ。", "身体の開発が進んだようだ。", "身体の開発がかなり進んだようだ。"],
    },
  },
  choices: {
    standardIntro: { id: "standardIntro", label: "王道イントロ" },
    strictIntro: { id: "strictIntro", label: "覇道イントロ" },
    standardFull: { id: "standardFull", label: "王道フルコース" },
    strictFull: { id: "strictFull", label: "覇道フルコース" },
    mild: { id: "mild", label: "甘口" },
    strong: { id: "strong", label: "辛口" },
    intense: { id: "intense", label: "激辛" },
    short: { id: "short", label: "さっくり" },
    long: { id: "long", label: "じっくり" },
    insist: { id: "insist", label: "もう一度頼む" },
    charm: { id: "charm", label: "チャームを掛ける\nMP:50" },
    back: { id: "back", label: "やめる" },
    confine: { id: "confine", label: "地下調教室に転送する\nMP:2" },
    decline: { id: "decline", label: "やめとく" },
    train: { id: "train", label: "調教する" },
    bedForce: { id: "bedForce", label: "強制調教に切り替える" },
    release: { id: "release", label: "解放する" },
    leave: { id: "leave", label: "地下調教室を出る" },
  },
} as const;

export const CommonLocationInteractionChoices = {
  "dateTalk": {
    "date-talk-9444cbb70e1d": {
      "id": "date-talk-9444cbb70e1d",
      "label": "人目を避けて話す"
    },
    "date-talk-f5bd4d806db1": {
      "id": "date-talk-f5bd4d806db1",
      "label": "人目を避けて話す"
    },
    "date-talk-05b0f17c5de9": {
      "id": "date-talk-05b0f17c5de9",
      "label": "人目を避けて話す"
    },
    "date-talk-e49fa22ae557": {
      "id": "date-talk-e49fa22ae557",
      "label": "人目を避けて話す"
    },
    "date-talk-e60a13de7c48": {
      "id": "date-talk-e60a13de7c48",
      "label": "人目を避けて話す"
    },
    "date-talk-d39cbd2fe3e6": {
      "id": "date-talk-d39cbd2fe3e6",
      "label": "人目を避けて話す"
    },
    "date-talk-0c79273746da": {
      "id": "date-talk-0c79273746da",
      "label": "人目を避けて話す"
    },
    "date-talk-244a18d13cc6": {
      "id": "date-talk-244a18d13cc6",
      "label": "人目を避けて話す"
    },
    "date-talk-773624235b78": {
      "id": "date-talk-773624235b78",
      "label": "人目を避けて話す"
    },
    "date-talk-3483c04b68a3": {
      "id": "date-talk-3483c04b68a3",
      "label": "人目を避けて話す"
    },
    "date-talk-337ba0101cfa": {
      "id": "date-talk-337ba0101cfa",
      "label": "人目を避けて話す"
    },
    "date-talk-ff34fac5a1cf": {
      "id": "date-talk-ff34fac5a1cf",
      "label": "人目を避けて話す"
    },
    "date-talk-a7d9bb8d5786": {
      "id": "date-talk-a7d9bb8d5786",
      "label": "人目を避けて話す"
    },
    "date-talk-11c95a0925df": {
      "id": "date-talk-11c95a0925df",
      "label": "人目を避けて話す"
    },
    "date-talk-e7e8f56dbe29": {
      "id": "date-talk-e7e8f56dbe29",
      "label": "人目を避けて話す"
    },
    "date-talk-1adce5824d76": {
      "id": "date-talk-1adce5824d76",
      "label": "人目を避けて話す"
    },
    "date-talk-325cfc1a3f4f": {
      "id": "date-talk-325cfc1a3f4f",
      "label": "人目を避けて話す"
    },
    "date-talk-5fde073b2d1a": {
      "id": "date-talk-5fde073b2d1a",
      "label": "人目を避けて話す"
    },
    "date-talk-54eced075479": {
      "id": "date-talk-54eced075479",
      "label": "ここで話す"
    },
    "date-talk-d4c7a98da554": {
      "id": "date-talk-d4c7a98da554",
      "label": "ここで話す"
    },
    "date-talk-e126641b9290": {
      "id": "date-talk-e126641b9290",
      "label": "ここで話す"
    },
    "date-talk-4674a6bd8af3": {
      "id": "date-talk-4674a6bd8af3",
      "label": "ここで話す"
    },
    "date-talk-2180ca09273f": {
      "id": "date-talk-2180ca09273f",
      "label": "ここで話す"
    },
    "date-talk-fa84953cad26": {
      "id": "date-talk-fa84953cad26",
      "label": "ここで話す"
    },
    "date-talk-bbd317ad2984": {
      "id": "date-talk-bbd317ad2984",
      "label": "ここで話す"
    },
    "date-talk-51592187216c": {
      "id": "date-talk-51592187216c",
      "label": "ここで話す"
    },
    "date-talk-23f09d967d8c": {
      "id": "date-talk-23f09d967d8c",
      "label": "ここで話す"
    },
    "date-talk-967e79bb8a6a": {
      "id": "date-talk-967e79bb8a6a",
      "label": "ここで話す"
    },
    "date-talk-664650a512e2": {
      "id": "date-talk-664650a512e2",
      "label": "ここで話す"
    },
    "date-talk-45fe8ac0596d": {
      "id": "date-talk-45fe8ac0596d",
      "label": "ここで話す"
    },
    "date-talk-c9e106d8ff31": {
      "id": "date-talk-c9e106d8ff31",
      "label": "ここで話す"
    },
    "date-talk-52a574c03ad2": {
      "id": "date-talk-52a574c03ad2",
      "label": "ここで話す"
    },
    "date-talk-507cea0cbea8": {
      "id": "date-talk-507cea0cbea8",
      "label": "ここで話す"
    },
    "date-talk-699fb43cb4ad": {
      "id": "date-talk-699fb43cb4ad",
      "label": "ここで話す"
    },
    "date-talk-1597b52590f1": {
      "id": "date-talk-1597b52590f1",
      "label": "ここで話す"
    },
    "date-talk-beee221128b0": {
      "id": "date-talk-beee221128b0",
      "label": "ここで話す"
    },
    "date-talk-529fcb6cef3b": {
      "id": "date-talk-529fcb6cef3b",
      "label": "ここで話す"
    },
    "date-talk-f865f76bf032": {
      "id": "date-talk-f865f76bf032",
      "label": "ここで話す"
    },
    "date-talk-8c67a6d110fe": {
      "id": "date-talk-8c67a6d110fe",
      "label": "下側で話す"
    },
    "date-talk-016e4829db0c": {
      "id": "date-talk-016e4829db0c",
      "label": "上側で話す"
    },
    "date-talk-e1071fb58882": {
      "id": "date-talk-e1071fb58882",
      "label": "ここで話す"
    },
    "date-talk-d3b8d2e702ef": {
      "id": "date-talk-d3b8d2e702ef",
      "label": "ここで話す"
    },
    "date-talk-3a38d2f3d7f2": {
      "id": "date-talk-3a38d2f3d7f2",
      "label": "ここで話す"
    },
    "date-talk-08f7a5544100": {
      "id": "date-talk-08f7a5544100",
      "label": "ここで話す"
    },
    "date-talk-84f64de59fa5": {
      "id": "date-talk-84f64de59fa5",
      "label": "ここで話す"
    },
    "date-talk-29d19cb0dfdb": {
      "id": "date-talk-29d19cb0dfdb",
      "label": "ここで話す"
    },
    "date-talk-cbce3235892a": {
      "id": "date-talk-cbce3235892a",
      "label": "ここで話す"
    },
    "date-talk-6ab695a1127b": {
      "id": "date-talk-6ab695a1127b",
      "label": "ここで話す"
    },
    "date-talk-c9f73254782d": {
      "id": "date-talk-c9f73254782d",
      "label": "ここで話す"
    },
    "date-talk-4caedc96973b": {
      "id": "date-talk-4caedc96973b",
      "label": "ここで話す"
    },
    "date-talk-11e8bea8109d": {
      "id": "date-talk-11e8bea8109d",
      "label": "ここで話す"
    },
    "date-talk-6fccce823129": {
      "id": "date-talk-6fccce823129",
      "label": "ここで話す"
    },
    "date-talk-28936841d32b": {
      "id": "date-talk-28936841d32b",
      "label": "ここで話す"
    },
    "date-talk-609fe58cbd48": {
      "id": "date-talk-609fe58cbd48",
      "label": "ここで話す"
    },
    "date-talk-70bf416f151a": {
      "id": "date-talk-70bf416f151a",
      "label": "ここで話す"
    },
    "date-talk-8d7ec1dba3e9": {
      "id": "date-talk-8d7ec1dba3e9",
      "label": "ここで話す"
    },
    "date-talk-f1f359ac9b5d": {
      "id": "date-talk-f1f359ac9b5d",
      "label": "ここで話す"
    },
    "date-talk-952c0ef1d803": {
      "id": "date-talk-952c0ef1d803",
      "label": "ここで話す"
    },
    "date-talk-836dca340996": {
      "id": "date-talk-836dca340996",
      "label": "ここで話す"
    },
    "date-talk-95f4937d569c": {
      "id": "date-talk-95f4937d569c",
      "label": "ここで話す"
    },
    "date-talk-61e868c7d8e7": {
      "id": "date-talk-61e868c7d8e7",
      "label": "ここで話す"
    },
    "date-talk-852dd7fcd2fa": {
      "id": "date-talk-852dd7fcd2fa",
      "label": "ここで話す"
    },
    "date-talk-ac22f0a06be2": {
      "id": "date-talk-ac22f0a06be2",
      "label": "ここで話す"
    },
    "date-talk-20d8214bc813": {
      "id": "date-talk-20d8214bc813",
      "label": "ここで話す"
    },
    "date-talk-955a42b11b30": {
      "id": "date-talk-955a42b11b30",
      "label": "ここで話す"
    },
    "date-talk-39d3665b4010": {
      "id": "date-talk-39d3665b4010",
      "label": "ここで話す"
    },
    "date-talk-8034609aae4d": {
      "id": "date-talk-8034609aae4d",
      "label": "ここで話す"
    },
    "date-talk-68107c76ec9a": {
      "id": "date-talk-68107c76ec9a",
      "label": "ここで話す"
    },
    "date-talk-963fac84d89e": {
      "id": "date-talk-963fac84d89e",
      "label": "ここで話す"
    },
    "date-talk-31df6a644115": {
      "id": "date-talk-31df6a644115",
      "label": "右側で話す"
    },
    "date-talk-219e4148e34e": {
      "id": "date-talk-219e4148e34e",
      "label": "左側で話す"
    },
    "date-talk-0bb9a05ce5fc": {
      "id": "date-talk-0bb9a05ce5fc",
      "label": "ここで話す"
    },
    "date-talk-1dabc0b85d8c": {
      "id": "date-talk-1dabc0b85d8c",
      "label": "ここで話す"
    },
    "date-talk-5094da6ca56e": {
      "id": "date-talk-5094da6ca56e",
      "label": "ここで話す"
    },
    "date-talk-be022a0db740": {
      "id": "date-talk-be022a0db740",
      "label": "ここで話す"
    },
    "date-talk-1d4b1c571091": {
      "id": "date-talk-1d4b1c571091",
      "label": "ここで話す"
    },
    "date-talk-2d5ed95fd96a": {
      "id": "date-talk-2d5ed95fd96a",
      "label": "ここで話す"
    },
    "date-talk-23aabaafa455": {
      "id": "date-talk-23aabaafa455",
      "label": "ここで話す"
    },
    "date-talk-9a835b340c9b": {
      "id": "date-talk-9a835b340c9b",
      "label": "ここで話す"
    },
    "date-talk-8bceb4d105ac": {
      "id": "date-talk-8bceb4d105ac",
      "label": "ここで話す"
    },
    "date-talk-5bd3027bf276": {
      "id": "date-talk-5bd3027bf276",
      "label": "ここで話す"
    },
    "date-talk-e4314073653b": {
      "id": "date-talk-e4314073653b",
      "label": "右側で話す"
    },
    "date-talk-9327e3b4e941": {
      "id": "date-talk-9327e3b4e941",
      "label": "左側で話す"
    },
    "date-talk-8f2d5d439631": {
      "id": "date-talk-8f2d5d439631",
      "label": "上側で話す"
    },
    "date-talk-84f9b0208e05": {
      "id": "date-talk-84f9b0208e05",
      "label": "下側で話す"
    },
    "date-talk-69ac3b394236": {
      "id": "date-talk-69ac3b394236",
      "label": "下側で話す"
    },
    "date-talk-46b15ff08b01": {
      "id": "date-talk-46b15ff08b01",
      "label": "上側で話す"
    },
    "date-talk-f8e902eef055": {
      "id": "date-talk-f8e902eef055",
      "label": "ここで話す"
    },
    "date-talk-91c0ed6415c4": {
      "id": "date-talk-91c0ed6415c4",
      "label": "ここで話す"
    },
    "date-talk-39af012dd2d3": {
      "id": "date-talk-39af012dd2d3",
      "label": "ここで話す"
    },
    "date-talk-9db35c29cba5": {
      "id": "date-talk-9db35c29cba5",
      "label": "ここで話す"
    },
    "date-talk-1a63f1c43b9a": {
      "id": "date-talk-1a63f1c43b9a",
      "label": "ここで話す"
    },
    "date-talk-5fd6d318e977": {
      "id": "date-talk-5fd6d318e977",
      "label": "ここで話す"
    },
    "date-talk-ed2147cd8c4c": {
      "id": "date-talk-ed2147cd8c4c",
      "label": "ここで話す"
    },
    "date-talk-751226b10852": {
      "id": "date-talk-751226b10852",
      "label": "ここで話す"
    },
    "date-talk-18a357b78845": {
      "id": "date-talk-18a357b78845",
      "label": "ここで話す"
    },
    "date-talk-37eed4b2c3fc": {
      "id": "date-talk-37eed4b2c3fc",
      "label": "ここで話す"
    },
    "date-talk-f87c69496445": {
      "id": "date-talk-f87c69496445",
      "label": "右側で話す"
    },
    "date-talk-c88479f50d29": {
      "id": "date-talk-c88479f50d29",
      "label": "左側で話す"
    },
    "date-talk-2f81cb501d31": {
      "id": "date-talk-2f81cb501d31",
      "label": "ここで話す"
    },
    "date-talk-8b26c55a871e": {
      "id": "date-talk-8b26c55a871e",
      "label": "ここで話す"
    },
    "date-talk-ffd7c8b46971": {
      "id": "date-talk-ffd7c8b46971",
      "label": "下側で話す"
    },
    "date-talk-b4f1ae8adec7": {
      "id": "date-talk-b4f1ae8adec7",
      "label": "上側で話す"
    },
    "date-talk-d84f457171f6": {
      "id": "date-talk-d84f457171f6",
      "label": "ここで話す"
    },
    "date-talk-844089b029d3": {
      "id": "date-talk-844089b029d3",
      "label": "ここで話す"
    },
    "date-talk-c8ce65c1702b": {
      "id": "date-talk-c8ce65c1702b",
      "label": "ここで話す"
    },
    "date-talk-deb9cb21da47": {
      "id": "date-talk-deb9cb21da47",
      "label": "ここで話す"
    },
    "date-talk-7be6ce385109": {
      "id": "date-talk-7be6ce385109",
      "label": "ここで話す"
    },
    "date-talk-fc330d260450": {
      "id": "date-talk-fc330d260450",
      "label": "ここで話す"
    },
    "date-talk-6bbbf5744da0": {
      "id": "date-talk-6bbbf5744da0",
      "label": "ここで話す"
    },
    "date-talk-4f06e618eb23": {
      "id": "date-talk-4f06e618eb23",
      "label": "ここで話す"
    },
    "date-talk-41b0fc888c14": {
      "id": "date-talk-41b0fc888c14",
      "label": "ここで話す"
    },
    "date-talk-36088d379aa8": {
      "id": "date-talk-36088d379aa8",
      "label": "ここで話す"
    },
    "date-talk-6bfea6113244": {
      "id": "date-talk-6bfea6113244",
      "label": "ここで話す"
    },
    "date-talk-5d2c9edbe08d": {
      "id": "date-talk-5d2c9edbe08d",
      "label": "左側で話す"
    },
    "date-talk-57ca55476337": {
      "id": "date-talk-57ca55476337",
      "label": "右側で話す"
    },
    "date-talk-0028897df303": {
      "id": "date-talk-0028897df303",
      "label": "中央で話す"
    },
    "date-talk-58a0131d8615": {
      "id": "date-talk-58a0131d8615",
      "label": "ここで話す"
    },
    "date-talk-cd4ce1c18675": {
      "id": "date-talk-cd4ce1c18675",
      "label": "ここで話す"
    },
    "date-talk-f8e9bae877ca": {
      "id": "date-talk-f8e9bae877ca",
      "label": "ここで話す"
    },
    "date-talk-e192e7325163": {
      "id": "date-talk-e192e7325163",
      "label": "ここで話す"
    },
    "date-talk-e7ae425ce733": {
      "id": "date-talk-e7ae425ce733",
      "label": "ここで話す"
    },
    "date-talk-299908e5d9d7": {
      "id": "date-talk-299908e5d9d7",
      "label": "ここで話す"
    },
    "date-talk-10f26a70033a": {
      "id": "date-talk-10f26a70033a",
      "label": "人目を避けて話す"
    },
    "date-talk-067971b88679": {
      "id": "date-talk-067971b88679",
      "label": "人目を避けて話す"
    },
    "date-talk-864e68d50eb7": {
      "id": "date-talk-864e68d50eb7",
      "label": "人目を避けて話す"
    },
    "date-talk-70fef41421b0": {
      "id": "date-talk-70fef41421b0",
      "label": "人目を避けて話す"
    },
    "date-talk-a38fad9fc146": {
      "id": "date-talk-a38fad9fc146",
      "label": "人目を避けて話す"
    },
    "date-talk-5d46543a3f9e": {
      "id": "date-talk-5d46543a3f9e",
      "label": "人目を避けて話す"
    },
    "date-talk-87d426cfb7e1": {
      "id": "date-talk-87d426cfb7e1",
      "label": "人目を避けて話す"
    },
    "date-talk-74fd81d3985d": {
      "id": "date-talk-74fd81d3985d",
      "label": "ここで話す"
    }
  }
} as const;

/** Original admission choices, using the common skeleton. */
export const CommonLocationInteractionCommands = {
  admission: {
    acknowledge: {id:"date-admission-acknowledge",label:"了承する"},
    charm: {id:"date-admission-charm",label:"チャーム　MP:50"},
    force: {id:"date-admission-force",label:"強制調教に切り替える"},
  },
} as const;
