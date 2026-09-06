import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const watchingTelevision = status("character.29.presence.watchingTelevision", "テレビを見ている", "Map157 E7／キャラ位置設定.csv ID29");
const atOffice = status("character.29.presence.office", "仕事机に向かっている", "Map167 E3／キャラ位置設定.csv ID29");
const atConvenienceStore = status("character.29.presence.convenienceStore", "店内を見て回っている", "Map139 E8／キャラ位置設定.csv ID29");
const inKitchen = status("character.29.presence.kitchen", "台所で過ごしている", "Map157 E6／キャラ位置設定.csv ID29 土日");
const sleeping = status("character.29.presence.sleeping", "眠っている", "Map157 E8／キャラ位置設定.csv ID29");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID29；Map139/157/167；土日行",
  base: {
    "06-09": locationSlot("pienApartment", 157, 7, { status: watchingTelevision }),
    "09-12": locationSlot("office", 167, 3, { status: atOffice, allowedAllegiances: anywhere }),
    "12-15": locationSlot("office", 167, 3, { status: atOffice, allowedAllegiances: anywhere }),
    "15-18": locationSlot("office", 167, 3, { status: atOffice, allowedAllegiances: anywhere }),
    "18-21": locationSlot("convenienceStore", 139, 8, { status: atConvenienceStore, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("pienApartment", 157, 7, { status: watchingTelevision }),
    "00-06": locationSlot("pienApartment", 157, 8, { status: sleeping }),
  },
  overrides: [{
    id: "weekend",
    priority: 10,
    when: { kind: "weekday", weekdays: ["sat", "sun"] },
    sourceNote: "キャラ位置設定.csv ID29 土日行；Map157",
    slots: {
      "06-09": locationSlot("pienApartment", 157, 7, { status: watchingTelevision }),
      "09-12": locationSlot("pienApartment", 157, 7, { status: watchingTelevision }),
      "12-15": locationSlot("pienApartment", 157, 6, { status: inKitchen }),
      "15-18": locationSlot("pienApartment", 157, 7, { status: watchingTelevision }),
      "18-21": locationSlot("pienApartment", 157, 6, { status: inKitchen }),
      "21-24": locationSlot("pienApartment", 157, 7, { status: watchingTelevision }),
      "00-06": locationSlot("pienApartment", 157, 8, { status: sleeping }),
    },
  }],
});
