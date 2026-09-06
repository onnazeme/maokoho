import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const eating = status("character.16.presence.eating", "食卓の前にいる", "Map105 E5／キャラ位置設定.csv ID16");
const atForestPark = status("character.16.presence.forestPark", "公園で遊んでいる", "Map007 E9／キャラ位置設定.csv ID16");
const sleeping = status("character.16.presence.sleeping", "就寝中", "Map105 E6／キャラ位置設定.csv ID16");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID16；Map007/105；固定日程",
  base: {
    "06-09": locationSlot("keithHouse", 105, 5, { status: eating }),
    "09-12": locationSlot("keithHouse", 105, 5, { status: eating }),
    "12-15": locationSlot("forestPark", 7, 9, { status: atForestPark, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("forestPark", 7, 9, { status: atForestPark, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("keithHouse", 105, 5, { status: eating }),
    "21-24": locationSlot("keithHouse", 105, 6, { status: sleeping }),
    "00-06": locationSlot("keithHouse", 105, 6, { status: sleeping }),
  },
  overrides: [],
});
