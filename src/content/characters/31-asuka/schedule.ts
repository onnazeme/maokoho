import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const eating = status("character.31.presence.eating", "食事をしている", "Map151 E6／キャラ位置設定.csv ID31");
const atSchool = status("character.31.presence.school", "教室で勉強している", "Map136 E5／キャラ位置設定.csv ID31");
const studying = status("character.31.presence.studying", "自宅で勉強している", "Map151 E7／キャラ位置設定.csv ID31");
const sleeping = status("character.31.presence.sleeping", "眠っている", "Map151 E8／キャラ位置設定.csv ID31");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID31；Map136/151；土日行",
  base: {
    "06-09": locationSlot("asukaApartment", 151, 6, { status: eating }),
    "09-12": locationSlot("underclassmenClassroom", 136, 5, { status: atSchool }),
    "12-15": locationSlot("underclassmenClassroom", 136, 5, { status: atSchool }),
    "15-18": locationSlot("asukaApartment", 151, 7, { status: studying }),
    "18-21": locationSlot("asukaApartment", 151, 6, { status: eating }),
    "21-24": locationSlot("asukaApartment", 151, 8, { status: sleeping }),
    "00-06": locationSlot("asukaApartment", 151, 8, { status: sleeping }),
  },
  overrides: [{
    id: "weekend",
    priority: 10,
    when: { kind: "weekday", weekdays: ["sat", "sun"] },
    sourceNote: "キャラ位置設定.csv ID31 土日行；Map151",
    slots: {
      "06-09": locationSlot("asukaApartment", 151, 6, { status: eating }),
      "09-12": locationSlot("asukaApartment", 151, 7, { status: studying }),
      "12-15": locationSlot("asukaApartment", 151, 7, { status: studying }),
      "15-18": locationSlot("asukaApartment", 151, 7, { status: studying }),
      "18-21": locationSlot("asukaApartment", 151, 6, { status: eating }),
      "21-24": locationSlot("asukaApartment", 151, 8, { status: sleeping }),
      "00-06": locationSlot("asukaApartment", 151, 8, { status: sleeping }),
    },
  }],
});
