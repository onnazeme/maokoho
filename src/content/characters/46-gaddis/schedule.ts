import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.46.presence.sleeping", "眠っている", "Map124 E8／キャラ位置設定.csv ID46");
const inDirectorsQuarters = status("character.46.presence.directorsQuarters", "所長室で仕事をしている", "Map124 E7／キャラ位置設定.csv ID46");
const inResearchInstitute = status("character.46.presence.researchInstitute", "研究所内を歩いている", "Map121 E16／キャラ位置設定.csv ID46");
const atCarriageStop = status("character.46.presence.carriageStop", "馬車乗り場の近くにいる", "Map047 E14／キャラ位置設定.csv ID46 日曜");
const atCafe = status("character.46.presence.cafe", "カフェで休んでいる", "Map162 E7／キャラ位置設定.csv ID46 日曜");
const atPub = status("character.46.presence.pub", "飲み屋の席にいる", "Map127 E12／キャラ位置設定.csv ID46 日曜");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID46；Map047/121/124/127/162；日曜行",
  base: {
    "06-09": locationSlot("magicResearchInstituteDirectorsQuarters", 124, 8, { status: sleeping }),
    "09-12": locationSlot("magicResearchInstituteDirectorsQuarters", 124, 7, { status: inDirectorsQuarters, allowedAllegiances: anywhere }),
    "12-15": locationSlot("magicResearchInstituteHall", 121, 16, { status: inResearchInstitute, allowedAllegiances: anywhere }),
    "15-18": locationSlot("magicResearchInstituteDirectorsQuarters", 124, 7, { status: inDirectorsQuarters, allowedAllegiances: anywhere }),
    "18-21": locationSlot("magicResearchInstituteHall", 121, 16, { status: inResearchInstitute, allowedAllegiances: anywhere }),
    "21-24": locationSlot("magicResearchInstituteDirectorsQuarters", 124, 7, { status: inDirectorsQuarters }),
    "00-06": locationSlot("magicResearchInstituteDirectorsQuarters", 124, 8, { status: sleeping }),
  },
  overrides: [{
    id: "sunday",
    priority: 10,
    when: { kind: "weekday", weekdays: ["sun"] },
    sourceNote: "キャラ位置設定.csv ID46 日曜行；Map047/124/127/162",
    slots: {
      "06-09": locationSlot("magicResearchInstituteDirectorsQuarters", 124, 8, { status: sleeping }),
      "09-12": locationSlot("magicResearchInstituteDirectorsQuarters", 124, 7, { status: inDirectorsQuarters }),
      "12-15": locationSlot("muofaVillageFront", 47, 14, { status: atCarriageStop, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("cafe", 162, 7, { status: atCafe, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("modanCityPub", 127, 12, { status: atPub, hiddenWhenAvoiding: true }),
      "21-24": locationSlot("magicResearchInstituteDirectorsQuarters", 124, 7, { status: inDirectorsQuarters }),
      "00-06": locationSlot("magicResearchInstituteDirectorsQuarters", 124, 8, { status: sleeping }),
    },
  }],
});
