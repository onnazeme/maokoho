import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const atBeach = status("character.45.presence.beach", "海水浴場で泳いでいる", "Map055 E6／キャラ位置設定.csv ID45");
const atDiner = status("character.45.presence.diner", "宿屋の食堂で食事をしている", "Map119 E16／キャラ位置設定.csv ID45 火木土");
const inRoom = status("character.45.presence.room", "宿屋の自室で休んでいる", "Map119 E17／キャラ位置設定.csv ID45");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID45；Map055/119；火木土行；日曜不出現；×時段はnull",
  base: {
    "06-09": null,
    "09-12": null,
    "12-15": locationSlot("beach", 55, 6, { status: atBeach }),
    "15-18": locationSlot("beach", 55, 6, { status: atBeach }),
    "18-21": locationSlot("muofaVillageInn", 119, 16, { status: atDiner }),
    "21-24": locationSlot("muofaVillageInn", 119, 17, { status: inRoom }),
    "00-06": null,
  },
  overrides: [{
    id: "tuesday-thursday-saturday",
    priority: 10,
    when: { kind: "weekday", weekdays: ["tue", "thu", "sat"] },
    sourceNote: "キャラ位置設定.csv ID45 火木土行；Map055/119",
    slots: {
      "06-09": locationSlot("muofaVillageInn", 119, 16, { status: atDiner }),
      "09-12": locationSlot("beach", 55, 6, { status: atBeach }),
      "12-15": locationSlot("beach", 55, 6, { status: atBeach }),
      "15-18": null,
      "18-21": null,
      "21-24": null,
      "00-06": locationSlot("muofaVillageInn", 119, 17, { status: inRoom }),
    },
  }],
});
