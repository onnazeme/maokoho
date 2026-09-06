import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const inRoom = status("character.43.presence.room", "部屋で過ごしている", "Map180 E3／キャラ位置設定.csv ID43");
const atInn = status("character.43.presence.inn", "温泉宿で過ごしている", "Map178 E15／キャラ位置設定.csv ID43");
const atVillage = status("character.43.presence.village", "温泉村を歩いている", "Map065 E17／キャラ位置設定.csv ID43");
const inMensBath = status("character.43.presence.mensBath", "男湯にいる", "Map060 E4／キャラ位置設定.csv ID43");
const sleeping = status("character.43.presence.sleeping", "眠っている", "Map180 E4／キャラ位置設定.csv ID43");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID43；Map060/065/178/180；固定日程",
  base: {
    "06-09": locationSlot("xueRoom", 180, 4, { status: sleeping }),
    "09-12": locationSlot("hotSpringInn", 178, 15, { status: atInn }),
    "12-15": locationSlot("hotSpringInn", 178, 15, { status: atInn }),
    "15-18": locationSlot("hotSpringVillage", 65, 17, { status: atVillage }),
    "18-21": locationSlot("mensBath", 60, 4, { status: inMensBath }),
    "21-24": locationSlot("xueRoom", 180, 3, { status: inRoom }),
    "00-06": locationSlot("xueRoom", 180, 4, { status: sleeping }),
  },
  overrides: [],
});
