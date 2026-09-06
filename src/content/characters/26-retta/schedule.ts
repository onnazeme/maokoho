import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const atHome = status("character.26.presence.home", "自宅で過ごしている", "Map142 E1／キャラ位置設定.csv ID26");
const atHospital = status("character.26.presence.hospital", "病室で妹を見ている", "Map135 E13／キャラ位置設定.csv ID26");
const atStage = status("character.26.presence.stage", "舞台で踊っている", "Map169 E66／キャラ位置設定.csv ID26");
const sleeping = status("character.26.presence.sleeping", "眠っている", "Map142 E2／キャラ位置設定.csv ID26");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID26；Map135/142/169；月曜行",
  base: {
    "06-09": locationSlot("rettaApartment", 142, 1, { status: atHome }),
    "09-12": locationSlot("rettaApartment", 142, 1, { status: atHome }),
    "12-15": locationSlot("hospitalRoom", 135, 13, { status: atHospital, allowedAllegiances: anywhere }),
    "15-18": locationSlot("liveTheater", 169, 66, { status: atStage, allowedAllegiances: anywhere }),
    "18-21": locationSlot("liveTheater", 169, 66, { status: atStage, allowedAllegiances: anywhere }),
    "21-24": locationSlot("rettaApartment", 142, 2, { status: sleeping }),
    "00-06": locationSlot("rettaApartment", 142, 2, { status: sleeping }),
  },
  overrides: [{
    id: "monday",
    priority: 10,
    when: { kind: "weekday", weekdays: ["mon"] },
    sourceNote: "キャラ位置設定.csv ID26 月曜行；Map135/142",
    slots: {
      "06-09": locationSlot("rettaApartment", 142, 1, { status: atHome }),
      "09-12": locationSlot("rettaApartment", 142, 1, { status: atHome }),
      "12-15": locationSlot("hospitalRoom", 135, 13, { status: atHospital, allowedAllegiances: anywhere }),
      "15-18": locationSlot("hospitalRoom", 135, 13, { status: atHospital, allowedAllegiances: anywhere }),
      "18-21": locationSlot("hospitalRoom", 135, 13, { status: atHospital, allowedAllegiances: anywhere }),
      "21-24": locationSlot("rettaApartment", 142, 2, { status: sleeping }),
      "00-06": locationSlot("rettaApartment", 142, 2, { status: sleeping }),
    },
  }],
});
