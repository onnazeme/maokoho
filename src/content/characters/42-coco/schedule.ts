import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const atRanch = status("character.42.presence.ranch", "牧場で過ごしている", "Map051 E15／キャラ位置設定.csv ID42");
const atHome = status("character.42.presence.home", "母親と自宅にいる", "Map114 E2／キャラ位置設定.csv ID42");
const sleeping = status("character.42.presence.sleeping", "眠っている", "Map114 E3／キャラ位置設定.csv ID42");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID42；Map051/114；固定日程",
  base: {
    "06-09": locationSlot("ranch", 51, 15, { status: atRanch }),
    "09-12": locationSlot("ranch", 51, 15, { status: atRanch }),
    "12-15": locationSlot("ranch", 51, 15, { status: atRanch }),
    "15-18": locationSlot("ranch", 51, 15, { status: atRanch }),
    "18-21": locationSlot("cocoHouse", 114, 2, { status: atHome }),
    "21-24": locationSlot("cocoHouse", 114, 3, { status: sleeping }),
    "00-06": locationSlot("cocoHouse", 114, 3, { status: sleeping }),
  },
  overrides: [],
});
