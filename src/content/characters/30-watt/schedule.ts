import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const inMensBath = status("character.30.presence.mensBath", "湯船につかっている", "Map060 E3／キャラ位置設定.csv ID30");
const atHotSpringFacility = status("character.30.presence.hotSpringFacility", "受付の近くにいる", "Map068 E16／キャラ位置設定.csv ID30");
const atSnowviewBath = status("character.30.presence.snowviewBath", "露天風呂でくつろいでいる", "Map061 E6／キャラ位置設定.csv ID30");
const atSnowfield = status("character.30.presence.snowfield", "雪山を眺めている", "Map066 E7／キャラ位置設定.csv ID30 水");
const atDesk = status("character.30.presence.desk", "机の前にいる", "Map177 E4／キャラ位置設定.csv ID30 水");
const sleeping = status("character.30.presence.sleeping", "眠っている", "Map177 E5／キャラ位置設定.csv ID30");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID30；Map060/061/066/068/177；水曜行",
  base: {
    "06-09": locationSlot("mensBath", 60, 3, { status: inMensBath, allowedAllegiances: anywhere }),
    "09-12": locationSlot("hotSpringFacility", 68, 16, { status: atHotSpringFacility, allowedAllegiances: anywhere }),
    "12-15": locationSlot("hotSpringFacility", 68, 16, { status: atHotSpringFacility, allowedAllegiances: anywhere }),
    "15-18": locationSlot("hotSpringFacility", 68, 16, { status: atHotSpringFacility, allowedAllegiances: anywhere }),
    "18-21": locationSlot("snowviewOpenAirBath", 61, 6, { status: atSnowviewBath, allowedAllegiances: anywhere }),
    "21-24": locationSlot("wattHouse", 177, 5, { status: sleeping }),
    "00-06": locationSlot("wattHouse", 177, 5, { status: sleeping }),
  },
  overrides: [{
    id: "wednesday",
    priority: 10,
    when: { kind: "weekday", weekdays: ["wed"] },
    sourceNote: "キャラ位置設定.csv ID30 水曜行；Map060/061/066/177",
    slots: {
      "06-09": locationSlot("mensBath", 60, 3, { status: inMensBath, allowedAllegiances: anywhere }),
      "09-12": locationSlot("snowfield", 66, 7, { status: atSnowfield, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "12-15": locationSlot("snowviewOpenAirBath", 61, 6, { status: atSnowviewBath, allowedAllegiances: anywhere }),
      "15-18": locationSlot("snowviewOpenAirBath", 61, 6, { status: atSnowviewBath, allowedAllegiances: anywhere }),
      "18-21": locationSlot("mensBath", 60, 3, { status: inMensBath, allowedAllegiances: anywhere }),
      "21-24": locationSlot("wattHouse", 177, 4, { status: atDesk }),
      "00-06": locationSlot("wattHouse", 177, 5, { status: sleeping }),
    },
  }],
});
