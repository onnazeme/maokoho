import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const atHome = status("character.21.presence.home", "自宅で過ごしている", "Map141 E1／キャラ位置設定.csv ID21");
const atHospitalEntrance = status("character.21.presence.hospitalEntrance", "病院の入口にいる", "Map133 E22／キャラ位置設定.csv ID21");
const inHospitalRoom = status("character.21.presence.hospitalRoom", "病室にいる", "Map135 E6／キャラ位置設定.csv ID21");
const atPub = status("character.21.presence.pub", "飲み屋の席にいる", "Map127 E7／キャラ位置設定.csv ID21");
const atShoppingStreet = status("character.21.presence.shoppingStreet", "店先を見ている", "Map022 E17／キャラ位置設定.csv ID21 火木");
const atCafe = status("character.21.presence.cafe", "カフェで休んでいる", "Map162 E3／キャラ位置設定.csv ID21 火木");
const sleeping = status("character.21.presence.sleeping", "眠っている", "Map141 E2／キャラ位置設定.csv ID21");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID21；Map127/133/135/141/162；火木行",
  base: {
    "06-09": locationSlot("rylanApartment", 141, 1, { status: atHome }),
    "09-12": locationSlot("hospital", 133, 22, { status: atHospitalEntrance, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "12-15": locationSlot("hospitalRoom", 135, 6, { status: inHospitalRoom, allowedAllegiances: anywhere }),
    "15-18": locationSlot("hospital", 133, 22, { status: atHospitalEntrance, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("hospitalRoom", 135, 6, { status: inHospitalRoom, allowedAllegiances: anywhere }),
    "21-24": locationSlot("modanCityPub", 127, 7, { status: atPub, hiddenWhenAvoiding: true }),
    "00-06": locationSlot("rylanApartment", 141, 2, { status: sleeping }),
  },
  overrides: [{
    id: "tuesday-thursday",
    priority: 10,
    when: { kind: "weekday", weekdays: ["tue", "thu"] },
    sourceNote: "キャラ位置設定.csv ID21 火木行；Map141/162/022",
    slots: {
      "06-09": locationSlot("rylanApartment", 141, 1, { status: atHome }),
      "09-12": locationSlot("rylanApartment", 141, 1, { status: atHome }),
      "12-15": locationSlot("modanCityShoppingStreet", 22, 17, { status: atShoppingStreet, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("modanCityShoppingStreet", 22, 17, { status: atShoppingStreet, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("cafe", 162, 3, { status: atCafe, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "21-24": locationSlot("rylanApartment", 141, 1, { status: atHome }),
      "00-06": locationSlot("rylanApartment", 141, 2, { status: sleeping }),
    },
  }],
});
