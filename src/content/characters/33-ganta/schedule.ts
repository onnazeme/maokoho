import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const sleeping = status("character.33.presence.sleeping", "宿の部屋で眠っている", "Map184 E20／キャラ位置設定.csv ID33");
const atInn = status("character.33.presence.inn", "宿で過ごしている", "Map184 E19／キャラ位置設定.csv ID33");
const atTeahouse = status("character.33.presence.teahouse", "茶屋で働いている", "Map182 E9／キャラ位置設定.csv ID33");
const watchingArena = status("character.33.presence.arena", "観客席にいる", "Map081 E8／キャラ位置設定.csv ID33");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID33；Map081/182/184；固定日程",
  base: {
    "06-09": locationSlot("demonfolkVillageInn", 184, 20, { status: sleeping }),
    "09-12": locationSlot("demonfolkVillageInn", 184, 19, { status: atInn }),
    "12-15": locationSlot("demonfolkVillageTeahouse", 182, 9, { status: atTeahouse }),
    "15-18": locationSlot("arena", 81, 8, { status: watchingArena }),
    "18-21": locationSlot("arena", 81, 8, { status: watchingArena }),
    "21-24": locationSlot("demonfolkVillageTeahouse", 182, 9, { status: atTeahouse }),
    "00-06": locationSlot("demonfolkVillageInn", 184, 20, { status: sleeping }),
  },
  overrides: [],
});
