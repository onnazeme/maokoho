import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const sleeping = status("character.40.presence.sleeping", "眠っている", "Map186 E8／キャラ位置設定.csv ID40");
const atHome = status("character.40.presence.home", "自宅で過ごしている", "Map186 E7／キャラ位置設定.csv ID40");
const inDemonfolkVillage = status("character.40.presence.demonfolkVillage", "通りを歩いている", "Map056 E17／キャラ位置設定.csv ID40");
const watchingArena = status("character.40.presence.arena", "観客席にいる", "Map081 E10／キャラ位置設定.csv ID40");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID40；Map056/081/186；固定行程",
  base: {
    "06-09": locationSlot("didiHouse", 186, 8, { status: sleeping }),
    "09-12": locationSlot("didiHouse", 186, 8, { status: sleeping }),
    "12-15": locationSlot("didiHouse", 186, 7, { status: atHome }),
    "15-18": locationSlot("didiHouse", 186, 7, { status: atHome }),
    "18-21": locationSlot("demonfolkVillageSquare", 56, 17, { status: inDemonfolkVillage }),
    "21-24": locationSlot("arena", 81, 10, { status: watchingArena }),
    "00-06": locationSlot("demonfolkVillageSquare", 56, 17, { status: inDemonfolkVillage }),
  },
  overrides: [],
});
