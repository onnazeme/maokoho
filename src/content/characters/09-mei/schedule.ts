import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const inMansion = status("character.09.presence.inMansion", "屋敷の中にいる", "Map108 E9 マップ設定：表示位置");
const inRoom = status("character.09.presence.inRoom", "部屋で過ごしている", "Map112 E3 マップ設定：表示位置");
const kitchenWork = status("character.09.presence.kitchenWork", "台所仕事をしている", "Map113 E3 マップ設定：表示位置");
const ownRoom = status("character.09.presence.ownRoom", "自分の部屋にいる", "Map111 E3 マップ設定：表示位置");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID9；Map108 E9、Map111 E3、Map112 E3、Map113 E3",
  base: {
    "06-09": locationSlot("airiHouse", 108, 9, { status: inMansion, allowedAllegiances: anywhere }),
    "09-12": locationSlot("airiRoom", 112, 3, { status: inRoom, allowedAllegiances: anywhere }),
    "12-15": locationSlot("mansionKitchen", 113, 3, { status: kitchenWork, allowedAllegiances: anywhere }),
    "15-18": locationSlot("airiRoom", 112, 3, { status: inRoom, allowedAllegiances: anywhere }),
    "18-21": locationSlot("airiRoom", 112, 3, { status: inRoom, allowedAllegiances: anywhere }),
    "21-24": locationSlot("airiHouse", 108, 9, { status: inMansion }),
    "00-06": locationSlot("meiRoom", 111, 3, { status: ownRoom }),
  },
});
