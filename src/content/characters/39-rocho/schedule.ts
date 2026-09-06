import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const sleeping = status("character.39.presence.sleeping", "眠っている", "Map185 E5／キャラ位置設定.csv ID39");
const atHome = status("character.39.presence.home", "自宅で過ごしている", "Map185 E4／キャラ位置設定.csv ID39");
const inDemonfolkVillage = status("character.39.presence.demonfolkVillage", "通りを歩いている", "Map056 E16／キャラ位置設定.csv ID39");
const atTeahouse = status("character.39.presence.teahouse", "茶屋で過ごしている", "Map182 E10／キャラ位置設定.csv ID39");
const watchingArena = status("character.39.presence.arena", "観客席にいる", "Map081 E9／キャラ位置設定.csv ID39");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID39；Map056/081/182/185；固定日程",
  base: {
    "06-09": locationSlot("rochoHouse", 185, 5, { status: sleeping }),
    "09-12": locationSlot("rochoHouse", 185, 5, { status: sleeping }),
    "12-15": locationSlot("rochoHouse", 185, 4, { status: atHome }),
    "15-18": locationSlot("demonfolkVillageSquare", 56, 16, { status: inDemonfolkVillage }),
    "18-21": locationSlot("demonfolkVillageTeahouse", 182, 10, { status: atTeahouse }),
    "21-24": locationSlot("demonfolkVillageSquare", 56, 16, { status: inDemonfolkVillage }),
    "00-06": locationSlot("arena", 81, 9, { status: watchingArena }),
  },
  overrides: [],
});
