import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const sleeping = status("character.44.presence.sleeping", "眠っている", "Map187 E13／キャラ位置設定.csv ID44");
const eating = status("character.44.presence.eating", "食事をしている", "Map187 E11／キャラ位置設定.csv ID44");
const studying = status("character.44.presence.studying", "勉強している", "Map187 E12／キャラ位置設定.csv ID44");
const inUndergroundDistrict = status("character.44.presence.undergroundDistrict", "地下街を歩いている", "Map057 E8／キャラ位置設定.csv ID44");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID44；Map057/187；固定日程",
  base: {
    "06-09": locationSlot("jaoHouse", 187, 13, { status: sleeping }),
    "09-12": locationSlot("jaoHouse", 187, 13, { status: sleeping }),
    "12-15": locationSlot("jaoHouse", 187, 11, { status: eating }),
    "15-18": locationSlot("jaoHouse", 187, 12, { status: studying }),
    "18-21": locationSlot("jaoHouse", 187, 11, { status: eating }),
    "21-24": locationSlot("demonfolkVillageUndergroundDistrict", 57, 8, { status: inUndergroundDistrict }),
    "00-06": locationSlot("jaoHouse", 187, 12, { status: studying }),
  },
  overrides: [],
});
