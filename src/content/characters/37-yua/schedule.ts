import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const atHome = status("character.37.presence.home", "自宅で過ごしている", "Map176 E7／キャラ位置設定.csv ID37");
const atDocks = status("character.37.presence.docks", "埠頭で過ごしている", "Map078 E11／キャラ位置設定.csv ID37");
const atPortCarriage = status("character.37.presence.portCarriage", "港町の馬車乗り場にいる", "Map074 E12／キャラ位置設定.csv ID37 土日");
const inCultureDistrict = status("character.37.presence.cultureDistrict", "カルチャー街を歩いている", "Map018 E13／キャラ位置設定.csv ID37 土日");
const atMaidCafe = status("character.37.presence.maidCafe", "店内でコーヒーを飲んでいる", "Map168 E4／キャラ位置設定.csv ID37 土日");
const sleeping = status("character.37.presence.sleeping", "眠っている", "Map176 E8／キャラ位置設定.csv ID37");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID37；Map018/074/078/168/176；土日行；×時段はnull",
  base: {
    "06-09": locationSlot("haiyaHouse", 176, 7, { status: atHome }),
    "09-12": locationSlot("portTownDocks", 78, 11, { status: atDocks, hiddenWhenAvoiding: true }),
    "12-15": null,
    "15-18": null,
    "18-21": locationSlot("portTownDocks", 78, 11, { status: atDocks, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("haiyaHouse", 176, 7, { status: atHome }),
    "00-06": locationSlot("haiyaHouse", 176, 8, { status: sleeping }),
  },
  overrides: [{
    id: "weekend",
    priority: 10,
    when: { kind: "weekday", weekdays: ["sat", "sun"] },
    sourceNote: "キャラ位置設定.csv ID37 土日行；Map018/074/078/168/176",
    slots: {
      "06-09": locationSlot("haiyaHouse", 176, 7, { status: atHome }),
      "09-12": locationSlot("portTownGate", 74, 12, { status: atPortCarriage, hiddenWhenAvoiding: true }),
      "12-15": locationSlot("modanCityCultureDistrict", 18, 13, { status: inCultureDistrict, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("modanCityCultureDistrict", 18, 13, { status: inCultureDistrict, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("maidCafe", 168, 4, { status: atMaidCafe }),
      "21-24": locationSlot("haiyaHouse", 176, 7, { status: atHome }),
      "00-06": locationSlot("haiyaHouse", 176, 8, { status: sleeping }),
    },
  }],
});
