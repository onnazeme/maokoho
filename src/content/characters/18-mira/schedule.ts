import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const eating = status("character.18.presence.eating", "宿の食堂で食事をしている", "Map119 E22／キャラ位置設定.csv ID18");
const atMountainPath = status("character.18.presence.mountainPath", "山道の景色を眺めている", "Map013 E7／キャラ位置設定.csv ID18 金曜");
const atSouthGate = status("character.18.presence.southGate", "町南の景色を眺めている", "Map016 E13／キャラ位置設定.csv ID18 土曜");
const atSummit = status("character.18.presence.summit", "山頂から景色を眺めている", "Map012 E5／キャラ位置設定.csv ID18 金曜");
const atForestLake = status("character.18.presence.forestLake", "湖畔を眺めている", "Map048 E4／キャラ位置設定.csv ID18 土曜");
const atEastGate = status("character.18.presence.eastGate", "町東の景色を眺めている", "Map011 E18／キャラ位置設定.csv ID18 金曜");
const atForestLakeEast = status("character.18.presence.forestLakeEast", "森の湖を見ている", "Map048 E13／キャラ位置設定.csv ID18 土曜");
const atInnFront = status("character.18.presence.innFront", "宿屋前で休んでいる", "Map004 E21／キャラ位置設定.csv ID18");
const inRoom = status("character.18.presence.room", "宿の部屋で過ごしている", "Map119 E21／キャラ位置設定.csv ID18");
const sleeping = status("character.18.presence.sleeping", "眠っている", "Map163 E3／キャラ位置設定.csv ID18");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID18；Map004/011/012/013/016/048/119/163；金土分岐",
  base: {
    "06-09": locationSlot("muofaVillageInn", 119, 22, { status: eating }),
    "09-12": locationSlot("mountainPath", 13, 7, { status: atMountainPath, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "12-15": locationSlot("quingMountainSummit", 12, 5, { status: atSummit, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("quingTownGate", 11, 18, { status: atEastGate, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("quingTown", 4, 21, { status: atInnFront, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("muofaVillageInn", 119, 21, { status: inRoom }),
    "00-06": locationSlot("targetHotelRoom", 163, 3, { status: sleeping }),
  },
  overrides: [{
    id: "saturday-tour",
    priority: 10,
    when: { kind: "weekday", weekdays: ["sat"] },
    sourceNote: "キャラ位置設定.csv ID18 土曜行；Map016/048",
    slots: {
      "09-12": locationSlot("quingTownGate", 16, 13, { status: atSouthGate, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "12-15": locationSlot("forestLake", 48, 4, { status: atForestLake, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("forestLake", 48, 13, { status: atForestLakeEast, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    },
  }],
});
