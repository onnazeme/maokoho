import type { BystanderCondition, BystanderConversation, LocationDefinition } from "./locations";
import type { GameState } from "./state";
import { getWorldClock, type TimeBandId } from "./time";
import { WorldPresence } from "./worldPresence";

export type { BystanderConversation } from "./locations";

export interface BystanderTimePool {
  timeBands: readonly TimeBandId[];
  conversations: readonly BystanderConversation[];
}

const bystanderPoolsByMap: Readonly<Record<number, readonly BystanderTimePool[]>> = {
  "1": [
    {
      "timeBands": [
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-001",
          "turns": [
            {
              "speaker": "女",
              "text": "この時間の男子の１人歩きは危険だから送ってくよ。",
              "speakerKey": "bystander.bystander-001.turn.0.speaker",
              "textKey": "bystander.bystander-001.turn.0.text"
            },
            {
              "speaker": "男",
              "text": "ありがと。やさしいのね。",
              "speakerKey": "bystander.bystander-001.turn.1.speaker",
              "textKey": "bystander.bystander-001.turn.1.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06"
      ],
      "conversations": [
        {
          "id": "bystander-006",
          "turns": [
            {
              "speaker": "女",
              "text": "飲みすぎた……うっ、吐きそう……っ、ぷっ……。",
              "speakerKey": "bystander.bystander-006.turn.0.speaker",
              "textKey": "bystander.bystander-006.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-007",
          "turns": [
            {
              "speaker": "女",
              "text": "桃パラでスッキリしてぇな……。だがお金が……（ぶつぶつ）",
              "speakerKey": "bystander.bystander-007.turn.0.speaker",
              "textKey": "bystander.bystander-007.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-008",
          "turns": [
            {
              "speaker": "男",
              "text": "あそこの服屋は可愛い服が多くて評判がいいよ。",
              "speakerKey": "bystander.bystander-008.turn.0.speaker",
              "textKey": "bystander.bystander-008.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-511",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "equals",
              "weekdays": [
                "mon"
              ]
            }
          ],
          "turns": [
            {
              "speaker": "魔族の男",
              "text": "うーん、魔族向けの服は売ってるかな……。思い切って入ってみよっかな……。……そもそも今日は店開いてないか……。",
              "speakerKey": "bystander.bystander-511.turn.0.speaker",
              "textKey": "bystander.bystander-511.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-512",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "notEquals",
              "weekdays": [
                "mon"
              ]
            }
          ],
          "turns": [
            {
              "speaker": "魔族の男",
              "text": "うーん、魔族向けの服は売ってるかな……。思い切って入ってみよっかな……。",
              "speakerKey": "bystander.bystander-512.turn.0.speaker",
              "textKey": "bystander.bystander-512.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "4": [
    {
      "timeBands": [
        "00-06"
      ],
      "conversations": [
        {
          "id": "bystander-002",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "なぁ、疲れたろ？ちょっとあそこで休んでいかない？大丈夫大丈夫！　何もしないから！　絶対！",
              "speakerKey": "bystander.bystander-002.turn.0.speaker",
              "textKey": "bystander.bystander-002.turn.0.text"
            },
            {
              "speaker": "魔族の男",
              "text": "えぇ……？　本当に、変なことしない？どうしようかな……。",
              "speakerKey": "bystander.bystander-002.turn.1.speaker",
              "textKey": "bystander.bystander-002.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-009",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "人族の男をナンパしてみたいけど、この時間じゃ、人族の男はあまり出歩いてないのな。",
              "speakerKey": "bystander.bystander-009.turn.0.speaker",
              "textKey": "bystander.bystander-009.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-010",
          "turns": [
            {
              "speaker": "女",
              "text": "大昔のクイング地方の人は魔族と敵対していて、何度も戦いが繰り広げられたそうだ。今は和解して、すごく平和だけどね。",
              "speakerKey": "bystander.bystander-010.turn.0.speaker",
              "textKey": "bystander.bystander-010.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-013",
          "turns": [
            {
              "speaker": "女",
              "text": "この町は優秀な騎士団に守られているから、魔物に襲われる心配もなく、観光に最適だよ。俺のおすすめスポットは……桃パラって店かな。女なら一度は行かないと。",
              "speakerKey": "bystander.bystander-013.turn.0.speaker",
              "textKey": "bystander.bystander-013.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-011",
          "turns": [
            {
              "speaker": "女",
              "text": "ここがクイング町かぁ。宿屋が結構大きいな。",
              "speakerKey": "bystander.bystander-011.turn.0.speaker",
              "textKey": "bystander.bystander-011.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-015",
          "turns": [
            {
              "speaker": "クズ女",
              "text": "馬車で胸や尻を触られたくらいで大騒ぎする男ども、ばっかじゃねーの？　まっ、きっと痴漢にも相手されないようなブスどもが騒いでんだろうな。俺なら痴男は大歓迎だぜ？　ブスは当然お断りだがな。",
              "speakerKey": "bystander.bystander-015.turn.0.speaker",
              "textKey": "bystander.bystander-015.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-012",
          "turns": [
            {
              "speaker": "男",
              "text": "この池ってなんで柵とかが無いんだろうね。絶対今まで落ちた人が何人もいるでしょ。酔っぱらいとか。",
              "speakerKey": "bystander.bystander-012.turn.0.speaker",
              "textKey": "bystander.bystander-012.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-014",
          "turns": [
            {
              "speaker": "男",
              "text": "馬車はよく利用しますが、満員馬車は本当に最悪なんです。特に男性にとって。はぁ……チアンがよくても、チカンはいなくならないんですね。",
              "speakerKey": "bystander.bystander-014.turn.0.speaker",
              "textKey": "bystander.bystander-014.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "7": [
    {
      "timeBands": [
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-003",
          "turns": [
            {
              "speaker": "男",
              "text": "仕事と僕、どっちが大事なの？！",
              "speakerKey": "bystander.bystander-003.turn.0.speaker",
              "textKey": "bystander.bystander-003.turn.0.text"
            },
            {
              "speaker": "女",
              "text": "君のほうが大事に決まってるじゃないか。",
              "speakerKey": "bystander.bystander-003.turn.1.speaker",
              "textKey": "bystander.bystander-003.turn.1.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06"
      ],
      "conversations": [
        {
          "id": "bystander-004",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "月が綺麗ですね……。",
              "speakerKey": "bystander.bystander-004.turn.0.speaker",
              "textKey": "bystander.bystander-004.turn.0.text"
            },
            {
              "speaker": "魔族の男",
              "text": "本当ですね……\\I[90]",
              "speakerKey": "bystander.bystander-004.turn.1.speaker",
              "textKey": "bystander.bystander-004.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-022",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "人族が作った場所の中で、ここはまだ居心地が良いほうだな。あの男神かなんかの像は気持ち悪いけど。",
              "speakerKey": "bystander.bystander-022.turn.0.speaker",
              "textKey": "bystander.bystander-022.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-016",
          "turns": [
            {
              "speaker": "男",
              "text": "わざわざクイング山に登らなくても、この公園で十分緑を感じられるわ。",
              "speakerKey": "bystander.bystander-016.turn.0.speaker",
              "textKey": "bystander.bystander-016.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09"
      ],
      "conversations": [
        {
          "id": "bystander-017",
          "turns": [
            {
              "speaker": "女",
              "text": "毎朝ここでランニングするのが日課だ。",
              "speakerKey": "bystander.bystander-017.turn.0.speaker",
              "textKey": "bystander.bystander-017.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-018",
          "turns": [
            {
              "speaker": "女の子",
              "text": "わーい、わーい！",
              "speakerKey": "bystander.bystander-018.turn.0.speaker",
              "textKey": "bystander.bystander-018.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-019",
          "turns": [
            {
              "speaker": "女の子",
              "text": "わーい、わーい！",
              "speakerKey": "bystander.bystander-019.turn.0.speaker",
              "textKey": "bystander.bystander-019.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-020",
          "turns": [
            {
              "speaker": "男の子",
              "text": "お花さんきれーい！",
              "speakerKey": "bystander.bystander-020.turn.0.speaker",
              "textKey": "bystander.bystander-020.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-021",
          "turns": [
            {
              "speaker": "男の子",
              "text": "あ、ちょうちょだ！",
              "speakerKey": "bystander.bystander-021.turn.0.speaker",
              "textKey": "bystander.bystander-021.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "9": [
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-023",
          "turns": [
            {
              "speaker": "おじさんＢ",
              "text": "何かいいダイエット法ある？",
              "speakerKey": "bystander.bystander-023.turn.0.speaker",
              "textKey": "bystander.bystander-023.turn.0.text"
            },
            {
              "speaker": "おじさんＡ",
              "text": "魔力吸引ダイエット法って知ってる？前に魔族村に旅行に行ったときに聞いたんだけど……。",
              "speakerKey": "bystander.bystander-023.turn.1.speaker",
              "textKey": "bystander.bystander-023.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-024",
          "turns": [
            {
              "speaker": "おじさんＡ",
              "text": "お夕飯どうしようかしら。毎日献立考えるの、大変なのよねぇ。",
              "speakerKey": "bystander.bystander-024.turn.0.speaker",
              "textKey": "bystander.bystander-024.turn.0.text"
            },
            {
              "speaker": "おじさんＢ",
              "text": "わかるわー。うちは主人が食事にうるさいから余計に大変なのよ。",
              "speakerKey": "bystander.bystander-024.turn.1.speaker",
              "textKey": "bystander.bystander-024.turn.1.text"
            }
          ]
        }
      ]
    }
  ],
  "10": [
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-025",
          "turns": [
            {
              "speaker": "女",
              "text": "ここがモダンシティかぁ。建物がとんでもなく高いなぁ。",
              "speakerKey": "bystander.bystander-025.turn.0.speaker",
              "textKey": "bystander.bystander-025.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-027",
          "turns": [
            {
              "speaker": "男",
              "text": "ここはやはり街並みが独特よね。",
              "speakerKey": "bystander.bystander-027.turn.0.speaker",
              "textKey": "bystander.bystander-027.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-028",
          "turns": [
            {
              "speaker": "男",
              "text": "モダンシティって、なんか町全体、独特なニオイがしてるよね。機械の匂いかな、これ。",
              "speakerKey": "bystander.bystander-028.turn.0.speaker",
              "textKey": "bystander.bystander-028.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-026",
          "turns": [
            {
              "speaker": "女",
              "text": "はぁ……家に戻りたくねぇ……。",
              "speakerKey": "bystander.bystander-026.turn.0.speaker",
              "textKey": "bystander.bystander-026.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-029",
          "turns": [
            {
              "speaker": "女",
              "text": "この街では、人を乗せた鉄の塊がたまに道路の真ん中を走ってることがあるから、気を付けないと大けがするぞ。",
              "speakerKey": "bystander.bystander-029.turn.0.speaker",
              "textKey": "bystander.bystander-029.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-032",
          "turns": [
            {
              "speaker": "女",
              "text": "人族もなかなかすごい町作るな。",
              "speakerKey": "bystander.bystander-032.turn.0.speaker",
              "textKey": "bystander.bystander-032.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-036",
          "turns": [
            {
              "speaker": "女の子",
              "text": "おかあさん。ジドーシャって、どんなマモノ？",
              "speakerKey": "bystander.bystander-036.turn.0.speaker",
              "textKey": "bystander.bystander-036.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-030",
          "turns": [
            {
              "speaker": "女",
              "text": "ジドウシャは魔力で動いてるって聞いたけど、本当かな……。魔力が無い人は操縦できないのか？",
              "speakerKey": "bystander.bystander-030.turn.0.speaker",
              "textKey": "bystander.bystander-030.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-031",
          "turns": [
            {
              "speaker": "男",
              "text": "ロナくんったら、また遅刻して……。いつまで待たせるのよ、もう。",
              "speakerKey": "bystander.bystander-031.turn.0.speaker",
              "textKey": "bystander.bystander-031.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06"
      ],
      "conversations": [
        {
          "id": "bystander-033",
          "turns": [
            {
              "speaker": "酔っ払い女",
              "text": "あー、小便出そう……。ここでしとくか……。",
              "speakerKey": "bystander.bystander-033.turn.0.speaker",
              "textKey": "bystander.bystander-033.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-034",
          "turns": [
            {
              "speaker": "女",
              "text": "結構酔ってるみたいだけど大丈夫？ちゃんと帰れる？",
              "speakerKey": "bystander.bystander-034.turn.0.speaker",
              "textKey": "bystander.bystander-034.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-035",
          "turns": [
            {
              "speaker": "男",
              "text": "……大丈夫じゃ、ないかも……。",
              "speakerKey": "bystander.bystander-035.turn.0.speaker",
              "textKey": "bystander.bystander-035.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "11": [
    {
      "timeBands": [
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-513",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "notEquals",
              "weekdays": [
                "wed",
                "fri"
              ]
            },
            {
              "kind": "characterExistence",
              "characterId": "04",
              "operator": "equals",
              "value": "present"
            },
            {
              "kind": "characterLocation",
              "characterId": "04",
              "locationId": "eastOfQuingTown",
              "operator": "notEquals"
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "キースさん、どうしちゃったんだろう……あの美しい横顔をチラ見するのがこの仕事の唯一の楽しみだったのに……",
              "speakerKey": "bystander.bystander-513.turn.0.speaker",
              "textKey": "bystander.bystander-513.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-514",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "notEquals",
              "weekdays": [
                "wed",
                "fri"
              ]
            },
            {
              "kind": "characterExistence",
              "characterId": "04",
              "operator": "equals",
              "value": "present"
            },
            {
              "kind": "characterLocation",
              "characterId": "04",
              "locationId": "eastOfQuingTown",
              "operator": "equals"
            },
            {
              "kind": "characterRelationship",
              "characterId": "04",
              "key": "acquainted",
              "operator": "equals",
              "value": true
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "（チラッ、チラッ……）\\c[4]──門番はキースのほうをチラチラと見ている。",
              "speakerKey": "bystander.bystander-514.turn.0.speaker",
              "textKey": "bystander.bystander-514.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-515",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "notEquals",
              "weekdays": [
                "wed",
                "fri"
              ]
            },
            {
              "kind": "characterExistence",
              "characterId": "04",
              "operator": "equals",
              "value": "present"
            },
            {
              "kind": "characterLocation",
              "characterId": "04",
              "locationId": "eastOfQuingTown",
              "operator": "equals"
            },
            {
              "kind": "characterRelationship",
              "characterId": "04",
              "key": "acquainted",
              "operator": "notEquals",
              "value": true
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "（チラッ、チラッ……）\\c[4]──門番はもう一人の男門番のほうをチラチラと見ている。",
              "speakerKey": "bystander.bystander-515.turn.0.speaker",
              "textKey": "bystander.bystander-515.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-517",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "equals",
              "weekdays": [
                "wed",
                "fri"
              ]
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "ここはクイング町だ。旅人は自由に入っていいぞ。",
              "speakerKey": "bystander.bystander-517.turn.0.speaker",
              "textKey": "bystander.bystander-517.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-518",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "notEquals",
              "weekdays": [
                "wed",
                "fri"
              ]
            },
            {
              "kind": "characterExistence",
              "characterId": "04",
              "operator": "equals",
              "value": "eliminated"
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "ここはクイング町だ。旅人は自由に入っていいぞ。",
              "speakerKey": "bystander.bystander-518.turn.0.speaker",
              "textKey": "bystander.bystander-518.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-516",
          "turns": [
            {
              "speaker": "女",
              "text": "ここはクイング町だ。旅人は自由に入っていいぞ。",
              "speakerKey": "bystander.bystander-516.turn.0.speaker",
              "textKey": "bystander.bystander-516.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "12": [
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-037",
          "turns": [
            {
              "speaker": "女の子",
              "text": "やっほー！",
              "speakerKey": "bystander.bystander-037.turn.0.speaker",
              "textKey": "bystander.bystander-037.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-038",
          "turns": [
            {
              "speaker": "女",
              "text": "こらこら、あまりはしゃぐと危ないぞ。",
              "speakerKey": "bystander.bystander-038.turn.0.speaker",
              "textKey": "bystander.bystander-038.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "15": [
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-039",
          "turns": [
            {
              "speaker": "女",
              "text": "普段あまり運動してないから疲れた……。",
              "speakerKey": "bystander.bystander-039.turn.0.speaker",
              "textKey": "bystander.bystander-039.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-040",
          "turns": [
            {
              "speaker": "柄の悪い女",
              "text": "…………（じろり）。",
              "speakerKey": "bystander.bystander-040.turn.0.speaker",
              "textKey": "bystander.bystander-040.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-041",
          "turns": [
            {
              "speaker": "柄の悪い女",
              "text": "…………（ぎろり）。",
              "speakerKey": "bystander.bystander-041.turn.0.speaker",
              "textKey": "bystander.bystander-041.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "16": [
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-519",
          "turns": [
            {
              "speaker": "女",
              "text": "異常なし！",
              "speakerKey": "bystander.bystander-519.turn.0.speaker",
              "textKey": "bystander.bystander-519.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-520",
          "turns": [
            {
              "speaker": "女",
              "text": "異常なし！",
              "speakerKey": "bystander.bystander-520.turn.0.speaker",
              "textKey": "bystander.bystander-520.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "17": [
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-042",
          "turns": [
            {
              "speaker": "女",
              "text": "あれ？　ちょっと髪切りました？",
              "speakerKey": "bystander.bystander-042.turn.0.speaker",
              "textKey": "bystander.bystander-042.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-043",
          "turns": [
            {
              "speaker": "男",
              "text": "あ、気づいた？　うれしい。",
              "speakerKey": "bystander.bystander-043.turn.0.speaker",
              "textKey": "bystander.bystander-043.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-045",
          "turns": [
            {
              "speaker": "男",
              "text": "あーん、寝坊しちゃったから、急いでいかないと、ライブに間に合わないよぉ～。",
              "speakerKey": "bystander.bystander-045.turn.0.speaker",
              "textKey": "bystander.bystander-045.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-046",
          "turns": [
            {
              "speaker": "おばあさん",
              "text": "ふぅ……もうただ歩くだけでもしんどいのうぉ……。歳には勝てんわい……。",
              "speakerKey": "bystander.bystander-046.turn.0.speaker",
              "textKey": "bystander.bystander-046.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-044",
          "turns": [
            {
              "speaker": "男",
              "text": "？　ど、どうも……。（あれ？　知らない人だよね……？なんであいさつされたんだろう……。）",
              "speakerKey": "bystander.bystander-044.turn.0.speaker",
              "textKey": "bystander.bystander-044.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-047",
          "turns": [
            {
              "speaker": "主夫",
              "text": "この地区はいつも天気がいいから、洗濯物を干すのに便利だわ。",
              "speakerKey": "bystander.bystander-047.turn.0.speaker",
              "textKey": "bystander.bystander-047.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-048",
          "turns": [
            {
              "speaker": "男",
              "text": "送ってくれてありがとう。あの……もし良かったら、僕の家寄っていかない？",
              "speakerKey": "bystander.bystander-048.turn.0.speaker",
              "textKey": "bystander.bystander-048.turn.0.text"
            },
            {
              "speaker": "女",
              "text": "え、えっと……う、うれしいけど、い、いいの？",
              "speakerKey": "bystander.bystander-048.turn.1.speaker",
              "textKey": "bystander.bystander-048.turn.1.text"
            },
            {
              "speaker": "男",
              "text": "も、もちろんいいよ。今日のお礼をしたいし、その……お茶くらいはご馳走できるから……。",
              "speakerKey": "bystander.bystander-048.turn.2.speaker",
              "textKey": "bystander.bystander-048.turn.2.text"
            }
          ]
        },
        {
          "id": "bystander-049",
          "turns": [
            {
              "speaker": "男",
              "text": "送ってくれてありがとう。あの……もし良かったら、僕の家寄っていかない？",
              "speakerKey": "bystander.bystander-049.turn.0.speaker",
              "textKey": "bystander.bystander-049.turn.0.text"
            },
            {
              "speaker": "女",
              "text": "え、えっと……う、うれしいけど、い、いいの？",
              "speakerKey": "bystander.bystander-049.turn.1.speaker",
              "textKey": "bystander.bystander-049.turn.1.text"
            },
            {
              "speaker": "男",
              "text": "も、もちろんいいよ。今日のお礼をしたいし、その……お茶くらいはご馳走できるから……。",
              "speakerKey": "bystander.bystander-049.turn.2.speaker",
              "textKey": "bystander.bystander-049.turn.2.text"
            }
          ]
        },
        {
          "id": "bystander-050",
          "turns": [
            {
              "speaker": "女",
              "text": "夜の住宅街は静かで怖いな。おれですら怖いから、男性１人だとさぞ不安になるだろうね。",
              "speakerKey": "bystander.bystander-050.turn.0.speaker",
              "textKey": "bystander.bystander-050.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "18": [
    {
      "timeBands": [
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-051",
          "turns": [
            {
              "speaker": "女",
              "text": "男が男性アイドルを応援してもゲイだって思われないのに、なんで女が女性アイドルを応援するとホモだって疑われるんだよ。おかしいじゃないか。頑張ってる少年たちを応援することの何が悪い。",
              "speakerKey": "bystander.bystander-051.turn.0.speaker",
              "textKey": "bystander.bystander-051.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-054",
          "turns": [
            {
              "speaker": "男",
              "text": "カワイイ男の子は癒し！僕は女性アイドルより、男性アイドルを応援するほうがスキなの。",
              "speakerKey": "bystander.bystander-054.turn.0.speaker",
              "textKey": "bystander.bystander-054.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-055",
          "turns": [
            {
              "speaker": "決め付け女",
              "text": "コスプレイヤーってのがいるだろう？テレビで見るといつも思うけどさ、露出度の高いコスプレする男は絶対ドスケベだよな（笑）",
              "speakerKey": "bystander.bystander-055.turn.0.speaker",
              "textKey": "bystander.bystander-055.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-052",
          "turns": [
            {
              "speaker": "男",
              "text": "ああいう可愛い服が似合うような男性になりたいな……。",
              "speakerKey": "bystander.bystander-052.turn.0.speaker",
              "textKey": "bystander.bystander-052.turn.0.text"
            },
            {
              "speaker": "女",
              "text": "……。",
              "speakerKey": "bystander.bystander-052.turn.1.speaker",
              "textKey": "bystander.bystander-052.turn.1.text"
            },
            {
              "speaker": "男",
              "text": "……何よその間。",
              "speakerKey": "bystander.bystander-052.turn.2.speaker",
              "textKey": "bystander.bystander-052.turn.2.text"
            },
            {
              "speaker": "女",
              "text": "いや。ピーターもやっぱり男の子なんだなって改めて思っただけだよ。",
              "speakerKey": "bystander.bystander-052.turn.3.speaker",
              "textKey": "bystander.bystander-052.turn.3.text"
            },
            {
              "speaker": "男",
              "text": "もう！　失礼ね！僕だってたまには可愛い服が着てみたくなるの！",
              "speakerKey": "bystander.bystander-052.turn.4.speaker",
              "textKey": "bystander.bystander-052.turn.4.text"
            }
          ]
        },
        {
          "id": "bystander-053",
          "turns": [
            {
              "speaker": "男",
              "text": "ああいう可愛い服が似合うような男性になりたいな……。",
              "speakerKey": "bystander.bystander-053.turn.0.speaker",
              "textKey": "bystander.bystander-053.turn.0.text"
            },
            {
              "speaker": "女",
              "text": "……。",
              "speakerKey": "bystander.bystander-053.turn.1.speaker",
              "textKey": "bystander.bystander-053.turn.1.text"
            },
            {
              "speaker": "男",
              "text": "……何よその間。",
              "speakerKey": "bystander.bystander-053.turn.2.speaker",
              "textKey": "bystander.bystander-053.turn.2.text"
            },
            {
              "speaker": "女",
              "text": "いや。ピーターもやっぱり男の子なんだなって改めて思っただけだよ。",
              "speakerKey": "bystander.bystander-053.turn.3.speaker",
              "textKey": "bystander.bystander-053.turn.3.text"
            },
            {
              "speaker": "男",
              "text": "もう！　失礼ね！僕だってたまには可愛い服が着てみたくなるの！",
              "speakerKey": "bystander.bystander-053.turn.4.speaker",
              "textKey": "bystander.bystander-053.turn.4.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-056",
          "turns": [
            {
              "speaker": "会社員",
              "text": "はぁ……会社に行きたくない。はぁ……家に帰りたくない。",
              "speakerKey": "bystander.bystander-056.turn.0.speaker",
              "textKey": "bystander.bystander-056.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "19": [
    {
      "timeBands": [
        "00-06",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-521",
          "turns": [
            {
              "speaker": "女",
              "text": "騎士団執務室はこちらです。……夜中では、誰もいないと思いますが。",
              "speakerKey": "bystander.bystander-521.turn.0.speaker",
              "textKey": "bystander.bystander-521.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-523",
          "turns": [
            {
              "speaker": "女",
              "text": "食堂はこちらです。でも、この時間じゃ誰もいないと思いますよ。",
              "speakerKey": "bystander.bystander-523.turn.0.speaker",
              "textKey": "bystander.bystander-523.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-522",
          "turns": [
            {
              "speaker": "女",
              "text": "騎士団執務室はこちらです。",
              "speakerKey": "bystander.bystander-522.turn.0.speaker",
              "textKey": "bystander.bystander-522.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-524",
          "turns": [
            {
              "speaker": "女",
              "text": "食堂はこちらです。城に勤める人たちがここの食堂を利用しています。",
              "speakerKey": "bystander.bystander-524.turn.0.speaker",
              "textKey": "bystander.bystander-524.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-525",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "notEquals",
              "weekdays": [
                "wed",
                "fri"
              ]
            },
            {
              "kind": "characterExistence",
              "characterId": "04",
              "operator": "equals",
              "value": "present"
            },
            {
              "kind": "characterRelationship",
              "characterId": "04",
              "key": "avoidsProtagonist",
              "operator": "notEquals",
              "value": true
            },
            {
              "kind": "characterLocation",
              "characterId": "04",
              "locationId": "quingCastleFirstFloorEntrance",
              "operator": "notEquals"
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "キースちゃんが無断欠勤するなんて……、なにかの事件に巻き込まれたんだろうか。",
              "speakerKey": "bystander.bystander-525.turn.0.speaker",
              "textKey": "bystander.bystander-525.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-526",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "notEquals",
              "weekdays": [
                "wed",
                "fri"
              ]
            },
            {
              "kind": "characterExistence",
              "characterId": "04",
              "operator": "equals",
              "value": "present"
            },
            {
              "kind": "characterRelationship",
              "characterId": "04",
              "key": "avoidsProtagonist",
              "operator": "notEquals",
              "value": true
            },
            {
              "kind": "characterLocation",
              "characterId": "04",
              "locationId": "quingCastleFirstFloorEntrance",
              "operator": "equals"
            },
            {
              "kind": "characterRelationship",
              "characterId": "04",
              "key": "acquainted",
              "operator": "equals",
              "value": true
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "キースちゃんと一緒のシフトになれて、みんなにラッキーガイって呼ばれたよ、はは。",
              "speakerKey": "bystander.bystander-526.turn.0.speaker",
              "textKey": "bystander.bystander-526.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-528",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "equals",
              "weekdays": [
                "wed",
                "fri"
              ]
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "ここは音が響くので、あまり大声で話さないように。",
              "speakerKey": "bystander.bystander-528.turn.0.speaker",
              "textKey": "bystander.bystander-528.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-529",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "notEquals",
              "weekdays": [
                "wed",
                "fri"
              ]
            },
            {
              "kind": "characterExistence",
              "characterId": "04",
              "operator": "equals",
              "value": "eliminated"
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "ここは音が響くので、あまり大声で話さないように。",
              "speakerKey": "bystander.bystander-529.turn.0.speaker",
              "textKey": "bystander.bystander-529.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-530",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "notEquals",
              "weekdays": [
                "wed",
                "fri"
              ]
            },
            {
              "kind": "characterExistence",
              "characterId": "04",
              "operator": "equals",
              "value": "present"
            },
            {
              "kind": "characterRelationship",
              "characterId": "04",
              "key": "avoidsProtagonist",
              "operator": "equals",
              "value": true
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "ここは音が響くので、あまり大声で話さないように。",
              "speakerKey": "bystander.bystander-530.turn.0.speaker",
              "textKey": "bystander.bystander-530.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-531",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "notEquals",
              "weekdays": [
                "wed",
                "fri"
              ]
            },
            {
              "kind": "characterExistence",
              "characterId": "04",
              "operator": "equals",
              "value": "present"
            },
            {
              "kind": "characterRelationship",
              "characterId": "04",
              "key": "avoidsProtagonist",
              "operator": "notEquals",
              "value": true
            },
            {
              "kind": "characterLocation",
              "characterId": "04",
              "locationId": "quingCastleFirstFloorEntrance",
              "operator": "equals"
            },
            {
              "kind": "characterRelationship",
              "characterId": "04",
              "key": "acquainted",
              "operator": "notEquals",
              "value": true
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "ここは音が響くので、あまり大声で話さないように。",
              "speakerKey": "bystander.bystander-531.turn.0.speaker",
              "textKey": "bystander.bystander-531.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "06-09",
        "12-15",
        "15-18",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-527",
          "turns": [
            {
              "speaker": "女",
              "text": "ここは音が響くので、あまり大声で話さないように。",
              "speakerKey": "bystander.bystander-527.turn.0.speaker",
              "textKey": "bystander.bystander-527.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "20": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-057",
          "turns": [
            {
              "speaker": "女",
              "text": "なんだそのカッコは？山賊というより魔法使いみたいだけど。",
              "speakerKey": "bystander.bystander-057.turn.0.speaker",
              "textKey": "bystander.bystander-057.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-058",
          "turns": [
            {
              "speaker": "女",
              "text": "アニキは魔法の達人で、下手にオコらせたら火の魔法で黒こげにされるぜ。",
              "speakerKey": "bystander.bystander-058.turn.0.speaker",
              "textKey": "bystander.bystander-058.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-059",
          "turns": [
            {
              "speaker": "女",
              "text": "焼肉うめぇ！",
              "speakerKey": "bystander.bystander-059.turn.0.speaker",
              "textKey": "bystander.bystander-059.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "21": [
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-060",
          "turns": [
            {
              "speaker": "門番",
              "text": "あっ、ま、魔王候補様……！な、何か問題でも起きた、いや、起きましたか？",
              "speakerKey": "bystander.bystander-060.turn.0.speaker",
              "textKey": "bystander.bystander-060.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-061",
          "turns": [
            {
              "speaker": "門番",
              "text": "魔王城に門番は本当にひつようなのかな？\n 魔王より強い魔族なんかいないし……。",
              "speakerKey": "bystander.bystander-061.turn.0.speaker",
              "textKey": "bystander.bystander-061.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "22": [
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-062",
          "turns": [
            {
              "speaker": "若い男",
              "text": "ぼ、僕だって男の子なんだよ！きれいなカッコウとか、おしゃれなカッコウとか、してみたいんだから……。",
              "speakerKey": "bystander.bystander-062.turn.0.speaker",
              "textKey": "bystander.bystander-062.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-063",
          "turns": [
            {
              "speaker": "若い女",
              "text": "君がああいうものに興味があるとは知らなかったよ。スポーツにしか興味が無い子かと思った。",
              "speakerKey": "bystander.bystander-063.turn.0.speaker",
              "textKey": "bystander.bystander-063.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-064",
          "turns": [
            {
              "speaker": "観光する男",
              "text": "お店が色々あって、楽しいわねぇ。",
              "speakerKey": "bystander.bystander-064.turn.0.speaker",
              "textKey": "bystander.bystander-064.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-065",
          "turns": [
            {
              "speaker": "男",
              "text": "ふぅ。ショッピングって楽しいけど、買いすぎて荷物が多すぎるせいか、思ったより疲れるね。",
              "speakerKey": "bystander.bystander-065.turn.0.speaker",
              "textKey": "bystander.bystander-065.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-066",
          "turns": [
            {
              "speaker": "男",
              "text": "気の合う友達とこうやって一緒にお買い物したり、おしゃべりしたりするの、すごく楽しいよねー♪",
              "speakerKey": "bystander.bystander-066.turn.0.speaker",
              "textKey": "bystander.bystander-066.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-067",
          "turns": [
            {
              "speaker": "女",
              "text": "前はおしゃれなんかに全く興味がなかったのに、彼男ができてから、おしゃれに気を遣うようになった。今日もデート用の服を買いに来た。やはり彼男にカッコイイって思われたいしね。",
              "speakerKey": "bystander.bystander-067.turn.0.speaker",
              "textKey": "bystander.bystander-067.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "23": [
    {
      "timeBands": [
        "06-09"
      ],
      "conversations": [
        {
          "id": "bystander-068",
          "turns": [
            {
              "speaker": "女性教師",
              "text": "生徒たちの登下校を見守るのも、私たち教師の務めだ。",
              "speakerKey": "bystander.bystander-068.turn.0.speaker",
              "textKey": "bystander.bystander-068.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-070",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "ふあぁ……ねむい……。家が学校から遠いと、早く起きないといけないんで大変なんです。",
              "speakerKey": "bystander.bystander-070.turn.0.speaker",
              "textKey": "bystander.bystander-070.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-072",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "え……でも……一緒に登校して、友達に噂とかされると恥ずかしいし……。",
              "speakerKey": "bystander.bystander-072.turn.0.speaker",
              "textKey": "bystander.bystander-072.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-074",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "お、おはよう、シオンちゃん。せっかく会えたんだし、一緒に教室に行かない？",
              "speakerKey": "bystander.bystander-074.turn.0.speaker",
              "textKey": "bystander.bystander-074.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-076",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "運動部は朝練とかがあって、すごく早起きしないとだめだから、大変だよな。だから俺は運動部に入らなかったんだ。",
              "speakerKey": "bystander.bystander-076.turn.0.speaker",
              "textKey": "bystander.bystander-076.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-069",
          "turns": [
            {
              "speaker": "女性教師",
              "text": "生徒たちの登下校を見守るのも、私たち教師の務めだ。",
              "speakerKey": "bystander.bystander-069.turn.0.speaker",
              "textKey": "bystander.bystander-069.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-071",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "え……でも……一緒に帰って、友達に噂とかされると恥ずかしいし……。",
              "speakerKey": "bystander.bystander-071.turn.0.speaker",
              "textKey": "bystander.bystander-071.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-073",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "や、やあ、シオンちゃん。今帰り？一緒に帰らない？",
              "speakerKey": "bystander.bystander-073.turn.0.speaker",
              "textKey": "bystander.bystander-073.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-075",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "運動部のやつらはすごく遅くまで練習することもあるから、大変だよな。だから俺は運動部に入らなかったんだ。",
              "speakerKey": "bystander.bystander-075.turn.0.speaker",
              "textKey": "bystander.bystander-075.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-077",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "なんか食べに行こうぜ！",
              "speakerKey": "bystander.bystander-077.turn.0.speaker",
              "textKey": "bystander.bystander-077.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-078",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "おう！　ラーメン食おうぜ！",
              "speakerKey": "bystander.bystander-078.turn.0.speaker",
              "textKey": "bystander.bystander-078.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "24": [
    {
      "timeBands": [
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-079",
          "turns": [
            {
              "speaker": "女",
              "text": "うーん、待ち合わせ場所、間違えたかな。よく見たら、ここ、病院の前だし……。",
              "speakerKey": "bystander.bystander-079.turn.0.speaker",
              "textKey": "bystander.bystander-079.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-080",
          "turns": [
            {
              "speaker": "女",
              "text": "この男神像の男神は何を抱えてるんだろう？",
              "speakerKey": "bystander.bystander-080.turn.0.speaker",
              "textKey": "bystander.bystander-080.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-081",
          "turns": [
            {
              "speaker": "掃除する男",
              "text": "ここのスロープがそうですが、病院ですから、バリアフリー化には気を遣ってるんです。",
              "speakerKey": "bystander.bystander-081.turn.0.speaker",
              "textKey": "bystander.bystander-081.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-082",
          "turns": [
            {
              "speaker": "男",
              "text": "定期的に病院に薬をもらいにこないと、落ち着かない体になってしまいました。",
              "speakerKey": "bystander.bystander-082.turn.0.speaker",
              "textKey": "bystander.bystander-082.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "25": [
    {
      "timeBands": [
        "00-06"
      ],
      "conversations": [
        {
          "id": "bystander-083",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "入店拒否されないかな……。",
              "speakerKey": "bystander.bystander-083.turn.0.speaker",
              "textKey": "bystander.bystander-083.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-084",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "入店拒否されないかな……。",
              "speakerKey": "bystander.bystander-084.turn.0.speaker",
              "textKey": "bystander.bystander-084.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-085",
          "turns": [
            {
              "speaker": "中年女性",
              "text": "この間、魔族の郎を試しに指名したら、なかなか具合がよかったぞ。",
              "speakerKey": "bystander.bystander-085.turn.0.speaker",
              "textKey": "bystander.bystander-085.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-086",
          "turns": [
            {
              "speaker": "中年女性",
              "text": "へえー、噂の未亡人郎か？",
              "speakerKey": "bystander.bystander-086.turn.0.speaker",
              "textKey": "bystander.bystander-086.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "26": [
    {
      "timeBands": [
        "00-06"
      ],
      "conversations": [
        {
          "id": "bystander-087",
          "turns": [
            {
              "speaker": "魔族",
              "text": "キノコ……キノコ……。",
              "speakerKey": "bystander.bystander-087.turn.0.speaker",
              "textKey": "bystander.bystander-087.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-088",
          "turns": [
            {
              "speaker": "魔族",
              "text": "キノコ……キノコ……。",
              "speakerKey": "bystander.bystander-088.turn.0.speaker",
              "textKey": "bystander.bystander-088.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-089",
          "turns": [
            {
              "speaker": "中年女性",
              "text": "イノシシを狩りに来たけど、ちょっと休憩中。",
              "speakerKey": "bystander.bystander-089.turn.0.speaker",
              "textKey": "bystander.bystander-089.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "27": [
    {
      "timeBands": [
        "00-06"
      ],
      "conversations": [
        {
          "id": "bystander-090",
          "turns": [
            {
              "speaker": "女",
              "text": "何ガン飛ばしてんだぁ？　あーん？",
              "speakerKey": "bystander.bystander-090.turn.0.speaker",
              "textKey": "bystander.bystander-090.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-092",
          "turns": [
            {
              "speaker": "女",
              "text": "雰囲気のいいところだな。",
              "speakerKey": "bystander.bystander-092.turn.0.speaker",
              "textKey": "bystander.bystander-092.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-091",
          "turns": [
            {
              "speaker": "女",
              "text": "何ガン飛ばしてんだぁ？　あーん？",
              "speakerKey": "bystander.bystander-091.turn.0.speaker",
              "textKey": "bystander.bystander-091.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-093",
          "turns": [
            {
              "speaker": "女",
              "text": "雰囲気のいいところだな。",
              "speakerKey": "bystander.bystander-093.turn.0.speaker",
              "textKey": "bystander.bystander-093.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-094",
          "turns": [
            {
              "speaker": "女",
              "text": "ちっ、さっきとったサイフ、こんだけしか入ってねーのか、しけてんな。",
              "speakerKey": "bystander.bystander-094.turn.0.speaker",
              "textKey": "bystander.bystander-094.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "38": [
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-095",
          "turns": [
            {
              "speaker": "路人",
              "text": "\\>\\c[4]兵士はキースのほうをチラチラと見ている。",
              "speakerKey": "bystander.bystander-095.turn.0.speaker",
              "textKey": "bystander.bystander-095.turn.0.text"
            },
            {
              "speaker": "女",
              "text": "あ、だ、団長……な、なんでここに……。",
              "speakerKey": "bystander.bystander-095.turn.1.speaker",
              "textKey": "bystander.bystander-095.turn.1.text"
            },
            {
              "speaker": "女Ｃ",
              "text": "俺はどっちかというと団長派だ。あの男団長を組み敷いたらどうなるのか、想像したら興奮しねえか？",
              "speakerKey": "bystander.bystander-095.turn.2.speaker",
              "textKey": "bystander.bystander-095.turn.2.text"
            },
            {
              "speaker": "女Ｄ",
              "text": "お前、相変わらずのゲテモノずきだな（笑）",
              "speakerKey": "bystander.bystander-095.turn.3.speaker",
              "textKey": "bystander.bystander-095.turn.3.text"
            }
          ]
        },
        {
          "id": "bystander-096",
          "turns": [
            {
              "speaker": "路人",
              "text": "\\>\\c[4]兵士はキースのほうをチラチラと見ている。",
              "speakerKey": "bystander.bystander-096.turn.0.speaker",
              "textKey": "bystander.bystander-096.turn.0.text"
            },
            {
              "speaker": "女",
              "text": "あ、団長、お疲れ様です。",
              "speakerKey": "bystander.bystander-096.turn.1.speaker",
              "textKey": "bystander.bystander-096.turn.1.text"
            },
            {
              "speaker": "女Ｄ",
              "text": "男騎士って本当にいんの？　見かけたことないんだけど。あ、団長は別な。",
              "speakerKey": "bystander.bystander-096.turn.2.speaker",
              "textKey": "bystander.bystander-096.turn.2.text"
            },
            {
              "speaker": "女Ａ",
              "text": "いるぜ。俺は見たことある。ただ食堂では確かに見かけたことないな。",
              "speakerKey": "bystander.bystander-096.turn.3.speaker",
              "textKey": "bystander.bystander-096.turn.3.text"
            },
            {
              "speaker": "女Ｄ",
              "text": "キースさんはもう騎士団のアイドルと化してるから、抜け駆けするなら、相当な覚悟がないと。",
              "speakerKey": "bystander.bystander-096.turn.4.speaker",
              "textKey": "bystander.bystander-096.turn.4.text"
            },
            {
              "speaker": "女Ｂ",
              "text": "過激なファンに刺されたりすんの？　こえぇな。",
              "speakerKey": "bystander.bystander-096.turn.5.speaker",
              "textKey": "bystander.bystander-096.turn.5.text"
            }
          ]
        },
        {
          "id": "bystander-097",
          "turns": [
            {
              "speaker": "女",
              "text": "あれ、キース……？だ、団長……、ここにいらっしゃるなんて珍しいですね……。",
              "speakerKey": "bystander.bystander-097.turn.0.speaker",
              "textKey": "bystander.bystander-097.turn.0.text"
            },
            {
              "speaker": "女Ａ",
              "text": "気が強い男ほど本当は女に守って欲しいという欲求を抱えているらしいぜ。",
              "speakerKey": "bystander.bystander-097.turn.1.speaker",
              "textKey": "bystander.bystander-097.turn.1.text"
            },
            {
              "speaker": "女Ｃ",
              "text": "気の強い男って征服欲そそるよな。",
              "speakerKey": "bystander.bystander-097.turn.2.speaker",
              "textKey": "bystander.bystander-097.turn.2.text"
            }
          ]
        },
        {
          "id": "bystander-098",
          "turns": [
            {
              "speaker": "女",
              "text": "え？　キースさん？！　……なんだその女？げっ……あ、いや、なんでもありません……。",
              "speakerKey": "bystander.bystander-098.turn.0.speaker",
              "textKey": "bystander.bystander-098.turn.0.text"
            },
            {
              "speaker": "女Ｂ",
              "text": "あーあ、騎士団って男っ気の無い職場だよな。",
              "speakerKey": "bystander.bystander-098.turn.1.speaker",
              "textKey": "bystander.bystander-098.turn.1.text"
            },
            {
              "speaker": "女Ａ",
              "text": "男兵士と男騎士は確かに少ないな。",
              "speakerKey": "bystander.bystander-098.turn.2.speaker",
              "textKey": "bystander.bystander-098.turn.2.text"
            },
            {
              "speaker": "女Ｂ",
              "text": "キースさんを自分の男にしてえな～。あの男、なかなかガード硬えわ。",
              "speakerKey": "bystander.bystander-098.turn.3.speaker",
              "textKey": "bystander.bystander-098.turn.3.text"
            },
            {
              "speaker": "女Ｄ",
              "text": "お前、いつもそれ言ってるな（笑）",
              "speakerKey": "bystander.bystander-098.turn.4.speaker",
              "textKey": "bystander.bystander-098.turn.4.text"
            }
          ]
        },
        {
          "id": "bystander-099",
          "turns": [
            {
              "speaker": "女",
              "text": "ここはいつも騒がしいな。でも料理がうまいから我慢できる。",
              "speakerKey": "bystander.bystander-099.turn.0.speaker",
              "textKey": "bystander.bystander-099.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-100",
          "turns": [
            {
              "speaker": "女",
              "text": "食堂のおじちゃんは兵士達にとってお父さんみたいな存在だ。",
              "speakerKey": "bystander.bystander-100.turn.0.speaker",
              "textKey": "bystander.bystander-100.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-101",
          "turns": [
            {
              "speaker": "おじちゃん",
              "text": "邪魔だよ！",
              "speakerKey": "bystander.bystander-101.turn.0.speaker",
              "textKey": "bystander.bystander-101.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-102",
          "turns": [
            {
              "speaker": "おじちゃん",
              "text": "注文をどうぞ。",
              "speakerKey": "bystander.bystander-102.turn.0.speaker",
              "textKey": "bystander.bystander-102.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-103",
          "turns": [
            {
              "speaker": "女",
              "text": "もぐもぐ、むしゃむしゃ……。",
              "speakerKey": "bystander.bystander-103.turn.0.speaker",
              "textKey": "bystander.bystander-103.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-104",
          "turns": [
            {
              "speaker": "兵士長",
              "text": "この前、生理痛が３日連続ですげぇ来たんだよ。もう、冷や汗だらだら、手も震えっぱなしでよ。それでも耐え抜いて、その３日の間は賊を３人も捕らえたんだぜ？　へへっ！",
              "speakerKey": "bystander.bystander-104.turn.0.speaker",
              "textKey": "bystander.bystander-104.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-105",
          "turns": [
            {
              "speaker": "兵士",
              "text": "おおっ、さすが隊長！　よっ！　女の中の女！",
              "speakerKey": "bystander.bystander-105.turn.0.speaker",
              "textKey": "bystander.bystander-105.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "39": [
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-106",
          "turns": [
            {
              "speaker": "侍男",
              "text": "王城はすごく広くて、いくら掃除しても終わりが見えません……。",
              "speakerKey": "bystander.bystander-106.turn.0.speaker",
              "textKey": "bystander.bystander-106.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "40": [
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-005",
          "turns": [
            {
              "speaker": "ときめく男",
              "text": "た、高いところの本を取ってくださって、ありがとうございました。",
              "speakerKey": "bystander.bystander-005.turn.0.speaker",
              "textKey": "bystander.bystander-005.turn.0.text"
            },
            {
              "speaker": "紳士的な女",
              "text": "いえいえ。どういたしまして。",
              "speakerKey": "bystander.bystander-005.turn.1.speaker",
              "textKey": "bystander.bystander-005.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-108",
          "turns": [
            {
              "speaker": "女",
              "text": "ここでサボるの、意外とバレないな。",
              "speakerKey": "bystander.bystander-108.turn.0.speaker",
              "textKey": "bystander.bystander-108.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-109",
          "turns": [
            {
              "speaker": "おじいさん",
              "text": "占星術の本も置いてあるのはありがたいねぇ。",
              "speakerKey": "bystander.bystander-109.turn.0.speaker",
              "textKey": "bystander.bystander-109.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-112",
          "turns": [
            {
              "speaker": "女の子",
              "text": "漫画は置いてるかな～？",
              "speakerKey": "bystander.bystander-112.turn.0.speaker",
              "textKey": "bystander.bystander-112.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-113",
          "turns": [
            {
              "speaker": "雑学ずき",
              "text": "国王陛下の配偶者は王玘と言うのですが、男王陛下の配偶者は何というのでしょうか？答えは、王配です。知ってましたか？",
              "speakerKey": "bystander.bystander-113.turn.0.speaker",
              "textKey": "bystander.bystander-113.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-107",
          "turns": [
            {
              "speaker": "女",
              "text": "話しかけるな。研究の邪魔だ。",
              "speakerKey": "bystander.bystander-107.turn.0.speaker",
              "textKey": "bystander.bystander-107.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-110",
          "turns": [
            {
              "speaker": "女",
              "text": "立派な騎士になるには、肉体の鍛錬だけでなく、学問修養も怠ってはならない。",
              "speakerKey": "bystander.bystander-110.turn.0.speaker",
              "textKey": "bystander.bystander-110.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-111",
          "turns": [
            {
              "speaker": "男の子",
              "text": "お母さまはよく、王族たるものって言うけど、タルモってなんだろう……、じしょでしらべても見つからないよ。",
              "speakerKey": "bystander.bystander-111.turn.0.speaker",
              "textKey": "bystander.bystander-111.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "45": [
    {
      "timeBands": [
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-114",
          "turns": [
            {
              "speaker": "スケベな女",
              "text": "夜にここらへんでうろついてたら、インキュバスに襲われたりしねぇかな？　ぐへへ……。",
              "speakerKey": "bystander.bystander-114.turn.0.speaker",
              "textKey": "bystander.bystander-114.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "46": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-115",
          "turns": [
            {
              "speaker": "女",
              "text": "庭師は力仕事も結構多い。",
              "speakerKey": "bystander.bystander-115.turn.0.speaker",
              "textKey": "bystander.bystander-115.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "48": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-542",
          "conditions": [
            {
              "kind": "dailyRandomModulo",
              "modulus": 5,
              "remainders": [
                0,
                2
              ]
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "お前と一緒だと、きれいな風景がより一層きれいに見えるな。",
              "speakerKey": "bystander.bystander-542.turn.0.speaker",
              "textKey": "bystander.bystander-542.turn.0.text"
            },
            {
              "speaker": "男",
              "text": "メアリーくん……\\I[90]",
              "speakerKey": "bystander.bystander-542.turn.1.speaker",
              "textKey": "bystander.bystander-542.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-543",
          "conditions": [
            {
              "kind": "dailyRandomModulo",
              "modulus": 5,
              "remainders": [
                1,
                2
              ]
            }
          ],
          "turns": [
            {
              "speaker": "男",
              "text": "きゃっ、つめたい！",
              "speakerKey": "bystander.bystander-543.turn.0.speaker",
              "textKey": "bystander.bystander-543.turn.0.text"
            },
            {
              "speaker": "女",
              "text": "ふふ、君の無邪気な笑顔を見ていると、俺まで幸せな気持ちになるね。",
              "speakerKey": "bystander.bystander-543.turn.1.speaker",
              "textKey": "bystander.bystander-543.turn.1.text"
            }
          ]
        }
      ]
    }
  ],
  "49": [
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-116",
          "turns": [
            {
              "speaker": "子供",
              "text": "痛いよぉお父さぁぁん、うえぇ～～ん！！",
              "speakerKey": "bystander.bystander-116.turn.0.speaker",
              "textKey": "bystander.bystander-116.turn.0.text"
            },
            {
              "speaker": "父親",
              "text": "女の子でしょ？　簡単に泣いちゃだめよ。女の子は痛みに強いんだから。",
              "speakerKey": "bystander.bystander-116.turn.1.speaker",
              "textKey": "bystander.bystander-116.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-117",
          "turns": [
            {
              "speaker": "子供",
              "text": "痛いよぉお父さぁぁん、うえぇ～～ん！！",
              "speakerKey": "bystander.bystander-117.turn.0.speaker",
              "textKey": "bystander.bystander-117.turn.0.text"
            },
            {
              "speaker": "父親",
              "text": "女の子でしょ？　簡単に泣いちゃだめよ。女の子は痛みに強いんだから。",
              "speakerKey": "bystander.bystander-117.turn.1.speaker",
              "textKey": "bystander.bystander-117.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-118",
          "turns": [
            {
              "speaker": "男の子",
              "text": "またおばさんに話しかけられちゃった……。やっぱりおばさんはみんなボクのような可愛くて小さい男の子がスキなの？",
              "speakerKey": "bystander.bystander-118.turn.0.speaker",
              "textKey": "bystander.bystander-118.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-123",
          "turns": [
            {
              "speaker": "主夫Ａ",
              "text": "自分の子供ならもちろんどちらも可愛いけど、やっぱり女の子の方が好きかな。女の子は素直で裏表がない。男の子は小さい時からもう男で、駆け引きとかして裏表があるのよ。",
              "speakerKey": "bystander.bystander-123.turn.0.speaker",
              "textKey": "bystander.bystander-123.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-124",
          "turns": [
            {
              "speaker": "主夫Ｂ",
              "text": "うちはムスコがカワイイかな。男の子は生意気ってよくいうけど、ムスコをみる限り、小さい頃からシッカリしていて考え方が大人びているだけで、生意気でヤンチャ具合がすごいのはムスメのほうだわ。",
              "speakerKey": "bystander.bystander-124.turn.0.speaker",
              "textKey": "bystander.bystander-124.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-119",
          "turns": [
            {
              "speaker": "おじいさん",
              "text": "健康のために、毎日ここで散歩しとるんじゃ。",
              "speakerKey": "bystander.bystander-119.turn.0.speaker",
              "textKey": "bystander.bystander-119.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-120",
          "turns": [
            {
              "speaker": "おばあさん",
              "text": "今日もいい天気じゃのう。",
              "speakerKey": "bystander.bystander-120.turn.0.speaker",
              "textKey": "bystander.bystander-120.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-121",
          "turns": [
            {
              "speaker": "男",
              "text": "本当は筋肉痛だけど、休んだら負けな感じがして、結局毎日運動しに来てるの……。",
              "speakerKey": "bystander.bystander-121.turn.0.speaker",
              "textKey": "bystander.bystander-121.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-122",
          "turns": [
            {
              "speaker": "男",
              "text": "一日休んだくらいで、それまでのドリョクがパーになるわけじゃないから、ちゃんと休みなよ。",
              "speakerKey": "bystander.bystander-122.turn.0.speaker",
              "textKey": "bystander.bystander-122.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-125",
          "turns": [
            {
              "speaker": "女",
              "text": "おや？　なかなかいい女じゃないか……。やらないか？　なんてな。",
              "speakerKey": "bystander.bystander-125.turn.0.speaker",
              "textKey": "bystander.bystander-125.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "50": [
    {
      "timeBands": [
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-126",
          "turns": [
            {
              "speaker": "昔風の母",
              "text": "男が遊ぶとは何事だ。男は女と違うんだ。キズモノになったらどうするんだ！",
              "speakerKey": "bystander.bystander-126.turn.0.speaker",
              "textKey": "bystander.bystander-126.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-127",
          "turns": [
            {
              "speaker": "若いムスコ",
              "text": "僕にも僕の人生がある。自由に遊びたい！モダンシティにいきたい！",
              "speakerKey": "bystander.bystander-127.turn.0.speaker",
              "textKey": "bystander.bystander-127.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-128",
          "turns": [
            {
              "speaker": "女",
              "text": "うちが育った野菜を踏み潰さないように気をつけてくれよ。",
              "speakerKey": "bystander.bystander-128.turn.0.speaker",
              "textKey": "bystander.bystander-128.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-131",
          "turns": [
            {
              "speaker": "おじいさん",
              "text": "ここはとてものどかな村……のはずじゃったが、最近はそうでもなくなったのじゃ。近くに海水浴場と、みょうちきりんな研究所があるせいでな。",
              "speakerKey": "bystander.bystander-131.turn.0.speaker",
              "textKey": "bystander.bystander-131.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-129",
          "turns": [
            {
              "speaker": "女の子",
              "text": "いまかけっこであそんでるから、じゃましないで！",
              "speakerKey": "bystander.bystander-129.turn.0.speaker",
              "textKey": "bystander.bystander-129.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-130",
          "turns": [
            {
              "speaker": "女の子",
              "text": "いまあそぶのにいそがしいから、はなしかけないで。",
              "speakerKey": "bystander.bystander-130.turn.0.speaker",
              "textKey": "bystander.bystander-130.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-132",
          "turns": [
            {
              "speaker": "男",
              "text": "子供は元気ね……。",
              "speakerKey": "bystander.bystander-132.turn.0.speaker",
              "textKey": "bystander.bystander-132.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "52": [
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-133",
          "turns": [
            {
              "speaker": "女",
              "text": "Ｚｚｚ…………。",
              "speakerKey": "bystander.bystander-133.turn.0.speaker",
              "textKey": "bystander.bystander-133.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-134",
          "turns": [
            {
              "speaker": "女",
              "text": "ここの研究員は全員なんかすごい魔法が使えるんじゃなかったのかい？門番なんて雇うひつようあんのかね……。まあ、ラクな仕事ができてオレとしてはラッキーだが。",
              "speakerKey": "bystander.bystander-134.turn.0.speaker",
              "textKey": "bystander.bystander-134.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06"
      ],
      "conversations": [
        {
          "id": "bystander-135",
          "turns": [
            {
              "speaker": "女",
              "text": "俺は完全に夜型なので、この仕事は天職だ。",
              "speakerKey": "bystander.bystander-135.turn.0.speaker",
              "textKey": "bystander.bystander-135.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "53": [
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-136",
          "turns": [
            {
              "speaker": "女",
              "text": "少し前まではこの一帯も魔物がよく出没していましたが、我ら騎士団の尽力により、旅人が安全に行き来できるようになったのです。",
              "speakerKey": "bystander.bystander-136.turn.0.speaker",
              "textKey": "bystander.bystander-136.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-137",
          "turns": [
            {
              "speaker": "女",
              "text": "\\color[red]{病気}になりたくなかったらあそこの毒の洞窟には近づくなよ。明らかに人体に悪そうな気体が漂っている。",
              "speakerKey": "bystander.bystander-137.turn.0.speaker",
              "textKey": "bystander.bystander-137.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "55": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-138",
          "turns": [
            {
              "speaker": "女の子",
              "text": "カワイイってなんだよ！　そ、そんなこと言われても、せんっっっせん、うれしくないんだからな！",
              "speakerKey": "bystander.bystander-138.turn.0.speaker",
              "textKey": "bystander.bystander-138.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-139",
          "turns": [
            {
              "speaker": "おニイさん",
              "text": "ネネくんったら、顔が赤くなって、かーわいー\\I[90]",
              "speakerKey": "bystander.bystander-139.turn.0.speaker",
              "textKey": "bystander.bystander-139.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-140",
          "turns": [
            {
              "speaker": "女",
              "text": "あ、ああ、いいけど……。私も女だ。あまり触られると、理性が壊れてしまうかもしれないよ？　……なんてね。",
              "speakerKey": "bystander.bystander-140.turn.0.speaker",
              "textKey": "bystander.bystander-140.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-141",
          "turns": [
            {
              "speaker": "男",
              "text": "アンナくん、結構筋肉すごいね。触ってみていい？",
              "speakerKey": "bystander.bystander-141.turn.0.speaker",
              "textKey": "bystander.bystander-141.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-144",
          "turns": [
            {
              "speaker": "男",
              "text": "ストレッチは本当に大事。前に泳ぐ時に足つって、死ぬほどヤバかった。",
              "speakerKey": "bystander.bystander-144.turn.0.speaker",
              "textKey": "bystander.bystander-144.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-145",
          "turns": [
            {
              "speaker": "女の子",
              "text": "すなのおしろつくってるから、じゃましないで。",
              "speakerKey": "bystander.bystander-145.turn.0.speaker",
              "textKey": "bystander.bystander-145.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-146",
          "turns": [
            {
              "speaker": "男",
              "text": "サンオイル塗ってくれてありがとう\\I[90]",
              "speakerKey": "bystander.bystander-146.turn.0.speaker",
              "textKey": "bystander.bystander-146.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-147",
          "turns": [
            {
              "speaker": "女",
              "text": "いえいえ。お安い御用さ。",
              "speakerKey": "bystander.bystander-147.turn.0.speaker",
              "textKey": "bystander.bystander-147.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-142",
          "turns": [
            {
              "speaker": "女",
              "text": "ドリンク、アイスから軽食まで、色々売ってますよー。レンタル水着の貸し出しもありまーす。",
              "speakerKey": "bystander.bystander-142.turn.0.speaker",
              "textKey": "bystander.bystander-142.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-143",
          "turns": [
            {
              "speaker": "魔族",
              "text": "色々売ってます……。レンタル水着の貸し出しも……。",
              "speakerKey": "bystander.bystander-143.turn.0.speaker",
              "textKey": "bystander.bystander-143.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-148",
          "turns": [
            {
              "speaker": "魔族の男",
              "text": "サイズの合う水着がどこにも売ってなくて困ってるの。",
              "speakerKey": "bystander.bystander-148.turn.0.speaker",
              "textKey": "bystander.bystander-148.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-149",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "海はいいな～。",
              "speakerKey": "bystander.bystander-149.turn.0.speaker",
              "textKey": "bystander.bystander-149.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-150",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "この景色を君に見せたかったんだ。",
              "speakerKey": "bystander.bystander-150.turn.0.speaker",
              "textKey": "bystander.bystander-150.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-151",
          "turns": [
            {
              "speaker": "魔族の男",
              "text": "夜の海って、本当に素敵……。",
              "speakerKey": "bystander.bystander-151.turn.0.speaker",
              "textKey": "bystander.bystander-151.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-152",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "ここの店、夜中にやってないのはビジネスチャンスを逃してると思うんだよなぁ。最近は魔族もよくここに来るのに。",
              "speakerKey": "bystander.bystander-152.turn.0.speaker",
              "textKey": "bystander.bystander-152.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "56": [
    {
      "timeBands": [
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-153",
          "turns": [
            {
              "speaker": "男の子",
              "text": "ぼく、おおきくなったら、きれいなおどりこさんになるの。だからここでれんしゅうをするの。おどり。",
              "speakerKey": "bystander.bystander-153.turn.0.speaker",
              "textKey": "bystander.bystander-153.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-154",
          "turns": [
            {
              "speaker": "魔族の男",
              "text": "色んな町に行ってみたけど、やはり故郷がいちばん居心地がいいな。",
              "speakerKey": "bystander.bystander-154.turn.0.speaker",
              "textKey": "bystander.bystander-154.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-155",
          "turns": [
            {
              "speaker": "魔族",
              "text": "む？　お前は……なんだ。魔族にも人族にも見えんが……その魔力は一体……。",
              "speakerKey": "bystander.bystander-155.turn.0.speaker",
              "textKey": "bystander.bystander-155.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-156",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "闘技場には行ってみたか？この村の一番の目玉だぜ。",
              "speakerKey": "bystander.bystander-156.turn.0.speaker",
              "textKey": "bystander.bystander-156.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-157",
          "turns": [
            {
              "speaker": "女Ａ",
              "text": "こ、ここが魔族村か……ど、どこにいけばインキュバスに会えるんだ？",
              "speakerKey": "bystander.bystander-157.turn.0.speaker",
              "textKey": "bystander.bystander-157.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-158",
          "turns": [
            {
              "speaker": "女Ｂ",
              "text": "いや、まずはやはり闘技場だろ！",
              "speakerKey": "bystander.bystander-158.turn.0.speaker",
              "textKey": "bystander.bystander-158.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "57": [
    {
      "timeBands": [
        "00-06",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-159",
          "turns": [
            {
              "speaker": "魔族の商人",
              "text": "魔力吸引ダイエットはいかがですか～！１週に１回、こちらの魔道具で１分間魔力を吸われるだけでカンタ～ンにスリムな体型を維持できますよ～！",
              "speakerKey": "bystander.bystander-159.turn.0.speaker",
              "textKey": "bystander.bystander-159.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-162",
          "turns": [
            {
              "speaker": "女",
              "text": "この宿屋は一応人族向けの宿屋らしい。",
              "speakerKey": "bystander.bystander-162.turn.0.speaker",
              "textKey": "bystander.bystander-162.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-160",
          "turns": [
            {
              "speaker": "女",
              "text": "ここの武器屋と装備屋は人間の町ではなかなか買えないような強力なものも売ってるから、わざわざここに買いに来る人も多いぜ。",
              "speakerKey": "bystander.bystander-160.turn.0.speaker",
              "textKey": "bystander.bystander-160.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-161",
          "turns": [
            {
              "speaker": "男",
              "text": "ここらへんで待ち伏せしていれば、武器などを買いに来る闘技選手に出会えたりしないかな？ボク、推しの選手がいるんだよね～。",
              "speakerKey": "bystander.bystander-161.turn.0.speaker",
              "textKey": "bystander.bystander-161.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-163",
          "turns": [
            {
              "speaker": "男",
              "text": "今日は買い物に付き合ってくれてありがとね。",
              "speakerKey": "bystander.bystander-163.turn.0.speaker",
              "textKey": "bystander.bystander-163.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-164",
          "turns": [
            {
              "speaker": "女",
              "text": "いえいえ。一緒に旅をする仲間として、当然のことをしたまでです。",
              "speakerKey": "bystander.bystander-164.turn.0.speaker",
              "textKey": "bystander.bystander-164.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "58": [
    {
      "timeBands": [
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-165",
          "turns": [
            {
              "speaker": "女",
              "text": "はぁ……なかなか遠いな。やはり馬車を利用したほうがよかったかな……。",
              "speakerKey": "bystander.bystander-165.turn.0.speaker",
              "textKey": "bystander.bystander-165.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "60": [
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-166",
          "turns": [
            {
              "speaker": "男",
              "text": "最近、体型が崩れてきてやばいねぇ……。もっと運動しないと……。",
              "speakerKey": "bystander.bystander-166.turn.0.speaker",
              "textKey": "bystander.bystander-166.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-167",
          "turns": [
            {
              "speaker": "男",
              "text": "雪見風呂は気になるけど、混浴っていうのが少しねぇ。",
              "speakerKey": "bystander.bystander-167.turn.0.speaker",
              "textKey": "bystander.bystander-167.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-168",
          "turns": [
            {
              "speaker": "男",
              "text": "ふぅ……。ん？　あなた……なんで服を脱がないの？",
              "speakerKey": "bystander.bystander-168.turn.0.speaker",
              "textKey": "bystander.bystander-168.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-172",
          "turns": [
            {
              "speaker": "男",
              "text": "いつまで入ってるつもりなの？そろそろ上がろうよ。またのぼせたらどうするの？",
              "speakerKey": "bystander.bystander-172.turn.0.speaker",
              "textKey": "bystander.bystander-172.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-173",
          "turns": [
            {
              "speaker": "温泉マニア",
              "text": "あと少し……あと少しでいいから……。",
              "speakerKey": "bystander.bystander-173.turn.0.speaker",
              "textKey": "bystander.bystander-173.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-169",
          "turns": [
            {
              "speaker": "男",
              "text": "湯船に入る前は、ちゃんと体を洗わないとダメよ。",
              "speakerKey": "bystander.bystander-169.turn.0.speaker",
              "textKey": "bystander.bystander-169.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-175",
          "turns": [
            {
              "speaker": "男",
              "text": "男湯だから、本当は裸で入ってもいいけど、僕は自分のスタイルに自信がないから、裸で入る勇気がないの。",
              "speakerKey": "bystander.bystander-175.turn.0.speaker",
              "textKey": "bystander.bystander-175.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-170",
          "turns": [
            {
              "speaker": "魔族の男",
              "text": "熱いお湯が体中をするすると抜ける感覚がたまらないわ。",
              "speakerKey": "bystander.bystander-170.turn.0.speaker",
              "textKey": "bystander.bystander-170.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-174",
          "turns": [
            {
              "speaker": "男",
              "text": "他人に裸を見られるのは、同性と言えど、やはり抵抗がある……。",
              "speakerKey": "bystander.bystander-174.turn.0.speaker",
              "textKey": "bystander.bystander-174.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-171",
          "turns": [
            {
              "speaker": "男",
              "text": "……あの魔族の人、温泉に浸かっても大丈夫な体なのかしら……。",
              "speakerKey": "bystander.bystander-171.turn.0.speaker",
              "textKey": "bystander.bystander-171.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "61": [
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-176",
          "turns": [
            {
              "speaker": "嘆く女",
              "text": "はぁ～～……。混浴があると聞いて、すげー楽しみにしてたのに……。やっぱ若い男の子が混浴にくるなんて、エロゲーだけの話か……。はぁ～～……。",
              "speakerKey": "bystander.bystander-176.turn.0.speaker",
              "textKey": "bystander.bystander-176.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-184",
          "turns": [
            {
              "speaker": "女",
              "text": "雪と温泉……うむ。素晴らしい組み合わせだ。",
              "speakerKey": "bystander.bystander-184.turn.0.speaker",
              "textKey": "bystander.bystander-184.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-185",
          "turns": [
            {
              "speaker": "女",
              "text": "ここは混浴じゃなかったっけ？おかしいな……。早く来すぎたか……。",
              "speakerKey": "bystander.bystander-185.turn.0.speaker",
              "textKey": "bystander.bystander-185.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-177",
          "turns": [
            {
              "speaker": "女",
              "text": "こうやって浸かっているだけで日ごろの疲れが取れますな。",
              "speakerKey": "bystander.bystander-177.turn.0.speaker",
              "textKey": "bystander.bystander-177.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-180",
          "turns": [
            {
              "speaker": "魔族の男",
              "text": "水着で温泉に入るのは邪道だと言われました。",
              "speakerKey": "bystander.bystander-180.turn.0.speaker",
              "textKey": "bystander.bystander-180.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-178",
          "turns": [
            {
              "speaker": "男",
              "text": "暖かい温泉で体を温めながら見る雪景色は最高よ。えっ、混浴？　そんなの全然気にしないよ。水着を着てればいいじゃない。",
              "speakerKey": "bystander.bystander-178.turn.0.speaker",
              "textKey": "bystander.bystander-178.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-179",
          "turns": [
            {
              "speaker": "女",
              "text": "お、思ったより、若い男性も混浴に来てるな……。うっ、男性がいると、なんだか緊張しちゃって、リラックスできなくて困るんだけど……。",
              "speakerKey": "bystander.bystander-179.turn.0.speaker",
              "textKey": "bystander.bystander-179.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-181",
          "turns": [
            {
              "speaker": "女",
              "text": "見よ！　この見事なフォルム！これぞキング・オブ・雪だるまだ！",
              "speakerKey": "bystander.bystander-181.turn.0.speaker",
              "textKey": "bystander.bystander-181.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-182",
          "turns": [
            {
              "speaker": "女",
              "text": "サルはどこだ？　雪見風呂といえばサルだろ？",
              "speakerKey": "bystander.bystander-182.turn.0.speaker",
              "textKey": "bystander.bystander-182.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-183",
          "turns": [
            {
              "speaker": "男",
              "text": "やはり女の人の視線が少し気になりますね……。",
              "speakerKey": "bystander.bystander-183.turn.0.speaker",
              "textKey": "bystander.bystander-183.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "62": [
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-186",
          "turns": [
            {
              "speaker": "路人",
              "text": "\\CL\\c[4]ホームレスのおばさんが中で寝ている。",
              "speakerKey": "bystander.bystander-186.turn.0.speaker",
              "textKey": "bystander.bystander-186.turn.0.text"
            },
            {
              "speaker": "ホームレス",
              "text": "た、叩かないでください。人が入ってます。",
              "speakerKey": "bystander.bystander-186.turn.1.speaker",
              "textKey": "bystander.bystander-186.turn.1.text"
            }
          ]
        }
      ]
    }
  ],
  "63": [
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-187",
          "turns": [
            {
              "speaker": "女",
              "text": "ここから登っていけば温泉村にたどり着くぞ。",
              "speakerKey": "bystander.bystander-187.turn.0.speaker",
              "textKey": "bystander.bystander-187.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "64": [
    {
      "timeBands": [
        "00-06",
        "06-09",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-188",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "湯船に入る前にちゃんと体を洗わないとダメである。俺はちゃんとマナーを守る魔族である。",
              "speakerKey": "bystander.bystander-188.turn.0.speaker",
              "textKey": "bystander.bystander-188.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-193",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "やっぱこの時間に温泉に入るのが一番いいな。人が少なくて、ゆっくりできる。",
              "speakerKey": "bystander.bystander-193.turn.0.speaker",
              "textKey": "bystander.bystander-193.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-189",
          "turns": [
            {
              "speaker": "女",
              "text": "ふぅ、いいお湯だ。この温泉がある限り、この村はきっと今よりもっと大きくなっていくんだろう。",
              "speakerKey": "bystander.bystander-189.turn.0.speaker",
              "textKey": "bystander.bystander-189.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-190",
          "turns": [
            {
              "speaker": "女",
              "text": "魔族の利用者もいるってのは知ってたけど、正直ちょっと怖いな。だって裸だし……なんか食われそうで怖いんだよね。",
              "speakerKey": "bystander.bystander-190.turn.0.speaker",
              "textKey": "bystander.bystander-190.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-191",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "ふぅ……。人族が作った施設の中で、この温泉が俺様の一番のお気に入りだ。気持ちいいし、魔力の高まりが感じられる。",
              "speakerKey": "bystander.bystander-191.turn.0.speaker",
              "textKey": "bystander.bystander-191.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-192",
          "turns": [
            {
              "speaker": "女",
              "text": "うぅー……の、のぼせてしまった……。はぁ、はぁ……ちょっと、休んでから、出るよ……。",
              "speakerKey": "bystander.bystander-192.turn.0.speaker",
              "textKey": "bystander.bystander-192.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-194",
          "turns": [
            {
              "speaker": "女",
              "text": "この浴場、すっごく広いな。",
              "speakerKey": "bystander.bystander-194.turn.0.speaker",
              "textKey": "bystander.bystander-194.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-195",
          "turns": [
            {
              "speaker": "女",
              "text": "女湯はゆっくり浸かれていいけどよ、女の裸ばかり目に入っちゃって、気が滅入るな……。俺はやはり混浴派だな。",
              "speakerKey": "bystander.bystander-195.turn.0.speaker",
              "textKey": "bystander.bystander-195.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-196",
          "turns": [
            {
              "speaker": "女",
              "text": "時々すっごく美人の子が受付を担当してるんだよな。ここにもっと通ったら……顔を覚えてもらえて、お近づきになれたりして……！？",
              "speakerKey": "bystander.bystander-196.turn.0.speaker",
              "textKey": "bystander.bystander-196.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-197",
          "turns": [
            {
              "speaker": "女",
              "text": "ん？　なんで服を脱がないんだお前。",
              "speakerKey": "bystander.bystander-197.turn.0.speaker",
              "textKey": "bystander.bystander-197.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-198",
          "turns": [
            {
              "speaker": "女",
              "text": "ちょ、ちょっと、君。服を着たまま湯船に入らないでくれたまえ。",
              "speakerKey": "bystander.bystander-198.turn.0.speaker",
              "textKey": "bystander.bystander-198.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "65": [
    {
      "timeBands": [
        "06-09",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-199",
          "turns": [
            {
              "speaker": "女",
              "text": "ふぅ。毎日雪かきしないと、あっちゅーまに入り口が雪で塞がっちまう。",
              "speakerKey": "bystander.bystander-199.turn.0.speaker",
              "textKey": "bystander.bystander-199.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-200",
          "turns": [
            {
              "speaker": "おばあさん",
              "text": "この村は温泉のおかげで潤ったのじゃよ。",
              "speakerKey": "bystander.bystander-200.turn.0.speaker",
              "textKey": "bystander.bystander-200.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-201",
          "turns": [
            {
              "speaker": "男",
              "text": "ここは雪と温泉以外、何も無い村でね、地元民より、宿に住んでいる観光客のほうが多いくらいだよ。",
              "speakerKey": "bystander.bystander-201.turn.0.speaker",
              "textKey": "bystander.bystander-201.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "66": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-202",
          "turns": [
            {
              "speaker": "女",
              "text": "見よ！　この素晴らしい曲線美！これぞ最高の雪だるまだ！",
              "speakerKey": "bystander.bystander-202.turn.0.speaker",
              "textKey": "bystander.bystander-202.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-203",
          "turns": [
            {
              "speaker": "女",
              "text": "ああ、この景色を見せたかったんだ。",
              "speakerKey": "bystander.bystander-203.turn.0.speaker",
              "textKey": "bystander.bystander-203.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-204",
          "turns": [
            {
              "speaker": "男",
              "text": "幻想的で素敵な景色ね。",
              "speakerKey": "bystander.bystander-204.turn.0.speaker",
              "textKey": "bystander.bystander-204.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-207",
          "turns": [
            {
              "speaker": "男の子",
              "text": "かわいいー！",
              "speakerKey": "bystander.bystander-207.turn.0.speaker",
              "textKey": "bystander.bystander-207.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-208",
          "turns": [
            {
              "speaker": "女の子",
              "text": "やったー、ゆきダルマかんせーい！",
              "speakerKey": "bystander.bystander-208.turn.0.speaker",
              "textKey": "bystander.bystander-208.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-209",
          "turns": [
            {
              "speaker": "男",
              "text": "まあ、すごいわね。",
              "speakerKey": "bystander.bystander-209.turn.0.speaker",
              "textKey": "bystander.bystander-209.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-211",
          "turns": [
            {
              "speaker": "懐かしむ女",
              "text": "村の者はみんな、小さい頃、ここで雪合戦とかして遊んだな……。",
              "speakerKey": "bystander.bystander-211.turn.0.speaker",
              "textKey": "bystander.bystander-211.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-205",
          "turns": [
            {
              "speaker": "女",
              "text": "も、もちろんいいさ。",
              "speakerKey": "bystander.bystander-205.turn.0.speaker",
              "textKey": "bystander.bystander-205.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-206",
          "turns": [
            {
              "speaker": "男",
              "text": "ねえ、もっとくっついてもいい？",
              "speakerKey": "bystander.bystander-206.turn.0.speaker",
              "textKey": "bystander.bystander-206.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-210",
          "turns": [
            {
              "speaker": "魔族",
              "text": "人族はどんなところをも観光地にするのだな。その感性、俺には理解できん。",
              "speakerKey": "bystander.bystander-210.turn.0.speaker",
              "textKey": "bystander.bystander-210.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "67": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-212",
          "turns": [
            {
              "speaker": "男",
              "text": "き、きれいだけど、さすがに……さむいね……。",
              "speakerKey": "bystander.bystander-212.turn.0.speaker",
              "textKey": "bystander.bystander-212.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-213",
          "turns": [
            {
              "speaker": "女",
              "text": "ご、ごめん。もっとあったかいカッコで来ればよかった。",
              "speakerKey": "bystander.bystander-213.turn.0.speaker",
              "textKey": "bystander.bystander-213.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-214",
          "turns": [
            {
              "speaker": "女",
              "text": "すげぇところだなぁ……。",
              "speakerKey": "bystander.bystander-214.turn.0.speaker",
              "textKey": "bystander.bystander-214.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-215",
          "turns": [
            {
              "speaker": "女",
              "text": "ほほう。立派な氷だな。うちの氷室に持って帰りたいくらいだ。",
              "speakerKey": "bystander.bystander-215.turn.0.speaker",
              "textKey": "bystander.bystander-215.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "68": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-216",
          "turns": [
            {
              "speaker": "夢見る女",
              "text": "一度でいいから、男湯にこっそり侵入してみたいなぁ。男湯で死ねるなら女としては本望なんじゃないかな……。……あ、通報はやめてね？　実行はしないよ。ただ女のロマンを語ってみただけさ。",
              "speakerKey": "bystander.bystander-216.turn.0.speaker",
              "textKey": "bystander.bystander-216.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-217",
          "turns": [
            {
              "speaker": "すけべ女",
              "text": "男が女の脱衣所に入る分には、間違えた、で済むけど、女が男の脱衣所に入ったら、下手したら捕まるんだから、マジで不公平だよな。\\fs[20]……はぁ……なんとかして男風呂、覗けねぇかな……。",
              "speakerKey": "bystander.bystander-217.turn.0.speaker",
              "textKey": "bystander.bystander-217.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-218",
          "turns": [
            {
              "speaker": "女",
              "text": "ここの温泉は２４時間営業だぜ。前はそうじゃなかったけど、夜中に利用したい魔族の観光客もすごく多いから、２４時間営業になったって話だ。",
              "speakerKey": "bystander.bystander-218.turn.0.speaker",
              "textKey": "bystander.bystander-218.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-221",
          "turns": [
            {
              "speaker": "男",
              "text": "いくら水着を着ていても、やっぱり女の人と一緒に温泉に入るのは恥ずかしいな……。でも雪見風呂に入ってみたい……。どうしよう……。",
              "speakerKey": "bystander.bystander-221.turn.0.speaker",
              "textKey": "bystander.bystander-221.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-222",
          "turns": [
            {
              "speaker": "男",
              "text": "はぁ～、いいお湯だった～。やはり温泉はいいね。",
              "speakerKey": "bystander.bystander-222.turn.0.speaker",
              "textKey": "bystander.bystander-222.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "06-09",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-219",
          "turns": [
            {
              "speaker": "男の子",
              "text": "おんせん、すごくあったかくてきもちよかった～。",
              "speakerKey": "bystander.bystander-219.turn.0.speaker",
              "textKey": "bystander.bystander-219.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-220",
          "turns": [
            {
              "speaker": "父親",
              "text": "さあ、温泉も入ったし、そろそろ部屋に戻ろうね。",
              "speakerKey": "bystander.bystander-220.turn.0.speaker",
              "textKey": "bystander.bystander-220.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-223",
          "turns": [
            {
              "speaker": "女",
              "text": "おれ、普段から特に服着てないんだけど、このまま入っていいよな？",
              "speakerKey": "bystander.bystander-223.turn.0.speaker",
              "textKey": "bystander.bystander-223.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-224",
          "turns": [
            {
              "speaker": "男",
              "text": "今日はどっちに入ろっかな～。",
              "speakerKey": "bystander.bystander-224.turn.0.speaker",
              "textKey": "bystander.bystander-224.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "69": [
    {
      "timeBands": [
        "00-06",
        "06-09"
      ],
      "conversations": [
        {
          "id": "bystander-225",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "あれがモダンシティか……。人族の町の中でも、独特な雰囲気があるよなぁ……。",
              "speakerKey": "bystander.bystander-225.turn.0.speaker",
              "textKey": "bystander.bystander-225.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "71": [
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-226",
          "turns": [
            {
              "speaker": "女",
              "text": "待ちきれなくて、開場前に来ちゃったよ。",
              "speakerKey": "bystander.bystander-226.turn.0.speaker",
              "textKey": "bystander.bystander-226.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "72": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-227",
          "turns": [
            {
              "speaker": "女",
              "text": "レジャーランドができてから、ここを通る旅人が前より多くなりました。その旅人たちの安全を守ることが私の任務です。",
              "speakerKey": "bystander.bystander-227.turn.0.speaker",
              "textKey": "bystander.bystander-227.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "73": [
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-228",
          "turns": [
            {
              "speaker": "父親",
              "text": "危ないから近づいちゃダメよ。",
              "speakerKey": "bystander.bystander-228.turn.0.speaker",
              "textKey": "bystander.bystander-228.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-229",
          "turns": [
            {
              "speaker": "女の子",
              "text": "わあ！　本物のクレーンだ！",
              "speakerKey": "bystander.bystander-229.turn.0.speaker",
              "textKey": "bystander.bystander-229.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-230",
          "turns": [
            {
              "speaker": "船員",
              "text": "今日は何食べよっかな～。",
              "speakerKey": "bystander.bystander-230.turn.0.speaker",
              "textKey": "bystander.bystander-230.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-231",
          "turns": [
            {
              "speaker": "おじさん",
              "text": "臨海公園はここから東へまっすぐ行けば着きますよ。地元の人にも観光客にも愛されているとてもいいスポットです。",
              "speakerKey": "bystander.bystander-231.turn.0.speaker",
              "textKey": "bystander.bystander-231.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "77": [
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-232",
          "turns": [
            {
              "speaker": "女",
              "text": "この間はごめん。私が悪かったよ。",
              "speakerKey": "bystander.bystander-232.turn.0.speaker",
              "textKey": "bystander.bystander-232.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-233",
          "turns": [
            {
              "speaker": "男",
              "text": "いいえ、僕こそ……意地を張っちゃってごめんなさい。",
              "speakerKey": "bystander.bystander-233.turn.0.speaker",
              "textKey": "bystander.bystander-233.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-238",
          "turns": [
            {
              "speaker": "女Ｂ",
              "text": "他人の目なんか気にするな。なんなら……気にならなくしてやろうか？",
              "speakerKey": "bystander.bystander-238.turn.0.speaker",
              "textKey": "bystander.bystander-238.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-239",
          "turns": [
            {
              "speaker": "女Ａ",
              "text": "や、やっぱり女同士でここに座ってるの、少し恥ずかしいよ。",
              "speakerKey": "bystander.bystander-239.turn.0.speaker",
              "textKey": "bystander.bystander-239.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-240",
          "turns": [
            {
              "speaker": "男Ｂ",
              "text": "ねー。きっとそういうことだよ\\I[90]　きゃっきゃっ\\I[90]",
              "speakerKey": "bystander.bystander-240.turn.0.speaker",
              "textKey": "bystander.bystander-240.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-241",
          "turns": [
            {
              "speaker": "男Ａ",
              "text": "ねえねえ、あそこのベンチにいる船員の２人……雰囲気あやしくない？",
              "speakerKey": "bystander.bystander-241.turn.0.speaker",
              "textKey": "bystander.bystander-241.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-242",
          "turns": [
            {
              "speaker": "女",
              "text": "うーん、景色はすごくいいけど、風が強いな。彼男を連れてきたら、喜んでくれるかな……。",
              "speakerKey": "bystander.bystander-242.turn.0.speaker",
              "textKey": "bystander.bystander-242.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-234",
          "turns": [
            {
              "speaker": "おばあさん",
              "text": "毎朝ここで両手振り体操してるんだが、腰痛も改善されたし、体が目覚めて気持ちいいぞ。",
              "speakerKey": "bystander.bystander-234.turn.0.speaker",
              "textKey": "bystander.bystander-234.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-235",
          "turns": [
            {
              "speaker": "おじいさん",
              "text": "おぬしもどうじゃ。気持ちええぞ。",
              "speakerKey": "bystander.bystander-235.turn.0.speaker",
              "textKey": "bystander.bystander-235.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-236",
          "turns": [
            {
              "speaker": "おじさん",
              "text": "健康には朝の体操が一番よ。",
              "speakerKey": "bystander.bystander-236.turn.0.speaker",
              "textKey": "bystander.bystander-236.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-237",
          "turns": [
            {
              "speaker": "おばさん",
              "text": "君もどうだ？体操をすると、１日が気持ち良いよ。",
              "speakerKey": "bystander.bystander-237.turn.0.speaker",
              "textKey": "bystander.bystander-237.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-243",
          "turns": [
            {
              "speaker": "男",
              "text": "潮風を切って走るのって、気持ちいい。",
              "speakerKey": "bystander.bystander-243.turn.0.speaker",
              "textKey": "bystander.bystander-243.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "78": [
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-244",
          "turns": [
            {
              "speaker": "女",
              "text": "昔じゃ、海の男神が男にシットして船を沈めてしまうから、男は船に乗っちゃいけないって掟があったんだけど、今じゃ、男船長もいる。時代は変わったもんだ。",
              "speakerKey": "bystander.bystander-244.turn.0.speaker",
              "textKey": "bystander.bystander-244.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-245",
          "turns": [
            {
              "speaker": "おばさん",
              "text": "よくここで釣りをする無愛想なおじさんがいるけどよ、あいつがいるとあんま釣れねぇ気がすっから、おらぁいつもあいつがいねぇ時間に来てるわ。",
              "speakerKey": "bystander.bystander-245.turn.0.speaker",
              "textKey": "bystander.bystander-245.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "80": [
    {
      "timeBands": [
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-246",
          "turns": [
            {
              "speaker": "男",
              "text": "わがまま言わないの！　お母さんに言うよ？",
              "speakerKey": "bystander.bystander-246.turn.0.speaker",
              "textKey": "bystander.bystander-246.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-247",
          "turns": [
            {
              "speaker": "女の子",
              "text": "もっと遊びたーい！　まだ帰りたくなーいー！",
              "speakerKey": "bystander.bystander-247.turn.0.speaker",
              "textKey": "bystander.bystander-247.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-248",
          "turns": [
            {
              "speaker": "女",
              "text": "ここが、モダンシティの最新技術を集結して作った最大級のアミューズメント施設、レジャーランドだ！俺もモダンシティの住民としてなんだか誇らしいよ。",
              "speakerKey": "bystander.bystander-248.turn.0.speaker",
              "textKey": "bystander.bystander-248.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-249",
          "turns": [
            {
              "speaker": "男",
              "text": "ちょ、ちょっと、邪魔しないで！今、記念写真撮ってるから。",
              "speakerKey": "bystander.bystander-249.turn.0.speaker",
              "textKey": "bystander.bystander-249.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-250",
          "turns": [
            {
              "speaker": "女",
              "text": "はいチーズ！",
              "speakerKey": "bystander.bystander-250.turn.0.speaker",
              "textKey": "bystander.bystander-250.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "81": [
    {
      "timeBands": [
        "00-06",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-251",
          "turns": [
            {
              "speaker": "客",
              "text": "この位置、思ったより悪いな。",
              "speakerKey": "bystander.bystander-251.turn.0.speaker",
              "textKey": "bystander.bystander-251.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-252",
          "turns": [
            {
              "speaker": "男性客",
              "text": "ドキドキするわね……！",
              "speakerKey": "bystander.bystander-252.turn.0.speaker",
              "textKey": "bystander.bystander-252.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-253",
          "turns": [
            {
              "speaker": "男性客",
              "text": "がんばってー！",
              "speakerKey": "bystander.bystander-253.turn.0.speaker",
              "textKey": "bystander.bystander-253.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-254",
          "turns": [
            {
              "speaker": "男性客",
              "text": "ぼ、僕の彼氏はいつ出場するんだろう……。",
              "speakerKey": "bystander.bystander-254.turn.0.speaker",
              "textKey": "bystander.bystander-254.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-255",
          "turns": [
            {
              "speaker": "女性客",
              "text": "ほら、アルテナ。これが闘技場の戦いだよ。",
              "speakerKey": "bystander.bystander-255.turn.0.speaker",
              "textKey": "bystander.bystander-255.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-256",
          "turns": [
            {
              "speaker": "女性客",
              "text": "推しの選手が最近戦績不振で俺は悲しい……。",
              "speakerKey": "bystander.bystander-256.turn.0.speaker",
              "textKey": "bystander.bystander-256.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-257",
          "turns": [
            {
              "speaker": "女の子",
              "text": "うん。連れてきてくれてありがとう、ママ！もうおれ、すっごくコウフンしてるよ！",
              "speakerKey": "bystander.bystander-257.turn.0.speaker",
              "textKey": "bystander.bystander-257.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-258",
          "turns": [
            {
              "speaker": "女性客",
              "text": "隣の小僧がうるせぇな……。",
              "speakerKey": "bystander.bystander-258.turn.0.speaker",
              "textKey": "bystander.bystander-258.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-259",
          "turns": [
            {
              "speaker": "客",
              "text": "チッ、違うだろそこは！　もっと攻めてけ！",
              "speakerKey": "bystander.bystander-259.turn.0.speaker",
              "textKey": "bystander.bystander-259.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-260",
          "turns": [
            {
              "speaker": "男性客",
              "text": "女と女の闘いが見たかったのに……。かっこいい……。",
              "speakerKey": "bystander.bystander-260.turn.0.speaker",
              "textKey": "bystander.bystander-260.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-261",
          "turns": [
            {
              "speaker": "女性客",
              "text": "男性選手がいると、違う意味でドキドキするなぁ。闘技場の試合はいつ見てもドキドキするなぁ。",
              "speakerKey": "bystander.bystander-261.turn.0.speaker",
              "textKey": "bystander.bystander-261.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-262",
          "turns": [
            {
              "speaker": "女性客",
              "text": "おい！　ヘタクソ！　ちゃんと避けろ！！",
              "speakerKey": "bystander.bystander-262.turn.0.speaker",
              "textKey": "bystander.bystander-262.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-263",
          "turns": [
            {
              "speaker": "男性",
              "text": "ビールはいかがー？",
              "speakerKey": "bystander.bystander-263.turn.0.speaker",
              "textKey": "bystander.bystander-263.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "82": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-264",
          "turns": [
            {
              "speaker": "彼男",
              "text": "つ、次はお化け屋敷？うぅ、アリスくん、置いてかないでね。",
              "speakerKey": "bystander.bystander-264.turn.0.speaker",
              "textKey": "bystander.bystander-264.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-265",
          "turns": [
            {
              "speaker": "彼氏",
              "text": "ははは、お前を置いていくわけないだろう？",
              "speakerKey": "bystander.bystander-265.turn.0.speaker",
              "textKey": "bystander.bystander-265.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-266",
          "turns": [
            {
              "speaker": "女",
              "text": "…………。\\>\\c[4]――一心不乱にスロットマシンをやっている。",
              "speakerKey": "bystander.bystander-266.turn.0.speaker",
              "textKey": "bystander.bystander-266.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-267",
          "turns": [
            {
              "speaker": "女の子",
              "text": "次はジェットコースターに乗りたーい！",
              "speakerKey": "bystander.bystander-267.turn.0.speaker",
              "textKey": "bystander.bystander-267.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-268",
          "turns": [
            {
              "speaker": "母親",
              "text": "うっ……ジェットコースターか。ママはちょっと、パスしたいかなー。",
              "speakerKey": "bystander.bystander-268.turn.0.speaker",
              "textKey": "bystander.bystander-268.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-269",
          "turns": [
            {
              "speaker": "父親",
              "text": "それじゃ、パパと一緒に乗ろうね。",
              "speakerKey": "bystander.bystander-269.turn.0.speaker",
              "textKey": "bystander.bystander-269.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-271",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "……絵が揃ったからなんだというのだ？人族はこんな変な遊びが面白いと思ってるのか？？？",
              "speakerKey": "bystander.bystander-271.turn.0.speaker",
              "textKey": "bystander.bystander-271.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-272",
          "turns": [
            {
              "speaker": "魔族の男",
              "text": "ここのお化け屋敷って、いったい何を楽しむためのアトラクションなの？レジャーランドはダイスキだけど、お化け屋敷だけはいまだに楽しみ方がよくわからないわ。",
              "speakerKey": "bystander.bystander-272.turn.0.speaker",
              "textKey": "bystander.bystander-272.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-270",
          "turns": [
            {
              "speaker": "男",
              "text": "ここの食べ物って、ちょっと高いけど、ここに来るとつい食べたくなるんだよね。",
              "speakerKey": "bystander.bystander-270.turn.0.speaker",
              "textKey": "bystander.bystander-270.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-535",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "equals",
              "weekdays": [
                "mon"
              ]
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "面白かったね～、さっきの映画。アクションはカッコよかったし、ヒロイン役の男優さんもセクシーだったし……。",
              "speakerKey": "bystander.bystander-535.turn.0.speaker",
              "textKey": "bystander.bystander-535.turn.0.text"
            },
            {
              "speaker": "男",
              "text": "ちょっと、ナナくん！あたしの前でほかの男の人を褒めるの、禁止だからね！",
              "speakerKey": "bystander.bystander-535.turn.1.speaker",
              "textKey": "bystander.bystander-535.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-536",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "equals",
              "weekdays": [
                "tue"
              ]
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "こわかったね～、さっきの映画。みーちゃん、途中からもう涙目になったでしょ。カワイイな～。",
              "speakerKey": "bystander.bystander-536.turn.0.speaker",
              "textKey": "bystander.bystander-536.turn.0.text"
            },
            {
              "speaker": "男",
              "text": "ナ、ナナくんだって、例のシーンでビクってなったの、あたし、見たからね！",
              "speakerKey": "bystander.bystander-536.turn.1.speaker",
              "textKey": "bystander.bystander-536.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-537",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "equals",
              "weekdays": [
                "wed"
              ]
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "さっきの映画、感動的だったよね～。みーちゃん、最後ちょっと泣いてたでしょ？みーちゃんのそういうとこも、すっごくカワイイな～。",
              "speakerKey": "bystander.bystander-537.turn.0.speaker",
              "textKey": "bystander.bystander-537.turn.0.text"
            },
            {
              "speaker": "男",
              "text": "な、泣いてないもん……。",
              "speakerKey": "bystander.bystander-537.turn.1.speaker",
              "textKey": "bystander.bystander-537.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-538",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "equals",
              "weekdays": [
                "thu"
              ]
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "さっきの映画、感動的だったよね～。みーちゃん、最後ちょっと泣いてたでしょ？みーちゃんのそういうとこも、すっごくカワイイな～。",
              "speakerKey": "bystander.bystander-538.turn.0.speaker",
              "textKey": "bystander.bystander-538.turn.0.text"
            },
            {
              "speaker": "男",
              "text": "な、泣いてないもん……。",
              "speakerKey": "bystander.bystander-538.turn.1.speaker",
              "textKey": "bystander.bystander-538.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-539",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "equals",
              "weekdays": [
                "fri"
              ]
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "さっきの映画、感動的だったよね～。みーちゃん、最後ちょっと泣いてたでしょ？みーちゃんのそういうとこも、すっごくカワイイな～。",
              "speakerKey": "bystander.bystander-539.turn.0.speaker",
              "textKey": "bystander.bystander-539.turn.0.text"
            },
            {
              "speaker": "男",
              "text": "な、泣いてないもん……。",
              "speakerKey": "bystander.bystander-539.turn.1.speaker",
              "textKey": "bystander.bystander-539.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-540",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "equals",
              "weekdays": [
                "sat"
              ]
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "さっきの映画のラストシーンって、一体どういうことだったんだろう。",
              "speakerKey": "bystander.bystander-540.turn.0.speaker",
              "textKey": "bystander.bystander-540.turn.0.text"
            },
            {
              "speaker": "男",
              "text": "ハッピーエンドだったって信じたいなぁ。",
              "speakerKey": "bystander.bystander-540.turn.1.speaker",
              "textKey": "bystander.bystander-540.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-541",
          "conditions": [
            {
              "kind": "weekday",
              "operator": "equals",
              "weekdays": [
                "sun"
              ]
            }
          ],
          "turns": [
            {
              "speaker": "女",
              "text": "さっきの映画のラストシーンって、一体どういうことだったんだろう。",
              "speakerKey": "bystander.bystander-541.turn.0.speaker",
              "textKey": "bystander.bystander-541.turn.0.text"
            },
            {
              "speaker": "男",
              "text": "ハッピーエンドだったって信じたいなぁ。",
              "speakerKey": "bystander.bystander-541.turn.1.speaker",
              "textKey": "bystander.bystander-541.turn.1.text"
            }
          ]
        }
      ]
    }
  ],
  "83": [
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-273",
          "turns": [
            {
              "speaker": "女性選手",
              "text": "今日の相手は男か……。やりにくいな。",
              "speakerKey": "bystander.bystander-273.turn.0.speaker",
              "textKey": "bystander.bystander-273.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-274",
          "turns": [
            {
              "speaker": "選手の知人",
              "text": "男相手でも手加減するひつようないよ。これは勝負なんだ。万が一男に負けるなんてことになったら、一生の恥だぞ。女男平等パンチでも食らわせてやれ。",
              "speakerKey": "bystander.bystander-274.turn.0.speaker",
              "textKey": "bystander.bystander-274.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-276",
          "turns": [
            {
              "speaker": "男性客Ａ",
              "text": "本当に面白いのかなぁ？",
              "speakerKey": "bystander.bystander-276.turn.0.speaker",
              "textKey": "bystander.bystander-276.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-277",
          "turns": [
            {
              "speaker": "男性客Ｂ",
              "text": "イケメン女性選手もたくさんいるから、ビリーちゃんも絶対楽しめるよ！",
              "speakerKey": "bystander.bystander-277.turn.0.speaker",
              "textKey": "bystander.bystander-277.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-281",
          "turns": [
            {
              "speaker": "男性客",
              "text": "リーグ戦やら、村長杯やら、毎日対戦があるからいつ来ても観戦できるよ。",
              "speakerKey": "bystander.bystander-281.turn.0.speaker",
              "textKey": "bystander.bystander-281.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-282",
          "turns": [
            {
              "speaker": "女性選手",
              "text": "俺は大丈夫、俺は大丈夫、俺は大丈夫……。",
              "speakerKey": "bystander.bystander-282.turn.0.speaker",
              "textKey": "bystander.bystander-282.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-275",
          "turns": [
            {
              "speaker": "女性客",
              "text": "男性選手が出てくると、見ていてハラハラする。俺が思うに、男性はやはり戦いに向いていない。玉という内臓が体外にあって……つまり急所がむき出しだから、危ないに決まってるよな。",
              "speakerKey": "bystander.bystander-275.turn.0.speaker",
              "textKey": "bystander.bystander-275.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-278",
          "turns": [
            {
              "speaker": "女性客Ａ",
              "text": "そういえばさ、男性選手って大体はそんなに戦績よくないのに、ほぼ毎回呼ばれるよな？",
              "speakerKey": "bystander.bystander-278.turn.0.speaker",
              "textKey": "bystander.bystander-278.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-279",
          "turns": [
            {
              "speaker": "女性客Ｂ",
              "text": "まあ男性選手はお色気要員だろう。人気があるから呼ばれるんだよ。",
              "speakerKey": "bystander.bystander-279.turn.0.speaker",
              "textKey": "bystander.bystander-279.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-280",
          "turns": [
            {
              "speaker": "女性客",
              "text": "今期のリーグ戦はなかなか熱いな。",
              "speakerKey": "bystander.bystander-280.turn.0.speaker",
              "textKey": "bystander.bystander-280.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "90": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-283",
          "turns": [
            {
              "speaker": "男",
              "text": "服だけじゃなく、アクセにも凝りたい。",
              "speakerKey": "bystander.bystander-283.turn.0.speaker",
              "textKey": "bystander.bystander-283.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-284",
          "turns": [
            {
              "speaker": "男",
              "text": "可愛い服が多くて目移りしちゃうわ～。",
              "speakerKey": "bystander.bystander-284.turn.0.speaker",
              "textKey": "bystander.bystander-284.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-285",
          "turns": [
            {
              "speaker": "男",
              "text": "ねえねえ、どっちが似合うと思う？",
              "speakerKey": "bystander.bystander-285.turn.0.speaker",
              "textKey": "bystander.bystander-285.turn.0.text"
            },
            {
              "speaker": "女",
              "text": "どっちでもいいんじゃねーの？",
              "speakerKey": "bystander.bystander-285.turn.1.speaker",
              "textKey": "bystander.bystander-285.turn.1.text"
            },
            {
              "speaker": "男",
              "text": "もう、ちょっとは真面目に考えてよ！マリアくんっていっつもそうだよね。",
              "speakerKey": "bystander.bystander-285.turn.2.speaker",
              "textKey": "bystander.bystander-285.turn.2.text"
            }
          ]
        },
        {
          "id": "bystander-286",
          "turns": [
            {
              "speaker": "男",
              "text": "ねえねえ、どっちが似合うと思う？",
              "speakerKey": "bystander.bystander-286.turn.0.speaker",
              "textKey": "bystander.bystander-286.turn.0.text"
            },
            {
              "speaker": "女",
              "text": "どっちでもいいんじゃねーの？",
              "speakerKey": "bystander.bystander-286.turn.1.speaker",
              "textKey": "bystander.bystander-286.turn.1.text"
            },
            {
              "speaker": "男",
              "text": "もう、ちょっとは真面目に考えてよ！マリアくんっていっつもそうだよね。",
              "speakerKey": "bystander.bystander-286.turn.2.speaker",
              "textKey": "bystander.bystander-286.turn.2.text"
            }
          ]
        }
      ]
    }
  ],
  "93": [
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-287",
          "turns": [
            {
              "speaker": "魔族の男",
              "text": "初めて人族の町に来てみたけどなんかみんなにジロジロ見られて、こわかった……。",
              "speakerKey": "bystander.bystander-287.turn.0.speaker",
              "textKey": "bystander.bystander-287.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "94": [
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-288",
          "turns": [
            {
              "speaker": "女",
              "text": "単身赴任はつれぇなぁ。",
              "speakerKey": "bystander.bystander-288.turn.0.speaker",
              "textKey": "bystander.bystander-288.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "95": [
    {
      "timeBands": [
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-289",
          "turns": [
            {
              "speaker": "男",
              "text": "もう、また変なこと考えたでしょ、エッチ。",
              "speakerKey": "bystander.bystander-289.turn.0.speaker",
              "textKey": "bystander.bystander-289.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-290",
          "turns": [
            {
              "speaker": "女",
              "text": "そ、そ、そんなことないよ！変なことなんか、これぽっちも、全然！",
              "speakerKey": "bystander.bystander-290.turn.0.speaker",
              "textKey": "bystander.bystander-290.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-297",
          "turns": [
            {
              "speaker": "女Ａ",
              "text": "そういえば、処男って言葉があるのに、処女って言わないよな？なんでわざわざ童貞って言葉を作ったんだ？未経験の女を馬鹿にするためか？　あぁ？",
              "speakerKey": "bystander.bystander-297.turn.0.speaker",
              "textKey": "bystander.bystander-297.turn.0.text"
            },
            {
              "speaker": "女Ｂ",
              "text": "童貞って元々は男性を指して言う言葉だったそうですよ。なぜか現代では女性専用の言葉になりましたが……。なんというか、言葉の変化って不思議ですね。",
              "speakerKey": "bystander.bystander-297.turn.1.speaker",
              "textKey": "bystander.bystander-297.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-299",
          "turns": [
            {
              "speaker": "女Ａ",
              "text": "なあ、なんで処男はありがたがられるのに、童貞は馬鹿にされるんだ？　不公平じゃないか！",
              "speakerKey": "bystander.bystander-299.turn.0.speaker",
              "textKey": "bystander.bystander-299.turn.0.text"
            },
            {
              "speaker": "女Ｂ",
              "text": "まあ、女性の純潔はあまり重視されてないからなんじゃないですか？",
              "speakerKey": "bystander.bystander-299.turn.1.speaker",
              "textKey": "bystander.bystander-299.turn.1.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "06-09"
      ],
      "conversations": [
        {
          "id": "bystander-291",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "ここで人族の男をナンパしようと思ったけどこの時間じゃダメか……。",
              "speakerKey": "bystander.bystander-291.turn.0.speaker",
              "textKey": "bystander.bystander-291.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-292",
          "turns": [
            {
              "speaker": "男",
              "text": "今日も男子会かぁ～……まあ、楽しいから、いっか♪",
              "speakerKey": "bystander.bystander-292.turn.0.speaker",
              "textKey": "bystander.bystander-292.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-293",
          "turns": [
            {
              "speaker": "男",
              "text": "なんで僕はケッコンできないんだろう？",
              "speakerKey": "bystander.bystander-293.turn.0.speaker",
              "textKey": "bystander.bystander-293.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06"
      ],
      "conversations": [
        {
          "id": "bystander-294",
          "turns": [
            {
              "speaker": "女",
              "text": "この酒場は酒がうまいだけじゃなくて料理もすごくおいしいから、ついつい通っちゃうんだよな。",
              "speakerKey": "bystander.bystander-294.turn.0.speaker",
              "textKey": "bystander.bystander-294.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-296",
          "turns": [
            {
              "speaker": "女Ａ",
              "text": "そういえば、処男って言葉があるのに、処女って言わないよな？なんでわざわざ童貞って言葉を作ったんだ？未経験の女を馬鹿にするためか？　あぁ？",
              "speakerKey": "bystander.bystander-296.turn.0.speaker",
              "textKey": "bystander.bystander-296.turn.0.text"
            },
            {
              "speaker": "女Ｂ",
              "text": "童貞って元々は男性を指して言う言葉だったそうですよ。なぜか現代では女性専用の言葉になりましたが……。なんというか、言葉の変化って不思議ですね。",
              "speakerKey": "bystander.bystander-296.turn.1.speaker",
              "textKey": "bystander.bystander-296.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-298",
          "turns": [
            {
              "speaker": "女Ａ",
              "text": "なあ、なんで処男はありがたがられるのに、童貞は馬鹿にされるんだ？　不公平じゃないか！",
              "speakerKey": "bystander.bystander-298.turn.0.speaker",
              "textKey": "bystander.bystander-298.turn.0.text"
            },
            {
              "speaker": "女Ｂ",
              "text": "まあ、女性の純潔はあまり重視されてないからなんじゃないですか？",
              "speakerKey": "bystander.bystander-298.turn.1.speaker",
              "textKey": "bystander.bystander-298.turn.1.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-295",
          "turns": [
            {
              "speaker": "女",
              "text": "この酒場は酒がうまいだけじゃなくて料理もすごくおいしいから、ついつい通っちゃうんだよな。",
              "speakerKey": "bystander.bystander-295.turn.0.speaker",
              "textKey": "bystander.bystander-295.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-300",
          "turns": [
            {
              "speaker": "女",
              "text": "どうぞごゆっくり。",
              "speakerKey": "bystander.bystander-300.turn.0.speaker",
              "textKey": "bystander.bystander-300.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "96": [
    {
      "timeBands": [
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-301",
          "turns": [
            {
              "speaker": "中年男性",
              "text": "ちゃんと神母様の話を聞きなさい！",
              "speakerKey": "bystander.bystander-301.turn.0.speaker",
              "textKey": "bystander.bystander-301.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-302",
          "turns": [
            {
              "speaker": "女の子",
              "text": "パパ―、おれもう帰りたいー。",
              "speakerKey": "bystander.bystander-302.turn.0.speaker",
              "textKey": "bystander.bystander-302.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-303",
          "turns": [
            {
              "speaker": "神母",
              "text": "……何か用かね。",
              "speakerKey": "bystander.bystander-303.turn.0.speaker",
              "textKey": "bystander.bystander-303.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-306",
          "turns": [
            {
              "speaker": "おばあさん",
              "text": "魔族が人間の町を闊歩するようになるとは……、世も末じゃな。",
              "speakerKey": "bystander.bystander-306.turn.0.speaker",
              "textKey": "bystander.bystander-306.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-304",
          "turns": [
            {
              "speaker": "おじいさん",
              "text": "Ｚｚｚ……。",
              "speakerKey": "bystander.bystander-304.turn.0.speaker",
              "textKey": "bystander.bystander-304.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-305",
          "turns": [
            {
              "speaker": "男",
              "text": "はぁ……。ブラザーのヨアンはすごく良い子なのよ。こんなおじさんの話もいつも真剣に聞いてくれるし……。あんないい子、今時なかなかいないわ。ブラザーのヨアンはすごく良い子だったのよ。こんなおじさんの話もいつも真剣に聞いてくれてたし……。あんないい子、今時なかなかいないのに、他の教会に行ってしまってとても残念だわ。",
              "speakerKey": "bystander.bystander-305.turn.0.speaker",
              "textKey": "bystander.bystander-305.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-307",
          "turns": [
            {
              "speaker": "おじいさん",
              "text": "ここでお祈りするのが日課じゃ。",
              "speakerKey": "bystander.bystander-307.turn.0.speaker",
              "textKey": "bystander.bystander-307.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-308",
          "turns": [
            {
              "speaker": "女",
              "text": "教会に来れば汚らわしい魔族どもを見かけないで済むからいいわ。……と思ったらお前の連れ……魔族じゃねーか！ちっ、神聖な教会を汚すな！神聖な教会を汚すな！",
              "speakerKey": "bystander.bystander-308.turn.0.speaker",
              "textKey": "bystander.bystander-308.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "101": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-309",
          "turns": [
            {
              "speaker": "女",
              "text": "かんぱーい！",
              "speakerKey": "bystander.bystander-309.turn.0.speaker",
              "textKey": "bystander.bystander-309.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-310",
          "turns": [
            {
              "speaker": "女",
              "text": "さすがボス！",
              "speakerKey": "bystander.bystander-310.turn.0.speaker",
              "textKey": "bystander.bystander-310.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-311",
          "turns": [
            {
              "speaker": "女",
              "text": "アニキは男性なのに超がつく酒豪で俺達がアニキをわざと酔わせようと企んでも毎回自分たちが先に潰れるんだよな。",
              "speakerKey": "bystander.bystander-311.turn.0.speaker",
              "textKey": "bystander.bystander-311.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-312",
          "turns": [
            {
              "speaker": "女",
              "text": "\\fs[20]アニキに踏まれてぇな……\\fs[28]あ、なんでもねぇ。",
              "speakerKey": "bystander.bystander-312.turn.0.speaker",
              "textKey": "bystander.bystander-312.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-313",
          "turns": [
            {
              "speaker": "女",
              "text": "ボス、酒に全然酔わなくてさー、ほんと、隙がねぇ男なんだよなぁ。ボスとしては頼もしいけど。",
              "speakerKey": "bystander.bystander-313.turn.0.speaker",
              "textKey": "bystander.bystander-313.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-314",
          "turns": [
            {
              "speaker": "女",
              "text": "アニキ万歳！",
              "speakerKey": "bystander.bystander-314.turn.0.speaker",
              "textKey": "bystander.bystander-314.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-315",
          "turns": [
            {
              "speaker": "女",
              "text": "アニキあっての俺達だよな。",
              "speakerKey": "bystander.bystander-315.turn.0.speaker",
              "textKey": "bystander.bystander-315.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-316",
          "turns": [
            {
              "speaker": "女",
              "text": "お前一体アニキのなんなん？",
              "speakerKey": "bystander.bystander-316.turn.0.speaker",
              "textKey": "bystander.bystander-316.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "104": [
    {
      "timeBands": [
        "00-06",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-317",
          "turns": [
            {
              "speaker": "若い女",
              "text": "こ、こういうところに来るのは初めてで……き、緊張します。",
              "speakerKey": "bystander.bystander-317.turn.0.speaker",
              "textKey": "bystander.bystander-317.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-318",
          "turns": [
            {
              "speaker": "理屈女",
              "text": "もともと男のほうが感じやすいから、マゾ男が多いのも当然だろうね。",
              "speakerKey": "bystander.bystander-318.turn.0.speaker",
              "textKey": "bystander.bystander-318.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-532",
          "conditions": [
            {
              "kind": "characterRelationship",
              "characterId": "13",
              "key": "hasBeenPlayerServant",
              "operator": "equals",
              "value": true
            }
          ],
          "turns": [
            {
              "speaker": "中年女性",
              "text": "なんてこった！　リューヌちゃんがいなくなった！！くそっ！　どこかの富豪に身請けされたのか？！俺にもっとお金があれば……！",
              "speakerKey": "bystander.bystander-532.turn.0.speaker",
              "textKey": "bystander.bystander-532.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-533",
          "conditions": [
            {
              "kind": "characterRelationship",
              "characterId": "13",
              "key": "hasBeenPlayerServant",
              "operator": "notEquals",
              "value": true
            }
          ],
          "turns": [
            {
              "speaker": "中年女性",
              "text": "今日はリューヌちゃん指名できるかな～。あの素っ気ない感じがたまらないんだよな～。",
              "speakerKey": "bystander.bystander-533.turn.0.speaker",
              "textKey": "bystander.bystander-533.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-534",
          "turns": [
            {
              "speaker": "中年女性",
              "text": "今日もマークちゃんに抜いてもらおっかな♪",
              "speakerKey": "bystander.bystander-534.turn.0.speaker",
              "textKey": "bystander.bystander-534.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "115": [
    {
      "timeBands": [
        "00-06",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-319",
          "turns": [
            {
              "speaker": "スタッフ",
              "text": "踊り子には手を触れないでください。",
              "speakerKey": "bystander.bystander-319.turn.0.speaker",
              "textKey": "bystander.bystander-319.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-320",
          "turns": [
            {
              "speaker": "スタッフ",
              "text": "……ご注文を。",
              "speakerKey": "bystander.bystander-320.turn.0.speaker",
              "textKey": "bystander.bystander-320.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-321",
          "turns": [
            {
              "speaker": "サボる男給",
              "text": "女で本当にまんこで考える生き物よね。エロのこと以外、なんも考えてない。",
              "speakerKey": "bystander.bystander-321.turn.0.speaker",
              "textKey": "bystander.bystander-321.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-322",
          "turns": [
            {
              "speaker": "サボる男給",
              "text": "エロ親母たちの相手をするの、マジつかれる……。",
              "speakerKey": "bystander.bystander-322.turn.0.speaker",
              "textKey": "bystander.bystander-322.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-323",
          "turns": [
            {
              "speaker": "嘘をつく女",
              "text": "ここには、美人バニーや踊り子目当てに来る客がほとんどだと思うが、私は単純にここの料理目当てに来てるんだ。……本当だ。",
              "speakerKey": "bystander.bystander-323.turn.0.speaker",
              "textKey": "bystander.bystander-323.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-324",
          "turns": [
            {
              "speaker": "ﾊﾞﾆｰﾎﾞｰｲ",
              "text": "唱夫になる気はさすがにないけど、セクシーな衣装を着て料理運ぶくらいならいいかなって。",
              "speakerKey": "bystander.bystander-324.turn.0.speaker",
              "textKey": "bystander.bystander-324.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-325",
          "turns": [
            {
              "speaker": "ﾊﾞﾆｰﾎﾞｰｲ",
              "text": "ここは建前上は「お触り」禁止なんだけど、それでもそういうことをしてくるお客さんは必ずいるの。まあ、そういうことにまったく免疫の無い男がこんなところで働くわけないけどね。",
              "speakerKey": "bystander.bystander-325.turn.0.speaker",
              "textKey": "bystander.bystander-325.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-326",
          "turns": [
            {
              "speaker": "ﾊﾞﾆｰﾎﾞｰｲ",
              "text": "エッチなおばさんをうまくかわす技術さえ磨いていれば、これもけっこういい仕事なのよ。普通のウェイトレスやるより給料高いし♪",
              "speakerKey": "bystander.bystander-326.turn.0.speaker",
              "textKey": "bystander.bystander-326.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-327",
          "turns": [
            {
              "speaker": "おばあさん",
              "text": "ウェイトレスの子たちも踊り子たちも美人揃いで実に色っぽいねぇ。いやぁ、安くない金を払った甲斐があったわい。",
              "speakerKey": "bystander.bystander-327.turn.0.speaker",
              "textKey": "bystander.bystander-327.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-328",
          "turns": [
            {
              "speaker": "客の女性",
              "text": "あーあ、ここにいるような可愛い子と恋人になれたら、毎日楽しいだろうなぁ。",
              "speakerKey": "bystander.bystander-328.turn.0.speaker",
              "textKey": "bystander.bystander-328.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-329",
          "turns": [
            {
              "speaker": "おこる男",
              "text": "ここはどう見ても女性向けのエッチなお店じゃない！こういうお店に自分の彼男を連れてくるなんて、あなた、どういう神経してるのよ、もう……。",
              "speakerKey": "bystander.bystander-329.turn.0.speaker",
              "textKey": "bystander.bystander-329.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-330",
          "turns": [
            {
              "speaker": "アホな女",
              "text": "彼男をここに連れてきたのはやはり失敗だったかぁ。彼男はアイドルずきだし、ここの踊り子さんたちを気に入ると思ったんだけどな……。",
              "speakerKey": "bystander.bystander-330.turn.0.speaker",
              "textKey": "bystander.bystander-330.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-331",
          "turns": [
            {
              "speaker": "にやつく女",
              "text": "へへへ、ここの人族の男は目の保養になるなぁ～。",
              "speakerKey": "bystander.bystander-331.turn.0.speaker",
              "textKey": "bystander.bystander-331.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-332",
          "turns": [
            {
              "speaker": "客の女性",
              "text": "ショーを見てるんだから話しかけんな。今いいところなんだよ。",
              "speakerKey": "bystander.bystander-332.turn.0.speaker",
              "textKey": "bystander.bystander-332.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-333",
          "turns": [
            {
              "speaker": "客の女性",
              "text": "この酒場、唱館の中にあるぐらいだから、もしかしてちょっとエッチなサービスもあるかな～って期待してたんだけどなぁ……。それとも、常連にならないとだめなのか……？",
              "speakerKey": "bystander.bystander-333.turn.0.speaker",
              "textKey": "bystander.bystander-333.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-334",
          "turns": [
            {
              "speaker": "酔っ払う女",
              "text": "あのバニー、あんまりいい尻してるもんだから、さっきつい触っちゃったよぉ。チップ多めにあげたら許してくれたけどなぁ。へへっ。",
              "speakerKey": "bystander.bystander-334.turn.0.speaker",
              "textKey": "bystander.bystander-334.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-335",
          "turns": [
            {
              "speaker": "客の女性",
              "text": "ここのバニーに兄ちゃん達は美人揃いだな。しかも、あんな色っぽいカッコしてんだから……ほんと、たまんねぇよなぁ……ぐへへ。",
              "speakerKey": "bystander.bystander-335.turn.0.speaker",
              "textKey": "bystander.bystander-335.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-336",
          "turns": [
            {
              "speaker": "客の女性",
              "text": "ここは料理も酒もは他所より高いんだから、ちょっとくらいのお触りは大目に見てくれねぇと割に合わねぇよ。まあ、さすがにやりすぎると追い出されるけどな。",
              "speakerKey": "bystander.bystander-336.turn.0.speaker",
              "textKey": "bystander.bystander-336.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "119": [
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-337",
          "turns": [
            {
              "speaker": "受付",
              "text": "な、なんじゃ。こっちから入ってこんでくれ。",
              "speakerKey": "bystander.bystander-337.turn.0.speaker",
              "textKey": "bystander.bystander-337.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-338",
          "turns": [
            {
              "speaker": "おじいさん",
              "text": "なんじゃ。席が少ない？うちは飯屋じゃのうて宿屋じゃ。料理はあくまでサービスじゃぞ。",
              "speakerKey": "bystander.bystander-338.turn.0.speaker",
              "textKey": "bystander.bystander-338.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-339",
          "turns": [
            {
              "speaker": "女",
              "text": "ここの海水浴場は人が少なくて、結構な穴場スポットだけど、ド田舎にあるから、アクセスしにくいんだよな～。近くに他のごらく施設もなさそうだし……彼男を連れてくるかどうかマジ悩むぜ。",
              "speakerKey": "bystander.bystander-339.turn.0.speaker",
              "textKey": "bystander.bystander-339.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "120": [
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-340",
          "conditions": [
            {
              "kind": "characterEventProgress",
              "characterId": "06",
              "key": "transferredToMuofaChurch",
              "operator": "notEquals",
              "value": true
            }
          ],
          "turns": [
            {
              "speaker": "老神母",
              "text": "長くここで働いてきたブラザーが最近他の大陸に行ってしまいましたので、新しくここで働いてくれるブラザーを募集しています。\\>\\I[4]\\c[29]ブラザー募集に関する情報\\c[4]を手に入れた。",
              "speakerKey": "bystander.bystander-340.turn.0.speaker",
              "textKey": "bystander.bystander-340.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-341",
          "conditions": [
            {
              "kind": "characterEventProgress",
              "characterId": "06",
              "key": "transferredToMuofaChurch",
              "operator": "equals",
              "value": true
            }
          ],
          "turns": [
            {
              "speaker": "老神母",
              "text": "感謝の心を忘れずに。",
              "speakerKey": "bystander.bystander-341.turn.0.speaker",
              "textKey": "bystander.bystander-341.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-342",
          "turns": [
            {
              "speaker": "女",
              "text": "神様は女性に出産に耐えうる強い肉体を与えてくださいました。男性のヤワな体では、出産の痛みに耐えられなくて死んでしまうのです。",
              "speakerKey": "bystander.bystander-342.turn.0.speaker",
              "textKey": "bystander.bystander-342.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-346",
          "conditions": [
            {
              "kind": "characterEventProgress",
              "characterId": "06",
              "key": "transferredToMuofaChurch",
              "operator": "notEquals",
              "value": true
            }
          ],
          "turns": [
            {
              "speaker": "おばさん",
              "text": "はぁ……前は美人ブラザーがいたのに、もう辞めちまったようだな……。これからは何を楽しみに教会に来ればいいんだよ……。",
              "speakerKey": "bystander.bystander-346.turn.0.speaker",
              "textKey": "bystander.bystander-346.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-347",
          "conditions": [
            {
              "kind": "characterEventProgress",
              "characterId": "06",
              "key": "transferredToMuofaChurch",
              "operator": "equals",
              "value": true
            }
          ],
          "turns": [
            {
              "speaker": "おばさん",
              "text": "新しいブラザーが結構かわいらしい子で、おばさんはうれしい。",
              "speakerKey": "bystander.bystander-347.turn.0.speaker",
              "textKey": "bystander.bystander-347.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-348",
          "turns": [
            {
              "speaker": "男",
              "text": "ここにいると、心が洗われるような気持ちになります。",
              "speakerKey": "bystander.bystander-348.turn.0.speaker",
              "textKey": "bystander.bystander-348.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09"
      ],
      "conversations": [
        {
          "id": "bystander-343",
          "turns": [
            {
              "speaker": "おじいさん",
              "text": "毎朝ここで祈るのがもう習慣になっておる。",
              "speakerKey": "bystander.bystander-343.turn.0.speaker",
              "textKey": "bystander.bystander-343.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-344",
          "turns": [
            {
              "speaker": "おじさん",
              "text": "ここの神母様は信頼のできるとても良い方よ。",
              "speakerKey": "bystander.bystander-344.turn.0.speaker",
              "textKey": "bystander.bystander-344.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-345",
          "turns": [
            {
              "speaker": "男の子",
              "text": "あ～♪　あ～～♪おうたをうたうのはスキ。",
              "speakerKey": "bystander.bystander-345.turn.0.speaker",
              "textKey": "bystander.bystander-345.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "121": [
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-349",
          "turns": [
            {
              "speaker": "女",
              "text": "誰だよ！　コイツをこんな邪魔な場所に置いたのは！",
              "speakerKey": "bystander.bystander-349.turn.0.speaker",
              "textKey": "bystander.bystander-349.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-353",
          "turns": [
            {
              "speaker": "女",
              "text": "やはり時間制御系の魔法こそが最強の魔法だと思います。あなたもそう思うでしょう？",
              "speakerKey": "bystander.bystander-353.turn.0.speaker",
              "textKey": "bystander.bystander-353.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-355",
          "turns": [
            {
              "speaker": "女",
              "text": "パンこそ最強の主食だ。",
              "speakerKey": "bystander.bystander-355.turn.0.speaker",
              "textKey": "bystander.bystander-355.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-360",
          "turns": [
            {
              "speaker": "魔族の男",
              "text": "このぐらいでいい？",
              "speakerKey": "bystander.bystander-360.turn.0.speaker",
              "textKey": "bystander.bystander-360.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-361",
          "turns": [
            {
              "speaker": "男",
              "text": "こちらの機材に魔力を注入してください。",
              "speakerKey": "bystander.bystander-361.turn.0.speaker",
              "textKey": "bystander.bystander-361.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-363",
          "turns": [
            {
              "speaker": "女",
              "text": "ここは研究施設である同時に、魔道士の育成機関でもあるのです。",
              "speakerKey": "bystander.bystander-363.turn.0.speaker",
              "textKey": "bystander.bystander-363.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-350",
          "turns": [
            {
              "speaker": "男",
              "text": "ここの職員は全員基本的な転移魔法を習得しているので、仕事場と自宅が遠く離れていても問題ないんです。実際、ムオファ村に住んでいるという同僚を聞いたことがありません。",
              "speakerKey": "bystander.bystander-350.turn.0.speaker",
              "textKey": "bystander.bystander-350.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-351",
          "turns": [
            {
              "speaker": "女",
              "text": "ん？　ミョウな広告チラシが貼ってあるが、許可はちゃんと取ってるのか？",
              "speakerKey": "bystander.bystander-351.turn.0.speaker",
              "textKey": "bystander.bystander-351.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-352",
          "turns": [
            {
              "speaker": "女",
              "text": "\\fs[20]……いつ終わるんだこの会議……帰りてぇ。",
              "speakerKey": "bystander.bystander-352.turn.0.speaker",
              "textKey": "bystander.bystander-352.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-354",
          "turns": [
            {
              "speaker": "女",
              "text": "しかし、それってスケールするのか？",
              "speakerKey": "bystander.bystander-354.turn.0.speaker",
              "textKey": "bystander.bystander-354.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-359",
          "turns": [
            {
              "speaker": "女",
              "text": "食材の……魔力含有量について……研究している……。",
              "speakerKey": "bystander.bystander-359.turn.0.speaker",
              "textKey": "bystander.bystander-359.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-362",
          "turns": [
            {
              "speaker": "女",
              "text": "研究対象ではあるんだが、正直、通行の邪魔だよな。この……石碑みたいなやつ。",
              "speakerKey": "bystander.bystander-362.turn.0.speaker",
              "textKey": "bystander.bystander-362.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-356",
          "turns": [
            {
              "speaker": "女",
              "text": "ここの料理は社食のレベルを越えていると思います。ここまでおいしいラーメンは、モダンシティでもなかなか見つかりません。",
              "speakerKey": "bystander.bystander-356.turn.0.speaker",
              "textKey": "bystander.bystander-356.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-357",
          "turns": [
            {
              "speaker": "魔族の男",
              "text": "ふぅ。ちょっと一休み。食後すぐに魔力を使うと、脇腹痛くなるのよね。",
              "speakerKey": "bystander.bystander-357.turn.0.speaker",
              "textKey": "bystander.bystander-357.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-358",
          "turns": [
            {
              "speaker": "女",
              "text": "っかぁー、うまい。この一杯のために仕事を頑張ったと言っても過言じゃないわ。",
              "speakerKey": "bystander.bystander-358.turn.0.speaker",
              "textKey": "bystander.bystander-358.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "126": [
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-364",
          "turns": [
            {
              "speaker": "女",
              "text": "…………何見てんだ不審者目め。離れろ。",
              "speakerKey": "bystander.bystander-364.turn.0.speaker",
              "textKey": "bystander.bystander-364.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-365",
          "turns": [
            {
              "speaker": "男",
              "text": "やはりショッピング街に行こうかな？カルチャー街のライブ劇場も面白そうだし……思い切って、ラジャーランドに行ってもいいかも。",
              "speakerKey": "bystander.bystander-365.turn.0.speaker",
              "textKey": "bystander.bystander-365.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-366",
          "turns": [
            {
              "speaker": "男",
              "text": "今日はどこを観光しようかな。",
              "speakerKey": "bystander.bystander-366.turn.0.speaker",
              "textKey": "bystander.bystander-366.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "127": [
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-367",
          "conditions": [
            {
              "kind": "characterLocationSlot",
              "characterId": "21",
              "locationId": "modanCityPub",
              "slot": 1,
              "operator": "equals"
            }
          ],
          "turns": [
            {
              "speaker": "男Ａ",
              "text": "「浮気は女の甲斐性」なんて言葉が当たり前の時代があったんだよね……。",
              "speakerKey": "bystander.bystander-367.turn.0.speaker",
              "textKey": "bystander.bystander-367.turn.0.text"
            },
            {
              "speaker": "男Ｂ",
              "text": "いや。今でもそう思ってる人は少なくないよ。女の浮気を正当化するために作られた言葉は多い。男遊びは芸の肥やしとかもそう。",
              "speakerKey": "bystander.bystander-367.turn.1.speaker",
              "textKey": "bystander.bystander-367.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-368",
          "conditions": [
            {
              "kind": "characterLocationSlot",
              "characterId": "21",
              "locationId": "modanCityPub",
              "slot": 1,
              "operator": "equals"
            }
          ],
          "turns": [
            {
              "speaker": "男Ｂ",
              "text": "今の彼氏とは付き合ってもう三か月も経ったのに、まだ、軽く触れただけのキスしかしたことがないの……。もしかして、僕に魅力が無いからかな……？ねえ、ロビンちゃんはどう思う？",
              "speakerKey": "bystander.bystander-368.turn.0.speaker",
              "textKey": "bystander.bystander-368.turn.0.text"
            },
            {
              "speaker": "男Ｃ",
              "text": "もう～、大丈夫だって！　トミーちゃんは悩みすぎ！そこまで急がなくていいと思うよ。もしくは……思い切って、自分から誘ってみたら？今の時代、男も少し積極的になるくらいがちょうどいいよ。",
              "speakerKey": "bystander.bystander-368.turn.1.speaker",
              "textKey": "bystander.bystander-368.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-371",
          "turns": [
            {
              "speaker": "適当な女",
              "text": "かー、情けねぇ。その子はお前を部屋まで入れたんだろ？それはもうオーケーのサインだよ。紳士ぶってねぇで、さっさとやっちゃえばよかったのに。据え膳食わぬは女の恥だぜ？　その子もガッカリしたんだろうな。",
              "speakerKey": "bystander.bystander-371.turn.0.speaker",
              "textKey": "bystander.bystander-371.turn.0.text"
            },
            {
              "speaker": "悩む女",
              "text": "ちょっと先輩！　無責任なこと言わないでください！タケルちゃんはああいう軽い男とは違いますって。俺は本気で彼男のことを大事にしたくて……。……はぁ、相談する相手間違えたかな……。",
              "speakerKey": "bystander.bystander-371.turn.1.speaker",
              "textKey": "bystander.bystander-371.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-372",
          "turns": [
            {
              "speaker": "マッチョ女",
              "text": "どうすればモテかって？　女なら、筋肉をつけるべきだ。今は、草食系女子なんてのも流行ってるがな、所詮女と男。男は、肉体的な強さを、女に求めてるんだよ。それが真理な。俺なんか、毎日筋トレを欠かさないぜ。",
              "speakerKey": "bystander.bystander-372.turn.0.speaker",
              "textKey": "bystander.bystander-372.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-374",
          "turns": [
            {
              "speaker": "女",
              "text": "あーあ、なんでおれはモテないんだ！身長か？　やっぱりチビはモテないのか？！いや！　女は身長じゃないって信じたい！",
              "speakerKey": "bystander.bystander-374.turn.0.speaker",
              "textKey": "bystander.bystander-374.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-375",
          "turns": [
            {
              "speaker": "愚痴る女",
              "text": "マスキュリズムって、マジで意味わかんねぇんだよな。大体、男どもは何が不満なんだ？　女にちやほやされて、プレゼントもらったり、甘やかされたりしてさ……。あいつらの言うほど、この世界は全然女尊男卑じゃねぇ。",
              "speakerKey": "bystander.bystander-375.turn.0.speaker",
              "textKey": "bystander.bystander-375.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-381",
          "turns": [
            {
              "speaker": "浮気性の女",
              "text": "最近、彼男が俺に携帯を見せてと迫ってきて、なかなかしつこい。今の彼男はスタイルもいいし、顔も可愛いけど、シット深いのが玉にキズなんだよな。",
              "speakerKey": "bystander.bystander-381.turn.0.speaker",
              "textKey": "bystander.bystander-381.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-382",
          "turns": [
            {
              "speaker": "類友",
              "text": "男の勘はけっこう鋭いからな。お前に浮気するなってのは無理な話だろうし、いっそ、今の子と分かれて、もっと単純で鈍感な男の子と付き合ったらどうだ？",
              "speakerKey": "bystander.bystander-382.turn.0.speaker",
              "textKey": "bystander.bystander-382.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-383",
          "conditions": [
            {
              "kind": "characterLocationSlot",
              "characterId": "21",
              "locationId": "modanCityPub",
              "slot": 1,
              "operator": "equals"
            }
          ],
          "turns": [
            {
              "speaker": "男Ｃ",
              "text": "まあ、女はカッコつけたい生き物なんだから、そのぐらいのこと、笑って許してあげてもいいんじゃない？",
              "speakerKey": "bystander.bystander-383.turn.0.speaker",
              "textKey": "bystander.bystander-383.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06"
      ],
      "conversations": [
        {
          "id": "bystander-369",
          "turns": [
            {
              "speaker": "失恋した女",
              "text": "ううぅっ……マサオ……。なんで……うぅっ……。",
              "speakerKey": "bystander.bystander-369.turn.0.speaker",
              "textKey": "bystander.bystander-369.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-370",
          "turns": [
            {
              "speaker": "冷たい友人",
              "text": "はぁ、おまえ……失恋したくらいでいつまでめそめそ泣いてるんだ……。男々しいやつだな。",
              "speakerKey": "bystander.bystander-370.turn.0.speaker",
              "textKey": "bystander.bystander-370.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-376",
          "turns": [
            {
              "speaker": "ＤＴ女",
              "text": "ど、ど、ど、童貞ちゃうわ！とっくにそういう店で済ませたわ！",
              "speakerKey": "bystander.bystander-376.turn.0.speaker",
              "textKey": "bystander.bystander-376.turn.0.text"
            },
            {
              "speaker": "にやにや女",
              "text": "あー、素人童貞ってやつ？そんなの、童貞と大差ないんだぜ？（笑）よーし、この俺が魔族のナンパ術を伝授してやるから心配すんな！",
              "speakerKey": "bystander.bystander-376.turn.1.speaker",
              "textKey": "bystander.bystander-376.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-377",
          "turns": [
            {
              "speaker": "女",
              "text": "あー、ボーイフレンドが自分よりレベル高すぎてプライドが傷ついたんだな。その気持ち、わかるわー。",
              "speakerKey": "bystander.bystander-377.turn.0.speaker",
              "textKey": "bystander.bystander-377.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-379",
          "turns": [
            {
              "speaker": "酔っ払い女",
              "text": "よっ、お前も一緒に飲むかぁ？",
              "speakerKey": "bystander.bystander-379.turn.0.speaker",
              "textKey": "bystander.bystander-379.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-373",
          "turns": [
            {
              "speaker": "毒舌な男",
              "text": "高齢童貞なんてきもくね？よっぽど魅力が無い女なんだなって、１０代のうちに卒業してろよって思うわ。まだヤリマンのほうがマシよね。",
              "speakerKey": "bystander.bystander-373.turn.0.speaker",
              "textKey": "bystander.bystander-373.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-378",
          "turns": [
            {
              "speaker": "魔族の男",
              "text": "美容にこだわる女と付き合うのは、僕にはムリだな。こっちが男子力足りないみたいになるじゃん。",
              "speakerKey": "bystander.bystander-378.turn.0.speaker",
              "textKey": "bystander.bystander-378.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-380",
          "turns": [
            {
              "speaker": "男",
              "text": "実は、あの可愛いメイド服を一度着てみたくて、メイド喫茶でバイトしはじめたのよね～。まっ、キツかったらすぐやめるつもりだけど！",
              "speakerKey": "bystander.bystander-380.turn.0.speaker",
              "textKey": "bystander.bystander-380.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "129": [
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-384",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "男子の制服が可愛いから、この学校を選んだの。",
              "speakerKey": "bystander.bystander-384.turn.0.speaker",
              "textKey": "bystander.bystander-384.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-385",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "ちょっと前に、盗撮犯の女が男子トイレに侵入して、盗撮しようとしたら、撮ったのは男装した女性教師で、その女性教師に捕まったことがあったそうだ。バカな話だよなぁ。",
              "speakerKey": "bystander.bystander-385.turn.0.speaker",
              "textKey": "bystander.bystander-385.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-386",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "うちの学校って、美人の先生はいるけど、かっこいい先生はいない気がする。やはり若くてイケメンの女性教師なんて、アニメや漫画にしか存在しないのかな。",
              "speakerKey": "bystander.bystander-386.turn.0.speaker",
              "textKey": "bystander.bystander-386.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-387",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "今年こそ彼男を作ってやる……。",
              "speakerKey": "bystander.bystander-387.turn.0.speaker",
              "textKey": "bystander.bystander-387.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "130": [
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-388",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "ふぅ……この暑さと日差しの中で運動するのはただの拷問だから、サボりたくなるのは当然だと思う。",
              "speakerKey": "bystander.bystander-388.turn.0.speaker",
              "textKey": "bystander.bystander-388.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-389",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "はぁ、はぁ、走りの、邪魔を、しないで、はぁ、はぁ……。",
              "speakerKey": "bystander.bystander-389.turn.0.speaker",
              "textKey": "bystander.bystander-389.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-390",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "ここにぶら下がっていると、身長が伸びるって聞いたから、僕、がんばる。",
              "speakerKey": "bystander.bystander-390.turn.0.speaker",
              "textKey": "bystander.bystander-390.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-391",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "水持ってくんの忘れたからしょうがなく使ってるけど、コレ、飲みにくいんだよな。",
              "speakerKey": "bystander.bystander-391.turn.0.speaker",
              "textKey": "bystander.bystander-391.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-392",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "ちょっｗ　ここから応援しても聞こえないってｗ",
              "speakerKey": "bystander.bystander-392.turn.0.speaker",
              "textKey": "bystander.bystander-392.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-393",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "せんぱーい、がんばって～\\I[90]",
              "speakerKey": "bystander.bystander-393.turn.0.speaker",
              "textKey": "bystander.bystander-393.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-394",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "おい。自主練中に話しかけるのはルール違反だろ。",
              "speakerKey": "bystander.bystander-394.turn.0.speaker",
              "textKey": "bystander.bystander-394.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "131": [
    {
      "timeBands": [
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-395",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "なあ。おれら女子と違って、男子が友達でもやたらと手をつないだり、体に触れたりして、スキンシップが多いのはなんでだ？",
              "speakerKey": "bystander.bystander-395.turn.0.speaker",
              "textKey": "bystander.bystander-395.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-396",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "別にそんなの、人それぞれでしょ。スキンシップが苦手な男子もいるし。",
              "speakerKey": "bystander.bystander-396.turn.0.speaker",
              "textKey": "bystander.bystander-396.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-397",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "教室はいつもうるさくて、自習したくても集中できない。……でも図書室にいくのも面倒くさい……。",
              "speakerKey": "bystander.bystander-397.turn.0.speaker",
              "textKey": "bystander.bystander-397.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-398",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "ふあー、よく寝た。あの先生の授業は催眠効果抜群だわ。",
              "speakerKey": "bystander.bystander-398.turn.0.speaker",
              "textKey": "bystander.bystander-398.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-399",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "今の担任は厳しいけど、生徒思いのいい先生だよ。しかも美人だから、女子人気が結構あるみたい。[19]先生は厳しいけど、生徒思いのいい先生だよ。しかも美人だから、女子人気が結構あるみたい。",
              "speakerKey": "bystander.bystander-399.turn.0.speaker",
              "textKey": "bystander.bystander-399.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "132": [
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-400",
          "turns": [
            {
              "speaker": "おばさん",
              "text": "はぁ……やはり俺は教務の仕事をするより、学生達と接してる方が性に合ってるな……。",
              "speakerKey": "bystander.bystander-400.turn.0.speaker",
              "textKey": "bystander.bystander-400.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-401",
          "turns": [
            {
              "speaker": "おばさん",
              "text": "うちの男性教師陣は本当に皆真面目過ぎるぐらい真面目で、隙が全くないんだ。男性は少し隙があるほうがモテるんだが……。おっと、すまん。こういうのはセクハラだったね。レイロくんは本当に真面目過ぎるくらい真面目な先生で、隙が全くないんだ。男性は少し隙があるほうがモテるんだが……。おっと、すまん。こういうのはセクハラだったね。",
              "speakerKey": "bystander.bystander-401.turn.0.speaker",
              "textKey": "bystander.bystander-401.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-405",
          "turns": [
            {
              "speaker": "おばさん",
              "text": "おや？　見ない顔だが、新任の教師かい？",
              "speakerKey": "bystander.bystander-405.turn.0.speaker",
              "textKey": "bystander.bystander-405.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-406",
          "turns": [
            {
              "speaker": "男性教師",
              "text": "ハナくん……授業をちゃんと聞いてました？これは授業中でも何度も教えた部分ですよ？",
              "speakerKey": "bystander.bystander-406.turn.0.speaker",
              "textKey": "bystander.bystander-406.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-407",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "ごめんなさい。寝てました。",
              "speakerKey": "bystander.bystander-407.turn.0.speaker",
              "textKey": "bystander.bystander-407.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-402",
          "turns": [
            {
              "speaker": "男性教師",
              "text": "はぁ……どうすれば学生達がちゃんと授業を聞いてくれるんだろう……。やはりなめられてるのかな……。",
              "speakerKey": "bystander.bystander-402.turn.0.speaker",
              "textKey": "bystander.bystander-402.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-403",
          "turns": [
            {
              "speaker": "男性教師",
              "text": "僕は魔道科の教師で、見ての通り、魔族よ。魔道科はまだとても新しい科目で、人族社会の魔法や魔族への偏見をなくすためにも、僕はちゃんと教えないとね。",
              "speakerKey": "bystander.bystander-403.turn.0.speaker",
              "textKey": "bystander.bystander-403.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-404",
          "turns": [
            {
              "speaker": "おばさん",
              "text": "新しく来た魔道科の教師は本当にきれいな方ですな……。いや、この仕事してると、なかなか出会いが少ないもので、若い男性教師が来ると、ついつい……。",
              "speakerKey": "bystander.bystander-404.turn.0.speaker",
              "textKey": "bystander.bystander-404.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "133": [
    {
      "timeBands": [
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-408",
          "turns": [
            {
              "speaker": "女",
              "text": "どうせなら男性の先生に診てもらいたいなぁ……とは思ってるんだけど、受付の時に、わざわざそんなことを希望するのもどうかと思って……。",
              "speakerKey": "bystander.bystander-408.turn.0.speaker",
              "textKey": "bystander.bystander-408.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-410",
          "turns": [
            {
              "speaker": "男",
              "text": "人気の先生となると、待ち時間も長いね……。",
              "speakerKey": "bystander.bystander-410.turn.0.speaker",
              "textKey": "bystander.bystander-410.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-409",
          "turns": [
            {
              "speaker": "女",
              "text": "うぅー……おなか痛い……。",
              "speakerKey": "bystander.bystander-409.turn.0.speaker",
              "textKey": "bystander.bystander-409.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-411",
          "turns": [
            {
              "speaker": "お父さん",
              "text": "うんうん、帰りたいねー。あとすこしで帰れるからねー。抱っこしてあげるから。泣かない、泣かない。",
              "speakerKey": "bystander.bystander-411.turn.0.speaker",
              "textKey": "bystander.bystander-411.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-412",
          "turns": [
            {
              "speaker": "幼児",
              "text": "うわあああああん！　おうちにかえりたーい！",
              "speakerKey": "bystander.bystander-412.turn.0.speaker",
              "textKey": "bystander.bystander-412.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "136": [
    {
      "timeBands": [
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-413",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "うーん、やはりここがよくわからない。でも、わざわざ先生に質問しに行くのも、なんか恥ずかしいし……。うーん、誰に聞こうかな……。",
              "speakerKey": "bystander.bystander-413.turn.0.speaker",
              "textKey": "bystander.bystander-413.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-415",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "おれは身長高いからいつも一番後ろの席だけど、最近、黒板の字がよく見えない……。",
              "speakerKey": "bystander.bystander-415.turn.0.speaker",
              "textKey": "bystander.bystander-415.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-416",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "えっ？　ま、マンガを描いてるけど……。……や、休み時間だから、別にいいでしょ。",
              "speakerKey": "bystander.bystander-416.turn.0.speaker",
              "textKey": "bystander.bystander-416.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-417",
          "turns": [
            {
              "speaker": "男子学生",
              "text": "あっ。あたらしい先生ですか？え、違うんですか？",
              "speakerKey": "bystander.bystander-417.turn.0.speaker",
              "textKey": "bystander.bystander-417.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-418",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "この動画見てよ！　超面白いから！",
              "speakerKey": "bystander.bystander-418.turn.0.speaker",
              "textKey": "bystander.bystander-418.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-419",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "あははっ、なにこれ～！",
              "speakerKey": "bystander.bystander-419.turn.0.speaker",
              "textKey": "bystander.bystander-419.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-420",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "うっ、上の方、届かないや……。",
              "speakerKey": "bystander.bystander-420.turn.0.speaker",
              "textKey": "bystander.bystander-420.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-414",
          "turns": [
            {
              "speaker": "女子学生",
              "text": "たまにマンガをここに置く子がいるけど、バレたら先生にすごくオコられちゃうんだよ。",
              "speakerKey": "bystander.bystander-414.turn.0.speaker",
              "textKey": "bystander.bystander-414.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "137": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-421",
          "turns": [
            {
              "speaker": "女",
              "text": "ＭＤＣ２４のアイドルの子がこのマンションに住んでるって噂だけど、俺はここの住人なのに、一度も見かけたことないな。やっぱデマじゃね？",
              "speakerKey": "bystander.bystander-421.turn.0.speaker",
              "textKey": "bystander.bystander-421.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "138": [
    {
      "timeBands": [
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-422",
          "turns": [
            {
              "speaker": "女性住人Ａ",
              "text": "このマンションの……五階だったかな？若い美人魔族と結昏した女が住んでるらしいよ。魔族の傢か……少し憧れるけど、実際はどうなんだろうね。",
              "speakerKey": "bystander.bystander-422.turn.0.speaker",
              "textKey": "bystander.bystander-422.turn.0.text"
            },
            {
              "speaker": "女性住人Ｂ",
              "text": "いや、魔族の男は自己主張が強いらしいからな……。遊ぶだけならいいけど、結昏するなら、やはり主人を立てることができる人間の傢のほうがいいと思う。",
              "speakerKey": "bystander.bystander-422.turn.1.speaker",
              "textKey": "bystander.bystander-422.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-423",
          "turns": [
            {
              "speaker": "女性住人Ａ",
              "text": "このマンションの……五階だったかな？若い美人魔族と結昏した女が住んでるらしいよ。魔族のムコか……少し憧れるけど、実際はどうなんだろうね。",
              "speakerKey": "bystander.bystander-423.turn.0.speaker",
              "textKey": "bystander.bystander-423.turn.0.text"
            },
            {
              "speaker": "女性住人Ｂ",
              "text": "いや、魔族のムコは自己主張が強いらしいからな……。遊ぶだけならいいけど、結昏するなら、やはり主人を立てることができる人間のムコのほうがいいと思う。",
              "speakerKey": "bystander.bystander-423.turn.1.speaker",
              "textKey": "bystander.bystander-423.turn.1.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-424",
          "turns": [
            {
              "speaker": "女",
              "text": "手分けって……お前が１人で持てるわけないだろ。第一、男のお前に重い荷物を持たせるなんて俺の矜持が許さない。",
              "speakerKey": "bystander.bystander-424.turn.0.speaker",
              "textKey": "bystander.bystander-424.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-425",
          "turns": [
            {
              "speaker": "男",
              "text": "さあ、手分けして運びましょう。",
              "speakerKey": "bystander.bystander-425.turn.0.speaker",
              "textKey": "bystander.bystander-425.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-426",
          "turns": [
            {
              "speaker": "警備兵",
              "text": "…………。\\>\\c[4]――驚くべきことに、目を開けたまま寝ているようだ。",
              "speakerKey": "bystander.bystander-426.turn.0.speaker",
              "textKey": "bystander.bystander-426.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "139": [
    {
      "timeBands": [
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-427",
          "turns": [
            {
              "speaker": "女",
              "text": "これが噂の「こんびに飯」か……たしかにうまいな。",
              "speakerKey": "bystander.bystander-427.turn.0.speaker",
              "textKey": "bystander.bystander-427.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-429",
          "turns": [
            {
              "speaker": "女",
              "text": "なんだ？　割り込みはやめろよ。",
              "speakerKey": "bystander.bystander-429.turn.0.speaker",
              "textKey": "bystander.bystander-429.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-431",
          "turns": [
            {
              "speaker": "男",
              "text": "コンビニは一人暮らしの味方よ。",
              "speakerKey": "bystander.bystander-431.turn.0.speaker",
              "textKey": "bystander.bystander-431.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-428",
          "turns": [
            {
              "speaker": "男",
              "text": "打ち合わせまでまだまだ時間があるから、ここで時間をつぶしてるの。遅刻が怖くて、早く来すぎちゃった。",
              "speakerKey": "bystander.bystander-428.turn.0.speaker",
              "textKey": "bystander.bystander-428.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-430",
          "turns": [
            {
              "speaker": "女",
              "text": "やはりコンビニでエロ本を売るのはおかしいと思う。子供に見せるようなもんじゃねぇし、そもそも男が裸になるエロ本だけ置いてるのも不公平だ。売るならレズ雑誌も売れやって話。",
              "speakerKey": "bystander.bystander-430.turn.0.speaker",
              "textKey": "bystander.bystander-430.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "162": [
    {
      "timeBands": [
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-432",
          "turns": [
            {
              "speaker": "男Ａ",
              "text": "音彦って、男子トイレにしかないんだって。知ってた？",
              "speakerKey": "bystander.bystander-432.turn.0.speaker",
              "textKey": "bystander.bystander-432.turn.0.text"
            },
            {
              "speaker": "男Ｂ",
              "text": "うん。そもそもあれはモダンシティ特有のものだそうよ。",
              "speakerKey": "bystander.bystander-432.turn.1.speaker",
              "textKey": "bystander.bystander-432.turn.1.text"
            },
            {
              "speaker": "男Ａ",
              "text": "えっー！　ほかの街にはないの？！　知らなかったぁ。モダンシティの男子がいちばん奥ゆかしい説（笑）",
              "speakerKey": "bystander.bystander-432.turn.2.speaker",
              "textKey": "bystander.bystander-432.turn.2.text"
            }
          ]
        },
        {
          "id": "bystander-433",
          "turns": [
            {
              "speaker": "男Ｂ",
              "text": "美男と野獣のカップルはいるけど、その逆は少ないんだよね。なんでだろう。",
              "speakerKey": "bystander.bystander-433.turn.0.speaker",
              "textKey": "bystander.bystander-433.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "06-09",
        "09-12"
      ],
      "conversations": [
        {
          "id": "bystander-434",
          "turns": [
            {
              "speaker": "男Ｂ",
              "text": "最近、ネットにアップされてる男性芸能人のすっぴん写真が本物かどうかをチェックするのが趣味なの。",
              "speakerKey": "bystander.bystander-434.turn.0.speaker",
              "textKey": "bystander.bystander-434.turn.0.text"
            },
            {
              "speaker": "男Ａ",
              "text": "ははは、なにそれ。でもちょっと面白そう。たしかにああいうのって、ただのすっぴん風メイクが多いよね。",
              "speakerKey": "bystander.bystander-434.turn.1.speaker",
              "textKey": "bystander.bystander-434.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-435",
          "turns": [
            {
              "speaker": "男Ａ",
              "text": "ファザコンの男性はマジで無理だわ～。",
              "speakerKey": "bystander.bystander-435.turn.0.speaker",
              "textKey": "bystander.bystander-435.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-436",
          "turns": [
            {
              "speaker": "女",
              "text": "そうそう。女を立てる男になったほうがモテるよ絶対。あと、男は完璧すぎると、高嶺の花すぎて、逆にモテないぞ。",
              "speakerKey": "bystander.bystander-436.turn.0.speaker",
              "textKey": "bystander.bystander-436.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-437",
          "turns": [
            {
              "speaker": "男Ｂ",
              "text": "「浮気は女の甲斐性」なんて言葉が当たり前の時代があったんだよね……。",
              "speakerKey": "bystander.bystander-437.turn.0.speaker",
              "textKey": "bystander.bystander-437.turn.0.text"
            },
            {
              "speaker": "男Ａ",
              "text": "いや。今でもそう思ってる人は少なくないよ。女の浮気を正当化するために作られた言葉は多い。男遊びは芸の肥やしとかもそう。",
              "speakerKey": "bystander.bystander-437.turn.1.speaker",
              "textKey": "bystander.bystander-437.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-438",
          "turns": [
            {
              "speaker": "男Ａ",
              "text": "今の時代、自分から狩りに出なきゃ、恋なんかできないよ？",
              "speakerKey": "bystander.bystander-438.turn.0.speaker",
              "textKey": "bystander.bystander-438.turn.0.text"
            },
            {
              "speaker": "男Ｂ",
              "text": "でも、あまり積極的だと、女の人、引いちゃわないかな。",
              "speakerKey": "bystander.bystander-438.turn.1.speaker",
              "textKey": "bystander.bystander-438.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-439",
          "turns": [
            {
              "speaker": "意識高い女",
              "text": "男が美を追求するのは当然だが、今の時代、女も美を追求すべきだと思う。世の汚いおばさん達は本当に見るに堪えない。",
              "speakerKey": "bystander.bystander-439.turn.0.speaker",
              "textKey": "bystander.bystander-439.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-440",
          "turns": [
            {
              "speaker": "女",
              "text": "まあ女は単純だから、たまに可愛らしいカッコウに挑戦してみたら、彼氏さんはぜったいグッとくると思うよ。ティムちゃん、普通に可愛いからさ。",
              "speakerKey": "bystander.bystander-440.turn.0.speaker",
              "textKey": "bystander.bystander-440.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-441",
          "turns": [
            {
              "speaker": "男",
              "text": "そ、そうかな……。",
              "speakerKey": "bystander.bystander-441.turn.0.speaker",
              "textKey": "bystander.bystander-441.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-442",
          "turns": [
            {
              "speaker": "女",
              "text": "この前、ブラック飲んでる彼男に、ミルクと砂糖いる？　って聞かれて、いるなんて恥ずかしくて言えなかったな……。",
              "speakerKey": "bystander.bystander-442.turn.0.speaker",
              "textKey": "bystander.bystander-442.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "167": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-443",
          "turns": [
            {
              "speaker": "女",
              "text": "今の時代、男性にちょっと何か言うとすぐ男性差別って騒がれるから面倒くさい。それじゃ誰も男なんか雇いたくないよ。",
              "speakerKey": "bystander.bystander-443.turn.0.speaker",
              "textKey": "bystander.bystander-443.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-444",
          "turns": [
            {
              "speaker": "動画見る女",
              "text": "どんな大会でも、男子や子供がいるチームは応援したくなる。",
              "speakerKey": "bystander.bystander-444.turn.0.speaker",
              "textKey": "bystander.bystander-444.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-445",
          "turns": [
            {
              "speaker": "おばさん",
              "text": "……ったく、今時の若者は……（ぶつぶつ）",
              "speakerKey": "bystander.bystander-445.turn.0.speaker",
              "textKey": "bystander.bystander-445.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-446",
          "turns": [
            {
              "speaker": "男",
              "text": "今の直属の先輩はすごく優しい先輩ですが、やさしすぎて何でも自分で抱え込むところがあって、逆にどう接すればいいかわからない時があります。ピエン先輩はすごく優しい先輩ですが、やさしすぎて何でも自分で抱え込むところがあって、逆にどう接すればいいかわからない時があります。",
              "speakerKey": "bystander.bystander-446.turn.0.speaker",
              "textKey": "bystander.bystander-446.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-447",
          "turns": [
            {
              "speaker": "女",
              "text": "休暇取れたら、またクイング町へ遊びに行きたいね。",
              "speakerKey": "bystander.bystander-447.turn.0.speaker",
              "textKey": "bystander.bystander-447.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-448",
          "turns": [
            {
              "speaker": "女",
              "text": "おう。その時は俺を誘えよ？また一緒に例の店へ行こうぜ。",
              "speakerKey": "bystander.bystander-448.turn.0.speaker",
              "textKey": "bystander.bystander-448.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-449",
          "turns": [
            {
              "speaker": "女",
              "text": "…………。\\>\\c[4]――作業に集中しているようだ。",
              "speakerKey": "bystander.bystander-449.turn.0.speaker",
              "textKey": "bystander.bystander-449.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-450",
          "turns": [
            {
              "speaker": "男",
              "text": "会議用の資料をコピーしていますが、何か？",
              "speakerKey": "bystander.bystander-450.turn.0.speaker",
              "textKey": "bystander.bystander-450.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "168": [
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-451",
          "turns": [
            {
              "speaker": "博識オタク",
              "text": "メイドという言葉はメイデンから来ていて、メイデンは未昏の処男を意味する。メイデンは古い言葉で、対義語はない。",
              "speakerKey": "bystander.bystander-451.turn.0.speaker",
              "textKey": "bystander.bystander-451.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-454",
          "turns": [
            {
              "speaker": "女",
              "text": "メイド喫茶こそ女の夢！メイド喫茶こそ、真の喫茶店なのだ！",
              "speakerKey": "bystander.bystander-454.turn.0.speaker",
              "textKey": "bystander.bystander-454.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-459",
          "turns": [
            {
              "speaker": "男性店員",
              "text": "お帰りなさいませ、ご主人様。",
              "speakerKey": "bystander.bystander-459.turn.0.speaker",
              "textKey": "bystander.bystander-459.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-460",
          "turns": [
            {
              "speaker": "男性店員",
              "text": "ご注文はお決まりでしょうか。",
              "speakerKey": "bystander.bystander-460.turn.0.speaker",
              "textKey": "bystander.bystander-460.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-452",
          "turns": [
            {
              "speaker": "浮気絶許女",
              "text": "私は女だけど絶対に浮気はしないし、されたら許さない。浮気ごとき、とか言う女は、ムコが他の女と寝ててもいいんだな？って言ってやりたい。",
              "speakerKey": "bystander.bystander-452.turn.0.speaker",
              "textKey": "bystander.bystander-452.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-453",
          "turns": [
            {
              "speaker": "女",
              "text": "それな。",
              "speakerKey": "bystander.bystander-453.turn.0.speaker",
              "textKey": "bystander.bystander-453.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-455",
          "turns": [
            {
              "speaker": "女",
              "text": "へえー……。いやでも、俺はファンタジーを楽しむ派だからなぁ。本物のメイドさんに萌えるかというと、そうでもないかもしれん。",
              "speakerKey": "bystander.bystander-455.turn.0.speaker",
              "textKey": "bystander.bystander-455.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-456",
          "turns": [
            {
              "speaker": "女",
              "text": "クイング町の金持ちに家には本物のメイドさんがいるらしいぜ。",
              "speakerKey": "bystander.bystander-456.turn.0.speaker",
              "textKey": "bystander.bystander-456.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-457",
          "turns": [
            {
              "speaker": "女",
              "text": "萌え萌えきゅ～ん♪",
              "speakerKey": "bystander.bystander-457.turn.0.speaker",
              "textKey": "bystander.bystander-457.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-458",
          "turns": [
            {
              "speaker": "男性店員",
              "text": "おいしくな〜れ♪　萌え萌えきゅ～ん♪",
              "speakerKey": "bystander.bystander-458.turn.0.speaker",
              "textKey": "bystander.bystander-458.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-461",
          "turns": [
            {
              "speaker": "男",
              "text": "メイド喫茶もなかなか楽しいね。やっぱり可愛いは正義！　ってね。",
              "speakerKey": "bystander.bystander-461.turn.0.speaker",
              "textKey": "bystander.bystander-461.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-462",
          "turns": [
            {
              "speaker": "男",
              "text": "うんうん。でも次は執事喫茶にも行ってみたいな。",
              "speakerKey": "bystander.bystander-462.turn.0.speaker",
              "textKey": "bystander.bystander-462.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "170": [
    {
      "timeBands": [
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-463",
          "turns": [
            {
              "speaker": "薔薇厨の女",
              "text": "薔薇こそ至高！　むさ苦しい女は画面に出んな！男の間に入る女は殺せ。",
              "speakerKey": "bystander.bystander-463.turn.0.speaker",
              "textKey": "bystander.bystander-463.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-464",
          "turns": [
            {
              "speaker": "腐男子Ｂ",
              "text": "ＧＬで男性キャラを見たくない人もいるけど、僕は受けが男性を抱いている所も見てみたい派。普段こんな顔で男を抱いている女がこんなことに！ってギャップを楽しみたいんだよねーｗ",
              "speakerKey": "bystander.bystander-464.turn.0.speaker",
              "textKey": "bystander.bystander-464.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-465",
          "turns": [
            {
              "speaker": "腐男子Ａ",
              "text": "ねえ、ずっと疑問なんだけど、なんでアニメや漫画では女性キャラの乳首は大体消えてるの？　１８禁のＧＬ作品では消えないけど。やっぱり、みんなも本当は女性の乳首をエロいと思ってるからなのかな？ｗ",
              "speakerKey": "bystander.bystander-465.turn.0.speaker",
              "textKey": "bystander.bystander-465.turn.0.text"
            },
            {
              "speaker": "腐男子Ｂ",
              "text": "きゃははｗ　ありえるーｗ",
              "speakerKey": "bystander.bystander-465.turn.1.speaker",
              "textKey": "bystander.bystander-465.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-466",
          "turns": [
            {
              "speaker": "男Ｂ",
              "text": "まあ、年上処男が経験豊富な若い女に愛されるって、メンコミや昼ドラが好きな、僕たちのような高齢喪男とかが夢見そうな組み合わせよね（笑）",
              "speakerKey": "bystander.bystander-466.turn.0.speaker",
              "textKey": "bystander.bystander-466.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-467",
          "turns": [
            {
              "speaker": "男Ａ",
              "text": "このマンガすき～。年下非童貞と年上処男の組合わせ、萌えるわ～。",
              "speakerKey": "bystander.bystander-467.turn.0.speaker",
              "textKey": "bystander.bystander-467.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-468",
          "turns": [
            {
              "speaker": "オタク男子",
              "text": "ゲームってさ、大体女が主人公じゃん？　男主人公のゲームでも、結局女向けのキャラデザでさ、プレイヤーにパンツ覗かれたりして、明らかに女性のエロ目線のために作られたって感じで、結局女のためのゲームなんだよね。",
              "speakerKey": "bystander.bystander-468.turn.0.speaker",
              "textKey": "bystander.bystander-468.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-471",
          "turns": [
            {
              "speaker": "オタク男子",
              "text": "この乙男ゲーの主人公、女顔で可愛くないな。",
              "speakerKey": "bystander.bystander-471.turn.0.speaker",
              "textKey": "bystander.bystander-471.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-472",
          "turns": [
            {
              "speaker": "女",
              "text": "このゲームは心理描写が細かくて、ヒロインのめんどうくさい男心がミョーにリアルなんだよな。",
              "speakerKey": "bystander.bystander-472.turn.0.speaker",
              "textKey": "bystander.bystander-472.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-476",
          "turns": [
            {
              "speaker": "熟男派の女",
              "text": "オタクって、大体、20歳くらいの男性キャラでも年増扱いなんだよね。どんだけショタコンなんだよ。おじさんじゃなくてお兄さんって言ってんだろ。",
              "speakerKey": "bystander.bystander-476.turn.0.speaker",
              "textKey": "bystander.bystander-476.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15"
      ],
      "conversations": [
        {
          "id": "bystander-469",
          "turns": [
            {
              "speaker": "オタ男Ｂ",
              "text": "うーん、僕は王子様系のがスキかな。",
              "speakerKey": "bystander.bystander-469.turn.0.speaker",
              "textKey": "bystander.bystander-469.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-470",
          "turns": [
            {
              "speaker": "オタ男Ａ",
              "text": "俺様キャラ萌えるよねぇ。",
              "speakerKey": "bystander.bystander-470.turn.0.speaker",
              "textKey": "bystander.bystander-470.turn.0.text"
            },
            {
              "speaker": "オタ男Ｂ",
              "text": "うーん、僕は王子様系のがスキかな。",
              "speakerKey": "bystander.bystander-470.turn.1.speaker",
              "textKey": "bystander.bystander-470.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-473",
          "turns": [
            {
              "speaker": "男",
              "text": "渋いおばさんが主人公のハードボイルドゲームとかはあるけど、おじさんか主夫が主人公のゲームはたぶんほぼないよね？あっても携帯の男性向け恋愛ゲームくらいか。",
              "speakerKey": "bystander.bystander-473.turn.0.speaker",
              "textKey": "bystander.bystander-473.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-474",
          "turns": [
            {
              "speaker": "女オタＢ",
              "text": "なんかさ、乙男ゲーの主人公って可愛いの多いよな。",
              "speakerKey": "bystander.bystander-474.turn.0.speaker",
              "textKey": "bystander.bystander-474.turn.0.text"
            },
            {
              "speaker": "女オタＡ",
              "text": "あー、わかる。ボイゲーの美少男キャラよりかわいい説あるわ。",
              "speakerKey": "bystander.bystander-474.turn.1.speaker",
              "textKey": "bystander.bystander-474.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-475",
          "turns": [
            {
              "speaker": "女オタＡ",
              "text": "よくわからないけど、ＧＬってさ、女性キャラなのにオスイキとかオス堕ちとか、ちょっとへんじゃない？",
              "speakerKey": "bystander.bystander-475.turn.0.speaker",
              "textKey": "bystander.bystander-475.turn.0.text"
            },
            {
              "speaker": "女オタＢ",
              "text": "いやいや、だって、メス堕ちとかいわんだろ？",
              "speakerKey": "bystander.bystander-475.turn.1.speaker",
              "textKey": "bystander.bystander-475.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-477",
          "turns": [
            {
              "speaker": "女",
              "text": "このゲーム、前に男主人公でやったら、結昏の時、女キャラのドアップでなえたから今回は女主人公でやるわ……。",
              "speakerKey": "bystander.bystander-477.turn.0.speaker",
              "textKey": "bystander.bystander-477.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "173": [
    {
      "timeBands": [
        "00-06",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-478",
          "turns": [
            {
              "speaker": "スタッフ",
              "text": "オーナー、お疲れ様です。こちらにお入りにならないようお願いいたします",
              "speakerKey": "bystander.bystander-478.turn.0.speaker",
              "textKey": "bystander.bystander-478.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-479",
          "turns": [
            {
              "speaker": "クズ女Ａ",
              "text": "何で処男でもない男に痴漢したりレイプしたらダメなんだ？中古なんだからいいんじゃねぇの？男はプライドだけはやたらと高くて面倒くせぇよな。",
              "speakerKey": "bystander.bystander-479.turn.0.speaker",
              "textKey": "bystander.bystander-479.turn.0.text"
            },
            {
              "speaker": "クズ女Ｂ",
              "text": "だよな。男どもはよく差別差別ってぎゃんぎゃん騒ぐけど、あいつらだって痴漢を差別してんじゃん。ま、中古チンコなんかこっちから願い下げなんだけどな！ひゃははっ！",
              "speakerKey": "bystander.bystander-479.turn.1.speaker",
              "textKey": "bystander.bystander-479.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-482",
          "turns": [
            {
              "speaker": "ゆるい彼男",
              "text": "あ、おねえさん、いい女ね\\I[90]　何か用？",
              "speakerKey": "bystander.bystander-482.turn.0.speaker",
              "textKey": "bystander.bystander-482.turn.0.text"
            },
            {
              "speaker": "俺様彼氏",
              "text": "おい。なに勝手に人の男に話しかけてんだ。ケン、おまえもおまえだ。ちょっと顔のいい女と見りゃすぐオスの顔になりやがって、このビッチが！",
              "speakerKey": "bystander.bystander-482.turn.1.speaker",
              "textKey": "bystander.bystander-482.turn.1.text"
            },
            {
              "speaker": "ゆるい彼男",
              "text": "ひっどぉ～い。それが可愛い彼男に言う言葉なの？もう、心配しないで。ボクはミカくん一筋よ\\I[90]",
              "speakerKey": "bystander.bystander-482.turn.2.speaker",
              "textKey": "bystander.bystander-482.turn.2.text"
            }
          ]
        },
        {
          "id": "bystander-483",
          "turns": [
            {
              "speaker": "女",
              "text": "へへへ、やっぱ男子がいると華があるねぇ。こんな上玉、どこから引っかけてきたんだ？",
              "speakerKey": "bystander.bystander-483.turn.0.speaker",
              "textKey": "bystander.bystander-483.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-484",
          "turns": [
            {
              "speaker": "クズ女Ｃ",
              "text": "最近俺、商売男としかヤってねぇな……。早く彼男とかセフレとか作ってヤリまくりてぇわ。",
              "speakerKey": "bystander.bystander-484.turn.0.speaker",
              "textKey": "bystander.bystander-484.turn.0.text"
            },
            {
              "speaker": "クズ女Ｄ",
              "text": "男って、股さえ開けばすぐに彼氏できるし、人生イージーモードだよな。",
              "speakerKey": "bystander.bystander-484.turn.1.speaker",
              "textKey": "bystander.bystander-484.turn.1.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-480",
          "turns": [
            {
              "speaker": "男",
              "text": "今までスポーツ一筋で生きてきて、男を捨ててたけど、もう引退したし、これからはやはり、もっと男子力を磨いて、男らしくしたほうがいいのかな？",
              "speakerKey": "bystander.bystander-480.turn.0.speaker",
              "textKey": "bystander.bystander-480.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-481",
          "turns": [
            {
              "speaker": "男の友達",
              "text": "……僕はね、自分らしく、ありのまま生きる人がいちばん輝いて見えると思うの。リュウちゃんは今のままで十分素敵な男性なんだから、これまでの自分をあまり否定しないであげて。",
              "speakerKey": "bystander.bystander-481.turn.0.speaker",
              "textKey": "bystander.bystander-481.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-485",
          "turns": [
            {
              "speaker": "女",
              "text": "チッ、これだから男は……。泣けば済むと思ってるだろ。",
              "speakerKey": "bystander.bystander-485.turn.0.speaker",
              "textKey": "bystander.bystander-485.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-486",
          "turns": [
            {
              "speaker": "男",
              "text": "ひ、ひどい……。ぼ、ぼくだって泣きたくて泣いたんじゃないのに……。シェリルくんが大声でドナるから……",
              "speakerKey": "bystander.bystander-486.turn.0.speaker",
              "textKey": "bystander.bystander-486.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-487",
          "turns": [
            {
              "speaker": "男Ｂ",
              "text": "うーん、男性としての幸せって結局なんなんだろう……。",
              "speakerKey": "bystander.bystander-487.turn.0.speaker",
              "textKey": "bystander.bystander-487.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-488",
          "turns": [
            {
              "speaker": "男Ａ",
              "text": "一応、ドレスが着れる貴重な機会だからかな。結昏式以外、着る機会なんてほとんど無いし。",
              "speakerKey": "bystander.bystander-488.turn.0.speaker",
              "textKey": "bystander.bystander-488.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-489",
          "turns": [
            {
              "speaker": "女Ａ",
              "text": "男性ってさ、なんで結昏式にこだわるんだろう？別れないため？",
              "speakerKey": "bystander.bystander-489.turn.0.speaker",
              "textKey": "bystander.bystander-489.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-490",
          "turns": [
            {
              "speaker": "女Ｂ",
              "text": "男性としての幸せを結昏式で感じる事ができるからとか？",
              "speakerKey": "bystander.bystander-490.turn.0.speaker",
              "textKey": "bystander.bystander-490.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-491",
          "turns": [
            {
              "speaker": "男",
              "text": "やっぱり割り勘のほうが……。",
              "speakerKey": "bystander.bystander-491.turn.0.speaker",
              "textKey": "bystander.bystander-491.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-492",
          "turns": [
            {
              "speaker": "女",
              "text": "安心して。これは今日デートに付き合ってくれたお礼だから。",
              "speakerKey": "bystander.bystander-492.turn.0.speaker",
              "textKey": "bystander.bystander-492.turn.0.text"
            },
            {
              "speaker": "男",
              "text": "えっ、でも……や、やっぱり……。",
              "speakerKey": "bystander.bystander-492.turn.1.speaker",
              "textKey": "bystander.bystander-492.turn.1.text"
            },
            {
              "speaker": "女",
              "text": "いいからいいから。たまには私にもカッコつけさせて？",
              "speakerKey": "bystander.bystander-492.turn.2.speaker",
              "textKey": "bystander.bystander-492.turn.2.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "06-09",
        "09-12",
        "12-15",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-493",
          "turns": [
            {
              "speaker": "スタッフ",
              "text": "あっ、オーナー、お疲れ様です。すみません。まだ開店準備中です。\\c[4]かなり忙しそうだ。",
              "speakerKey": "bystander.bystander-493.turn.0.speaker",
              "textKey": "bystander.bystander-493.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "178": [
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18",
        "18-21"
      ],
      "conversations": [
        {
          "id": "bystander-494",
          "turns": [
            {
              "speaker": "シュエの父",
              "text": "シュエのお友だち……？　はぁ、そうですか……。",
              "speakerKey": "bystander.bystander-494.turn.0.speaker",
              "textKey": "bystander.bystander-494.turn.0.text"
            },
            {
              "speaker": "おじさん",
              "text": "お客様。こちらへの立ち入りはご連慮ください。",
              "speakerKey": "bystander.bystander-494.turn.1.speaker",
              "textKey": "bystander.bystander-494.turn.1.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "06-09",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-495",
          "turns": [
            {
              "speaker": "受付",
              "text": "お客様。こちらへの立ち入りはご連慮ください。",
              "speakerKey": "bystander.bystander-495.turn.0.speaker",
              "textKey": "bystander.bystander-495.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-499",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "おれ、さっき入ってきたぜ。気持ちよかったぞ。",
              "speakerKey": "bystander.bystander-499.turn.0.speaker",
              "textKey": "bystander.bystander-499.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-496",
          "turns": [
            {
              "speaker": "父親",
              "text": "うちの子ったら、すっかり温泉を気に入っちゃったみたい。",
              "speakerKey": "bystander.bystander-496.turn.0.speaker",
              "textKey": "bystander.bystander-496.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-497",
          "turns": [
            {
              "speaker": "男の子",
              "text": "お父さんと一緒に温泉に入りに来たの。",
              "speakerKey": "bystander.bystander-497.turn.0.speaker",
              "textKey": "bystander.bystander-497.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-498",
          "turns": [
            {
              "speaker": "魔族",
              "text": "ここに泊まっているなら、いつでも温泉に入れるんだっけ？",
              "speakerKey": "bystander.bystander-498.turn.0.speaker",
              "textKey": "bystander.bystander-498.turn.0.text"
            }
          ]
        }
      ]
    }
  ],
  "182": [
    {
      "timeBands": [
        "00-06",
        "06-09",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-500",
          "turns": [
            {
              "speaker": "魔族の男Ａ",
              "text": "この前、モダンシティのスポーツ大会を観て思ったけど、なんでほとんど全部の競技が女男別なの？",
              "speakerKey": "bystander.bystander-500.turn.0.speaker",
              "textKey": "bystander.bystander-500.turn.0.text"
            },
            {
              "speaker": "魔族の男Ｂ",
              "text": "うーん、先天的な体格差ってのがあるからかしら？",
              "speakerKey": "bystander.bystander-500.turn.1.speaker",
              "textKey": "bystander.bystander-500.turn.1.text"
            },
            {
              "speaker": "魔族の男Ａ",
              "text": "それを言ったら、体格がぜーんぜん違う魔族と人族だって、そのスポーツ大会で同じ項目で競ってるんだから、先天的な体格差は全く理由にならないと思うのよね。",
              "speakerKey": "bystander.bystander-500.turn.2.speaker",
              "textKey": "bystander.bystander-500.turn.2.text"
            },
            {
              "speaker": "魔族の男Ｂ",
              "text": "じゃあ、たぶん……男に負けたくないという女のくだらないプライドのせいかな？　なんて。",
              "speakerKey": "bystander.bystander-500.turn.3.speaker",
              "textKey": "bystander.bystander-500.turn.3.text"
            },
            {
              "speaker": "魔族の男Ａ",
              "text": "それ。きっとそうよ！　その意味では、性別制限の無いうちら魔族村の闘技場がいちばん進んでるよね。",
              "speakerKey": "bystander.bystander-500.turn.4.speaker",
              "textKey": "bystander.bystander-500.turn.4.text"
            }
          ]
        },
        {
          "id": "bystander-501",
          "turns": [
            {
              "speaker": "魔族の男Ｂ",
              "text": "人族の女は軟弱そうで、タイプじゃないわね。",
              "speakerKey": "bystander.bystander-501.turn.0.speaker",
              "textKey": "bystander.bystander-501.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-508",
          "turns": [
            {
              "speaker": "女",
              "text": "うっ……だって彼男と別れたくないですもん。",
              "speakerKey": "bystander.bystander-508.turn.0.speaker",
              "textKey": "bystander.bystander-508.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-509",
          "turns": [
            {
              "speaker": "女",
              "text": "お前、なっさけねえな、男に口臭いと言われてタバコやめるとか。",
              "speakerKey": "bystander.bystander-509.turn.0.speaker",
              "textKey": "bystander.bystander-509.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "09-12",
        "12-15",
        "15-18"
      ],
      "conversations": [
        {
          "id": "bystander-502",
          "turns": [
            {
              "speaker": "肉食系男子",
              "text": "あら、やり返していいわよ？　うふふ。",
              "speakerKey": "bystander.bystander-502.turn.0.speaker",
              "textKey": "bystander.bystander-502.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-503",
          "turns": [
            {
              "speaker": "ウブな彼氏",
              "text": "お、お前っ……自分が男だからって、やり返されないと思って触りすぎだ！",
              "speakerKey": "bystander.bystander-503.turn.0.speaker",
              "textKey": "bystander.bystander-503.turn.0.text"
            }
          ]
        }
      ]
    },
    {
      "timeBands": [
        "00-06",
        "15-18",
        "18-21",
        "21-24"
      ],
      "conversations": [
        {
          "id": "bystander-504",
          "turns": [
            {
              "speaker": "魔族の女",
              "text": "え？　ホモって言葉は本当は同性愛って意味で、ゲイも含まれるの？　でもなんでみんなレズのことをホモって言うんだろう。前からホモとレズって何が違うのって疑問に思ってたんだよねー。",
              "speakerKey": "bystander.bystander-504.turn.0.speaker",
              "textKey": "bystander.bystander-504.turn.0.text"
            }
          ]
        },
        {
          "id": "bystander-505",
          "turns": [
            {
              "speaker": "女",
              "text": "パートナーが不倫した時、女は自分のムコのほうを責めるけど、なぜ男はよくその不倫相手の男のほうを恨むんだろうな？",
              "speakerKey": "bystander.bystander-505.turn.0.speaker",
              "textKey": "bystander.bystander-505.turn.0.text"
            },
            {
              "speaker": "男Ｂ",
              "text": "まあ、男のシットなんじゃない？　不倫相手が自分より若いとむかつくし、自分より年上でも、なんでそこいくの？　って思うし。",
              "speakerKey": "bystander.bystander-505.turn.1.speaker",
              "textKey": "bystander.bystander-505.turn.1.text"
            },
            {
              "speaker": "男Ａ",
              "text": "僕は女尊男卑の思想が蔓延してるせいだと思う。女の浮気は「しょうがないこと」と思われがちで、むしろうちのムコを誘惑する相手の男のほうが悪い、みたいな考えがあるからじゃない？チカンの場合も、露出高い服を着る男が悪いなどとほざく女がよくいるじゃない？　それと同じで、すべて、女性の性欲が強いのは当然で、男性は慎ましくあるべき、といった固定観念のせいよ。",
              "speakerKey": "bystander.bystander-505.turn.2.speaker",
              "textKey": "bystander.bystander-505.turn.2.text"
            }
          ]
        },
        {
          "id": "bystander-506",
          "turns": [
            {
              "speaker": "男Ｂ",
              "text": "めっちゃ肌のケアを気にする女ってきもくない？",
              "speakerKey": "bystander.bystander-506.turn.0.speaker",
              "textKey": "bystander.bystander-506.turn.0.text"
            },
            {
              "speaker": "男Ａ",
              "text": "そうかな。女でも肌はきれいに越したことないでしょ。",
              "speakerKey": "bystander.bystander-506.turn.1.speaker",
              "textKey": "bystander.bystander-506.turn.1.text"
            }
          ]
        },
        {
          "id": "bystander-507",
          "turns": [
            {
              "speaker": "男Ａ",
              "text": "今度、一緒に筋トレしましょ、ハリーさん。",
              "speakerKey": "bystander.bystander-507.turn.0.speaker",
              "textKey": "bystander.bystander-507.turn.0.text"
            },
            {
              "speaker": "男Ｂ",
              "text": "えー、筋トレ～？　引き締った体にはなりたいけど、あまり筋肉ムキムキになるのは、いやだな……。彼氏できなくなりそう。",
              "speakerKey": "bystander.bystander-507.turn.1.speaker",
              "textKey": "bystander.bystander-507.turn.1.text"
            },
            {
              "speaker": "男Ａ",
              "text": "バカね。そう簡単にムキムキになるわけないでしょ。",
              "speakerKey": "bystander.bystander-507.turn.2.speaker",
              "textKey": "bystander.bystander-507.turn.2.text"
            },
            {
              "speaker": "女",
              "text": "そうそう。健康のために筋トレする人も多いよ。筋トレへの偏見がすごい男性も多いけど。",
              "speakerKey": "bystander.bystander-507.turn.3.speaker",
              "textKey": "bystander.bystander-507.turn.3.text"
            }
          ]
        },
        {
          "id": "bystander-510",
          "turns": [
            {
              "speaker": "女",
              "text": "ここさ、２４時間営業だし、何気にすごいよな。でも店員も客もゆるくて、細かいことを気にしないおおらかな感じだから成り立ったんだろうね。魔族のそういうところ、きらいじゃない。",
              "speakerKey": "bystander.bystander-510.turn.0.speaker",
              "textKey": "bystander.bystander-510.turn.0.text"
            }
          ]
        }
      ]
    }
  ]
};

function meetsBystanderCondition(
  condition: BystanderCondition,
  gameState: GameState,
  clock: ReturnType<typeof getWorldClock>,
  presence: WorldPresence,
) {
  if (condition.kind === "weekday") {
    const matches = condition.weekdays.includes(clock.weekdayId);
    return condition.operator === "equals" ? matches : !matches;
  }
  if (condition.kind === "dailyRandomModulo") {
    const matches = condition.remainders.includes(gameState.world.dailyRandom % condition.modulus);
    return matches;
  }
  if (condition.kind === "characterLocation") {
    const placement = presence.getCharacterPlacement(condition.characterId);
    const atLocation = placement?.kind === "location" && placement.locationId === condition.locationId;
    return condition.operator === "equals" ? atLocation : !atLocation;
  }
  if (condition.kind === "characterLocationSlot") {
    const characterAtSlot = presence.getCharactersAt(condition.locationId)[condition.slot - 1];
    const occupiesSlot = characterAtSlot === condition.characterId;
    return condition.operator === "equals" ? occupiesSlot : !occupiesSlot;
  }
  const character = gameState.characters[condition.characterId];
  if (!character) return false;
  let actual: boolean | string | number | undefined;
  if (condition.kind === "characterEventProgress") actual = character.eventProgress[condition.key];
  if (condition.kind === "characterRelationship") actual = character.relationship[condition.key];
  if (condition.kind === "characterActivity") actual = character.activity[condition.key];
  if (condition.kind === "characterExistence") actual = character.existence;
  return condition.operator === "equals" ? actual === condition.value : actual !== condition.value;
}

export interface BystanderRotationState {
  bags: Record<string, string[]>;
  lastByKey: Record<string, string | undefined>;
}

export function createBystanderRotation(): BystanderRotationState {
  return { bags: {}, lastByKey: {} };
}

export function clearBystanderRotation(rotation: BystanderRotationState) {
  rotation.bags = {};
  rotation.lastByKey = {};
}

export function resolveBystanderConversations(location: LocationDefinition, gameState: GameState) {
  const clock = getWorldClock(gameState.world.totalTurns);
  const presence = WorldPresence.refreshAll(gameState);
  const pools = (location.sourceMapIds ?? []).flatMap((mapId) => bystanderPoolsByMap[mapId] ?? []);
  const seen = new Set<string>();
  return pools
    .filter((pool) => pool.timeBands.includes(clock.timeBand))
    .flatMap((pool) => pool.conversations)
    .filter((conversation) => (conversation.conditions ?? []).every((condition) => meetsBystanderCondition(condition, gameState, clock, presence)))
    .filter((conversation) => {
      if (seen.has(conversation.id)) return false;
      seen.add(conversation.id);
      return true;
    });
}

export function drawBystanderConversation(
  location: LocationDefinition,
  gameState: GameState,
  rotation: BystanderRotationState,
  random: () => number = Math.random,
): BystanderConversation | null {
  const available = resolveBystanderConversations(location, gameState);
  if (available.length === 0) return null;
  const clock = getWorldClock(gameState.world.totalTurns);
  const key = location.id + "|" + clock.timeBand + "|" + available.map((entry) => entry.id).join(",");
  const entryById = new Map(available.map((entry) => [entry.id, entry]));
  let bag = rotation.bags[key]?.filter((id) => entryById.has(id)) ?? [];
  if (bag.length === 0) {
    bag = available.map((entry) => entry.id);
    for (let index = bag.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [bag[index], bag[swapIndex]] = [bag[swapIndex], bag[index]];
    }
    const lastId = rotation.lastByKey[key];
    if (bag.length > 1 && bag[0] === lastId) [bag[0], bag[1]] = [bag[1], bag[0]];
  }
  const selectedId = bag.shift();
  if (!selectedId) return null;
  rotation.bags[key] = bag;
  rotation.lastByKey[key] = selectedId;
  return entryById.get(selectedId) ?? null;
}
