import type {
  EventDefinition,
  EventEffect,
  EventLine,
} from "../../game/eventEngine";
import type { DialogueTextRun } from "../../game/dialogue";

export const WORLD_INTRODUCTION_EVENT_ID = "opening-world-introduction";
export const TOURNAMENT_INTRODUCTION_EVENT_ID = "opening-tournament-introduction";
export const PROLOGUE_EVENT_ID = "opening-prologue";

const rivalPortrait = (faceIndex: number) => ({
  imageUrl: assetUrl("assets/opening/rival.png"),
  faceIndex,
  alt: "ルイヴァ",
});

const demonKingPortrait = (faceIndex: number) => ({
  imageUrl: assetUrl("assets/opening/demon-king.png"),
  faceIndex,
  alt: "魔王",
});

function line(
  speaker: string,
  text: string,
  portrait?: EventLine["portrait"],
): EventLine {
  return { speaker, text, portrait };
}

const plain = (text: string): DialogueTextRun => ({ text });
const redBold = (text: string): DialogueTextRun => ({ text, emphasis: "redBold" });

function emphasizedLine(
  speaker: string,
  runs: DialogueTextRun[][],
  portrait?: EventLine["portrait"],
): EventLine {
  return {
    speaker,
    text: runs.map((displayLine) => displayLine.map((run) => run.text).join("")).join("\n"),
    runs,
    portrait,
  };
}

function axisEffects(activityDelta = 0, warmthDelta = 0): EventEffect[] {
  const effects: EventEffect[] = [];
  if (activityDelta !== 0) {
    effects.push({
      type: "adjustProtagonistAxis",
      axis: "activityAxis",
      delta: activityDelta,
    });
  }
  if (warmthDelta !== 0) {
    effects.push({
      type: "adjustProtagonistAxis",
      axis: "warmthAxis",
      delta: warmthDelta,
    });
  }
  return effects;
}

export const worldIntroductionEvent: EventDefinition = {
  id: WORLD_INTRODUCTION_EVENT_ID,
  priority: 1000,
  presentation: "specialEvent",
  specialEventStyle: "narrative",
  defaultSceneId: "openingWorld",
  allowCancel: false,
  startNodeId: "world",
  nodes: {
    world: {
      id: "world",
      lines: [
        line("", "これは性別への固定観念が\n完全に逆転した世界である"),
        line(
          "",
          "これは子を産める“女”が強いとされている世界\n『女男』の歴史がまるっきり逆転した世界",
        ),
        line(
          "",
          "これは先史時代、屈強な“女”が一年中狩りに出かけている間\n子供の世話を、ひ弱な“男”がする世界",
        ),
        line(
          "",
          "そして“女”が獲物の残り物を“男”に食べさせ\n何千年も“男”を飢えさせ、“男”の体が華奢になった世界",
        ),
        line(
          "",
          "これは“女”がスカートを履くと\n“男装”をしていると笑われてしまう世界",
        ),
        line(
          "",
          "この世界で使われている言語は\n我々が知っている言語ではない",
        ),
        line(
          "",
          "『少年』という言葉は若い“女”を指し\n『少男』という言葉があり、“少女”という言葉は存在しない",
        ),
        line(
          "",
          "『男王』という言葉があり、“女王”という言葉は存在しない\n『淑男』という言葉があり、“淑女”という言葉は存在しない",
        ),
        line(
          "",
          "この世界で使われている文字は\n今我々が目にしている文字ではない",
        ),
        line(
          "",
          "耕作のことを示す“男”という形の字も\n手に石斧を持つ姿を示す“父”という形の字も",
        ),
        line(
          "",
          "奴、娼、妾、姦、嫉などの女偏の字も\nこの世界では最初から存在しない",
        ),
        line("", "これは性別への固定観念が\n完全に逆転した世界である"),
      ],
      endReason: "completed",
    },
  },
};

export function createTournamentIntroductionEvent(
  protagonistName: string,
): EventDefinition {
  return {
    id: TOURNAMENT_INTRODUCTION_EVENT_ID,
    priority: 1000,
    presentation: "specialEvent",
    specialEventStyle: "narrative",
    defaultSceneId: "tournament",
    allowCancel: false,
    startNodeId: "tournament",
    nodes: {
      tournament: {
        id: "tournament",
        lines: [
          line("", "百年1度の\n次期魔王を決める闘技大会"),
          line(
            "",
            `決勝に進んだのは\n優勝最有力候補の純血の魔族・ルイヴァと\n素性不明の魔導士・${protagonistName}`,
          ),
          line(
            "",
            "両者は力が拮抗し\n３日３晩の激戦を経ても\n決着が付かなかった",
          ),
          line(
            "",
            "史上初のダブル優勝という形で\n闘技大会は幕を閉じたのだが",
          ),
          line(
            "",
            "後日、\n優勝した２人の魔王候補は\n魔王に呼び出された……",
          ),
        ],
        endReason: "completed",
      },
    },
  };
}

export function createPrologueEvent(protagonistName: string): EventDefinition {
  return {
    id: PROLOGUE_EVENT_ID,
    priority: 1000,
    presentation: "specialEvent",
    specialEventStyle: "storyDialogue",
    enforceDialogueLayout: true,
    defaultSceneId: "throneRoom",
    allowCancel: false,
    startNodeId: "trial-question",
    nodes: {
      "trial-question": {
        id: "trial-question",
        lines: [
          emphasizedLine(
            "ルイヴァ",
            [[redBold("魔王試験"), plain("？　なんですかそれ？")]],
            rivalPortrait(1),
          ),
          line(
            "魔王（♀）",
            "だって～、もう一度君達を戦わせても\n決着が付くとは思えないんだよねぇ～。",
            demonKingPortrait(2),
          ),
          line(
            "魔王（♀）",
            "だから、違う基準で次期魔王を\n選んだほうがいいと思うんだ～。\n現魔王の俺が決めた選び方なら\nみんなも納得すると思うし～。",
            demonKingPortrait(0),
          ),
        ],
        choices: [
          {
            id: "ask-question",
            label: "疑問を聞く",
            effects: axisEffects(1, 0),
            nextNodeId: "trial-explanation",
          },
          {
            id: "listen-silently",
            label: "黙って聞く",
            effects: axisEffects(-1, 0),
            nextNodeId: "rival-asks-trial",
          },
        ],
      },
      "rival-asks-trial": {
        id: "rival-asks-trial",
        lines: [
          line(
            "ルイヴァ",
            "違う基準って何ですか？\n試験って、何をするんですか？",
            rivalPortrait(2),
          ),
        ],
        nextNodeId: "trial-explanation",
      },
      "trial-explanation": {
        id: "trial-explanation",
        lines: [
          line(
            "魔王",
            "も～、せっかちだなぁ～。\n今から説明するから慌てない慌てない。",
            demonKingPortrait(0),
          ),
          line(
            "魔王",
            "俺、考えたんだ～。\nちからの強さ以外、みんなが認める\n魔王に相応しい資質はなんだろうって。",
            demonKingPortrait(1),
          ),
          line(
            "魔王",
            "そして思ったんだ。\n魔王たるもの、ハーレムの１つや２つ\n持ってなきゃダメだよねって。\n『英雌、色をこのむ』って",
            demonKingPortrait(0),
          ),
          line(
            "魔王",
            "言葉もあるし～。",
            demonKingPortrait(0),
          ),
          line(
            "魔王",
            "俺はハーレム作ってないけどさ～、\n次期魔王にはぜひハーレムを\n作ってほしいんだよねぇ～。",
            demonKingPortrait(0),
          ),
        ],
        choices: [
          {
            id: "ask-harem",
            label: "ハーレム？と疑問を口にする",
            effects: axisEffects(1, 0),
            nextNodeId: "harem-trial",
          },
          {
            id: "listen-harem-silently",
            label: "黙って聞く",
            effects: axisEffects(-1, 0),
            nextNodeId: "rival-asks-harem",
          },
        ],
      },
      "rival-asks-harem": {
        id: "rival-asks-harem",
        lines: [
          line(
            "ルイヴァ",
            "待ってください。\nいったい何を言ってるんですか？\nそれと魔王試験とは何の関係が……？",
            rivalPortrait(1),
          ),
        ],
        nextNodeId: "harem-trial",
      },
      "harem-trial": {
        id: "harem-trial",
        lines: [
          line(
            "魔王",
            "つまり～、そのハーレム作りが\n魔王試験の内容ってこと。\nへへっ、ハーレムは女の浪漫だし、\n楽しそうな試験でしょ～？",
            demonKingPortrait(0),
          ),
        ],
        choices: [
          {
            id: "agree-romance",
            label: "確かに浪漫だと同意する",
            effects: axisEffects(1, 0),
            nextNodeId: "rival-agrees-romance",
          },
          {
            id: "deny-romance",
            label: "否定する",
            nextNodeId: "deny-romance-response",
          },
          {
            id: "no-romance-reaction",
            label: "特に反応しない",
            effects: axisEffects(-1, 1),
            nextNodeId: "rival-asks-details",
          },
        ],
      },
      "rival-agrees-romance": {
        id: "rival-agrees-romance",
        lines: [
          line(
            "ルイヴァ",
            "ハーレムが女の浪漫というのは\nオレも同意ですが、\nそれが試験になるって、\n具体的に一体どういうことですか？",
            rivalPortrait(0),
          ),
        ],
        nextNodeId: "trial-rules",
      },
      "deny-romance-response": {
        id: "deny-romance-response",
        lines: [
          line(
            "魔王",
            `あれれ～？　${protagonistName}くんは\nハーレムに興味無いんだ？　\n今流行りの草食系女子ってやつ～？\nそれともむっつりスケベかな～？`,
            demonKingPortrait(0),
          ),
          line(
            "ルイヴァ",
            "それより、ハーレム作りの試験って、\n具体的に一体どういうことですか？",
            rivalPortrait(2),
          ),
        ],
        nextNodeId: "trial-rules",
      },
      "rival-asks-details": {
        id: "rival-asks-details",
        lines: [
          line(
            "ルイヴァ",
            "確かにハーレムは女の浪漫ですが、\nそれが試験って、具体的に\n一体どういうことですか？",
            rivalPortrait(0),
          ),
        ],
        nextNodeId: "trial-rules",
      },
      "trial-rules": {
        id: "trial-rules",
        lines: [
          emphasizedLine(
            "魔王",
            [
              [plain("ハーレムの場所はもう用意させてあるよ。")],
              [plain("あとは男達を連れてくるだけ～。")],
              [redBold("先にハーレムを男いっぱいに")],
              [redBold("したほうが勝ち"), plain("だよ～！")],
            ],
            demonKingPortrait(0),
          ),
          line(
            "ルイヴァ",
            "男を連れてくるだけ…？\nそんなこと、簡単すぎて\n試験にならないと思いますが。",
            rivalPortrait(2),
          ),
          line(
            "魔王",
            "もちろん、力ずくで男を連れてくるとか、\n魔法で男をどうこうするみたいことは\n君達には簡単すぎるってのは\nわかってるよ～。",
            demonKingPortrait(0),
          ),
          emphasizedLine(
            "魔王",
            [
              [plain("だから、ちょっとした制限を")],
              [plain("設けたんだ～。")],
              [redBold("魔法の使用"), plain("はもちろん"), redBold("制限される"), plain("よ。")],
            ],
            demonKingPortrait(0),
          ),
          line(
            "魔王",
            "制限なく魔法が使えたら、\n闘技大会と同じ、\n魔力の勝負になるだけだし、\nすぐ終わっちゃいそうで面白くないしね。",
            demonKingPortrait(0),
          ),
          emphasizedLine(
            "魔王",
            [
              [plain("力ずくで男を")],
              [plain("ハーレムに閉じ込めるのも")],
              [plain("当然アウトだよ。あくまで自分の")],
              [plain("女としての魅力で男たちを"), redBold("惚れさせて"), plain("、")],
            ],
            demonKingPortrait(0),
          ),
          emphasizedLine(
            "魔王",
            [[plain("平和的に男たちを自分の"), redBold("シモベにして"), plain("ね～")]],
            demonKingPortrait(0),
          ),
        ],
        choices: [
          {
            id: "accept-rules",
            label: "承知する",
            effects: axisEffects(0, -1),
            nextNodeId: "trial-summary",
          },
          {
            id: "sounds-fun",
            label: "面白そう、などと言う",
            effects: axisEffects(1, 0),
            nextNodeId: "sounds-fun-response",
          },
          {
            id: "ask-women-servants",
            label: "女をシモベにするのは駄目かと問う",
            nextNodeId: "women-servants-response",
          },
          {
            id: "no-rules-reaction",
            label: "特に反応しない",
            effects: axisEffects(-1, 0),
            nextNodeId: "trial-summary",
          },
        ],
      },
      "sounds-fun-response": {
        id: "sounds-fun-response",
        lines: [
          line(
            "魔王",
            "でしょでしょ～？\n力のぶつかり合いもいいけど、\nこういうのも面白そうと思ったんだ～。",
            demonKingPortrait(0),
          ),
        ],
        nextNodeId: "trial-summary",
      },
      "women-servants-response": {
        id: "women-servants-response",
        lines: [
          line(
            "ルイヴァ",
            "お前、何言ってんだ？\nむさくるしい女どもを\nハーレムに入れてなにが楽しい？\nまさかお前、ホモか？",
            rivalPortrait(2),
          ),
          line(
            "魔王",
            `あやや、${protagonistName}くんって\nそっちの趣味もあるの～？`,
            demonKingPortrait(2),
          ),
          line(
            "魔王",
            "う～ん、それは別に\n悪いことじゃないけど、\n今回の試験では、美男だらけの\n普通のハーレムを作ってほしいんだ～。",
            demonKingPortrait(2),
          ),
          line(
            "魔王",
            `ルイヴァくんは普通に男ズキのようだし、\n${protagonistName}くんだけ範囲が\n広かったら、ちょっと有利になって、`,
            demonKingPortrait(1),
          ),
          line(
            "魔王",
            `不公平じゃない？\nだからやっぱりダメだと思うな～。`,
            demonKingPortrait(1),
          ),
          line(
            "魔王",
            "あ、いくら可愛くても\n俺みたいな\n“女の郎”と\n書いて“おんなのこ”と",
            demonKingPortrait(0),
          ),
          line(
            "魔王",
            "読む系の可愛いロリっ子も\nもちろんダメだよ～。",
            demonKingPortrait(0),
          ),
        ],
        nextNodeId: "trial-summary",
      },
      "trial-summary": {
        id: "trial-summary",
        lines: [
          line(
            "魔王",
            "ちなみに、魔王城内にそれぞれの\nハーレムを用意させてあって、\nシモベ用の部屋以外に、\n君達魔王候補用の部屋もあって、",
            demonKingPortrait(0),
          ),
          line(
            "魔王",
            "試験期間はそこで生活してていいよ～。",
            demonKingPortrait(0),
          ),
          line(
            "魔王",
            "まとめると、つまり、街に繰り出して～、\n男たちを口説いて～、\nハーレムを先に満室にしたほうが\n次期魔王だよ～",
            demonKingPortrait(0),
          ),
          emphasizedLine(
            "魔王",
            [[redBold("ハーレムを満室にしたら俺に教えて"), plain("ね～。")]],
            demonKingPortrait(0),
          ),
          line(
            "魔王",
            "うん、まあ、そんなところかな。\nもう言い忘れたことは\nないと思う～…たぶん。\nわかんないことは召使たちに",
            demonKingPortrait(0),
          ),
          line(
            "魔王",
            "聞いてね～。",
            demonKingPortrait(0),
          ),
          line(
            "魔王",
            "じゃ、そういうことで、\nあとはよろしく～。",
            demonKingPortrait(0),
          ),
        ],
        nextNodeId: "rival-confrontation",
      },
      "rival-confrontation": {
        id: "rival-confrontation",
        sceneId: "castleEntrance",
        transitionOnEnter: "loading",
        lines: [
          line(
            "ルイヴァ",
            "なんか、面倒なことになったな……。",
            rivalPortrait(2),
          ),
          line(
            "ルイヴァ",
            "しかしまあ、残念だったなお前。\n戦闘ならともかく、\n男を口説く勝負じゃ……\nお前なんかが魔族一のモテ女のオレは",
            rivalPortrait(0),
          ),
          line(
            "ルイヴァ",
            "勝てるわけないもんな。",
            rivalPortrait(0),
          ),
          line(
            "ルイヴァ",
            "どうせ魔王になるのはオレだから\nさっさと魔王様に棄権を申し出たら\nどうだ？",
            rivalPortrait(3),
          ),
        ],
        choices: [
          {
            id: "confident-retort",
            label: "自信を見せて挑発し返す",
            effects: axisEffects(2, 2),
            nextNodeId: "confident-response",
          },
          {
            id: "fair-fight",
            label: "正々堂々と勝負しようと言う",
            effects: axisEffects(2, -2),
            nextNodeId: "fair-response",
          },
          {
            id: "smile-and-agree",
            label: "ニコニコして話を合わせる",
            effects: axisEffects(-2, -2),
            nextNodeId: "smile-response",
          },
          {
            id: "mutter-talkative",
            label: "よく喋る女だな…などと呟く",
            effects: axisEffects(-2, 2),
            nextNodeId: "mutter-response",
          },
        ],
      },
      "confident-response": {
        id: "confident-response",
        sceneId: "castleEntrance",
        lines: [
          line(
            "ルイヴァ",
            "ふーん……ずいぶんと自信があるんだな。\nちょっとは楽しめそうだ。",
            rivalPortrait(0),
          ),
        ],
        nextNodeId: "rival-departs",
      },
      "fair-response": {
        id: "fair-response",
        sceneId: "castleEntrance",
        lines: [
          line(
            "ルイヴァ",
            "どう考えても勝ち目無いのに、\nお前もご苦労なこった。",
            rivalPortrait(0),
          ),
        ],
        nextNodeId: "rival-departs",
      },
      "smile-response": {
        id: "smile-response",
        sceneId: "castleEntrance",
        lines: [
          line(
            "ルイヴァ",
            "ま、お前が棄権したくても、あの物ずきな\n魔王様はきっと同意しないだろうな。",
            rivalPortrait(0),
          ),
        ],
        nextNodeId: "rival-departs",
      },
      "mutter-response": {
        id: "mutter-response",
        sceneId: "castleEntrance",
        lines: [
          line(
            "ルイヴァ",
            "ん？　なんか言ったか？\nま、お前が棄権したくても、あの物ズキな\n魔王様はきっと同意しないだろうな。",
            rivalPortrait(0),
          ),
        ],
        nextNodeId: "rival-departs",
      },
      "rival-departs": {
        id: "rival-departs",
        sceneId: "castleEntrance",
        lines: [
          line(
            "ルイヴァ",
            "さて、可愛い子ちゃんたちが待ってるし、\nオレはさっそく狩りに出かけようかな♪",
            rivalPortrait(0),
          ),
          line(
            "ルイヴァ",
            "人間の可愛い子ちゃんたちは\nこのスマイルでイチコロだぜ♪",
            rivalPortrait(7),
          ),
        ],
        endReason: "completed",
      },
    },
  };
}

export function getOpeningEventDefinition(
  eventId: string,
  protagonistName: string,
) {
  if (eventId === WORLD_INTRODUCTION_EVENT_ID) return worldIntroductionEvent;
  if (eventId === TOURNAMENT_INTRODUCTION_EVENT_ID) {
    return createTournamentIntroductionEvent(protagonistName);
  }
  if (eventId === PROLOGUE_EVENT_ID) {
    return createPrologueEvent(protagonistName);
  }
  return null;
}
import { assetUrl } from "../../game/assets";
