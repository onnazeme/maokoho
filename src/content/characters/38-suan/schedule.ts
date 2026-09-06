import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const eating = status("character.38.presence.eating", "食事をしている", "Map152 E6／キャラ位置設定.csv ID38");
const atSchool = status("character.38.presence.school", "教室で勉強している", "Map131 E6／キャラ位置設定.csv ID38");
const studying = status("character.38.presence.studying", "勉強している", "Map152 E7／キャラ位置設定.csv ID38");
const atShoppingStreet = status("character.38.presence.shoppingStreet", "店先を見て回っている", "Map022 E20／キャラ位置設定.csv ID38 土日");
const sleeping = status("character.38.presence.sleeping", "眠っている", "Map152 E8／キャラ位置設定.csv ID38");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID38；Map022/131/152；土日行",
  base: {
    "06-09": locationSlot("suanApartment", 152, 6, { status: eating }),
    "09-12": locationSlot("upperclassmenClassroom", 131, 6, { status: atSchool, allowedAllegiances: anywhere }),
    "12-15": locationSlot("upperclassmenClassroom", 131, 6, { status: atSchool, allowedAllegiances: anywhere }),
    "15-18": locationSlot("suanApartment", 152, 7, { status: studying }),
    "18-21": locationSlot("suanApartment", 152, 6, { status: eating }),
    "21-24": locationSlot("suanApartment", 152, 7, { status: studying }),
    "00-06": locationSlot("suanApartment", 152, 8, { status: sleeping }),
  },
  overrides: [{
    id: "weekend",
    priority: 10,
    when: { kind: "weekday", weekdays: ["sat", "sun"] },
    sourceNote: "キャラ位置設定.csv ID38 土日行；Map022/152",
    slots: {
      "06-09": locationSlot("suanApartment", 152, 6, { status: eating }),
      "09-12": locationSlot("suanApartment", 152, 7, { status: studying }),
      "12-15": locationSlot("suanApartment", 152, 7, { status: studying }),
      "15-18": locationSlot("modanCityShoppingStreet", 22, 20, { status: atShoppingStreet, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("suanApartment", 152, 6, { status: eating }),
      "21-24": locationSlot("suanApartment", 152, 7, { status: studying }),
      "00-06": locationSlot("suanApartment", 152, 8, { status: sleeping }),
    },
  }],
});
