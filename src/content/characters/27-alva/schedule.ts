import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const atDocks = status("character.27.presence.docks", "埠頭で海を眺めている", "Map078 E9／キャラ位置設定.csv ID27");
const inRoom = status("character.27.presence.room", "自室で休んでいる", "Map174 E3／キャラ位置設定.csv ID27");
const atDiner = status("character.27.presence.diner", "飯屋で働いている", "Map173 E6／キャラ位置設定.csv ID27");
const sleeping = status("character.27.presence.sleeping", "眠っている", "Map174 E4／キャラ位置設定.csv ID27");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID27；Map078/173/174；固定日程",
  base: {
    "06-09": locationSlot("portTownDocks", 78, 9, { status: atDocks, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "09-12": locationSlot("portTownDocks", 78, 9, { status: atDocks, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "12-15": locationSlot("alvaRoom", 174, 3, { status: inRoom }),
    "15-18": locationSlot("alvaRoom", 174, 3, { status: inRoom }),
    "18-21": locationSlot("portTownDocks", 78, 9, { status: atDocks, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("portTownDiner", 173, 6, { status: atDiner, allowedAllegiances: anywhere }),
    "00-06": locationSlot("alvaRoom", 174, 4, { status: sleeping }),
  },
  overrides: [],
});
