import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const inKitchen = status("character.23.presence.kitchen", "台所で過ごしている", "Map161 E6／キャラ位置設定.csv ID23");
const outsideHome = status("character.23.presence.outsideHome", "住まいの外にいる", "Map155 E4／キャラ位置設定.csv ID23");
const atCafe = status("character.23.presence.cafe", "カフェで休んでいる", "Map162 E4／キャラ位置設定.csv ID23");
const atShoppingStreet = status("character.23.presence.shoppingStreet", "店先を見ている", "Map022 E18／キャラ位置設定.csv ID23");
const watchingTelevision = status("character.23.presence.watchingTelevision", "テレビを見ている", "Map161 E7／キャラ位置設定.csv ID23");
const sleeping = status("character.23.presence.sleeping", "眠っている", "Map161 E8／キャラ位置設定.csv ID23");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID23；Map022/155/161/162；固定日程",
  base: {
    "06-09": locationSlot("danApartment", 161, 6, { status: inKitchen }),
    "09-12": locationSlot("modanApartmentsFifthFloor", 155, 4, { status: outsideHome, hiddenWhenAvoiding: true }),
    "12-15": locationSlot("cafe", 162, 4, { status: atCafe, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("modanCityShoppingStreet", 22, 18, { status: atShoppingStreet, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("danApartment", 161, 6, { status: inKitchen }),
    "21-24": locationSlot("danApartment", 161, 7, { status: watchingTelevision }),
    "00-06": locationSlot("danApartment", 161, 8, { status: sleeping }),
  },
  overrides: [],
});
