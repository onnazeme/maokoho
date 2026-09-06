import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.10.presence.sleeping", "眠っている", "キャラ位置設定.csv：自室寝；Map112 E3 寝→起／起→寝");
const inRoom = status("character.10.presence.inRoom", "部屋で過ごしている", "Map112 E3 マップ設定：表示位置");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID10；Map112 E3",
  base: {
    "06-09": locationSlot("airiRoom", 112, 3, { status: sleeping }),
    "09-12": locationSlot("airiRoom", 112, 3, { status: inRoom, allowedAllegiances: anywhere }),
    "12-15": locationSlot("airiRoom", 112, 3, { status: inRoom }),
    "15-18": locationSlot("airiRoom", 112, 3, { status: inRoom, allowedAllegiances: anywhere }),
    "18-21": locationSlot("airiRoom", 112, 3, { status: inRoom, allowedAllegiances: anywhere }),
    "21-24": locationSlot("airiRoom", 112, 3, { status: sleeping }),
    "00-06": locationSlot("airiRoom", 112, 3, { status: sleeping }),
  },
});
