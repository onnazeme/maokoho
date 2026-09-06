import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const sleeping = status("character.41.presence.sleeping", "眠っている", "Map110 E5／キャラ位置設定.csv ID41");
const eating = status("character.41.presence.eating", "家族と食事をしている", "Map110 E3／キャラ位置設定.csv ID41");
const atForestPark = status("character.41.presence.forestPark", "公園で遊んでいる", "Map007 E10／キャラ位置設定.csv ID41");
const reading = status("character.41.presence.reading", "本を読んでいる", "Map110 E4／キャラ位置設定.csv ID41");
const atHome = status("character.41.presence.home", "自宅で過ごしている", "Map110 E4／キャラ位置設定.csv ID41");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID41；Map007/110；固定日程",
  base: {
    "06-09": locationSlot("mumuHouse", 110, 5, { status: sleeping }),
    "09-12": locationSlot("mumuHouse", 110, 5, { status: sleeping }),
    "12-15": locationSlot("mumuHouse", 110, 3, { status: eating }),
    "15-18": locationSlot("forestPark", 7, 10, { status: atForestPark, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("mumuHouse", 110, 4, { status: atHome }),
    "21-24": locationSlot("mumuHouse", 110, 4, { status: reading }),
    "00-06": locationSlot("mumuHouse", 110, 4, { status: reading }),
  },
  overrides: [],
});
