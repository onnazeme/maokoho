import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.17.presence.sleeping", "研究室の奥で眠っている", "Map122 E6／キャラ位置設定.csv ID17");
const inResearchRoom = status("character.17.presence.researchRoom", "研究室で研究している", "Map122 E7／キャラ位置設定.csv ID17");
const inInstitute = status("character.17.presence.institute", "研究所で過ごしている", "Map121 E13／キャラ位置設定.csv ID17");
const outsideInstitute = status("character.17.presence.outsideInstitute", "研究所前で休んでいる", "Map047 E11／キャラ位置設定.csv ID17");
const atCarriageStop = status("character.17.presence.carriageStop", "馬車乗り場の近くにいる", "Map047 E9／キャラ位置設定.csv ID17 日曜");
const inDemonfolkVillage = status("character.17.presence.demonfolkVillage", "通りを歩いている", "Map056 E15／キャラ位置設定.csv ID17 日曜");
const watchingArena = status("character.17.presence.arena", "観客席にいる", "Map081 E7／キャラ位置設定.csv ID17 日曜");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID17；Map047/056/081/121/122；日曜行",
  base: {
    "06-09": locationSlot("advancedResearchLab22", 122, 6, { status: sleeping }),
    "09-12": locationSlot("advancedResearchLab22", 122, 7, { status: inResearchRoom, allowedAllegiances: anywhere }),
    "12-15": locationSlot("advancedResearchLab22", 122, 7, { status: inResearchRoom, allowedAllegiances: anywhere }),
    "15-18": locationSlot("magicResearchInstituteHall", 121, 13, { status: inInstitute, allowedAllegiances: anywhere }),
    "18-21": locationSlot("muofaVillageFront", 47, 11, { status: outsideInstitute, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("advancedResearchLab22", 122, 7, { status: inResearchRoom, allowedAllegiances: anywhere }),
    "00-06": locationSlot("advancedResearchLab22", 122, 6, { status: sleeping }),
  },
  overrides: [{
    id: "sunday",
    priority: 10,
    when: { kind: "weekday", weekdays: ["sun"] },
    sourceNote: "キャラ位置設定.csv ID17 日曜行；Map047/056/081/122",
    slots: {
      "06-09": locationSlot("advancedResearchLab22", 122, 6, { status: sleeping }),
      "09-12": locationSlot("muofaVillageFront", 47, 9, { status: atCarriageStop, hiddenWhenAvoiding: true }),
      "12-15": locationSlot("demonfolkVillageSquare", 56, 15, { status: inDemonfolkVillage, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("arena", 81, 7, { status: watchingArena, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("arena", 81, 7, { status: watchingArena, hiddenWhenAvoiding: true }),
      "21-24": locationSlot("advancedResearchLab22", 122, 7, { status: inResearchRoom, allowedAllegiances: anywhere }),
      "00-06": locationSlot("advancedResearchLab22", 122, 6, { status: sleeping }),
    },
  }],
});
