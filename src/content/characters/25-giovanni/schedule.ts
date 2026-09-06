import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const atHome = status("character.25.presence.home", "自宅で過ごしている", "Map160 E4／キャラ位置設定.csv ID25");
const atCafe = status("character.25.presence.cafe", "カフェで休んでいる", "Map162 E6／キャラ位置設定.csv ID25");
const atMaidCafe = status("character.25.presence.maidCafe", "店内で働いている", "Map168 E3／キャラ位置設定.csv ID25");
const atShoppingStreet = status("character.25.presence.shoppingStreet", "店先を見ている", "Map022 E19／キャラ位置設定.csv ID25 火木土日");
const atPub = status("character.25.presence.pub", "飲み屋の席にいる", "Map127 E11／キャラ位置設定.csv ID25 火木土日");
const sleeping = status("character.25.presence.sleeping", "眠っている", "Map160 E6／キャラ位置設定.csv ID25");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID25；Map022/127/160/162/168；火木土日行",
  base: {
    "06-09": locationSlot("giovanniApartment", 160, 4, { status: atHome }),
    "09-12": locationSlot("cafe", 162, 6, { status: atCafe, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "12-15": locationSlot("cafe", 162, 6, { status: atCafe, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("maidCafe", 168, 3, { status: atMaidCafe, allowedAllegiances: anywhere }),
    "18-21": locationSlot("maidCafe", 168, 3, { status: atMaidCafe, allowedAllegiances: anywhere }),
    "21-24": locationSlot("giovanniApartment", 160, 4, { status: atHome }),
    "00-06": locationSlot("giovanniApartment", 160, 6, { status: sleeping }),
  },
  overrides: [{
    id: "tuesday-thursday-saturday-sunday",
    priority: 10,
    when: { kind: "weekday", weekdays: ["tue", "thu", "sat", "sun"] },
    sourceNote: "キャラ位置設定.csv ID25 火木土日行；Map022/127/160/162",
    slots: {
      "06-09": locationSlot("giovanniApartment", 160, 4, { status: atHome }),
      "09-12": locationSlot("cafe", 162, 6, { status: atCafe, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "12-15": locationSlot("modanCityShoppingStreet", 22, 19, { status: atShoppingStreet, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("modanCityShoppingStreet", 22, 19, { status: atShoppingStreet, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("modanCityPub", 127, 11, { status: atPub, hiddenWhenAvoiding: true }),
      "21-24": locationSlot("modanCityPub", 127, 11, { status: atPub, hiddenWhenAvoiding: true }),
      "00-06": locationSlot("giovanniApartment", 160, 6, { status: sleeping }),
    },
  }],
});
