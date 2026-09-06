import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const inResearchRoom = status("character.34.presence.researchRoom", "研究室で研究している", "Map123 E6／キャラ位置設定.csv ID34");
const atInstitute = status("character.34.presence.institute", "研究所で過ごしている", "Map121 E15／キャラ位置設定.csv ID34");
const outsideInstitute = status("character.34.presence.outsideInstitute", "研究所前で休んでいる", "Map047 E13／キャラ位置設定.csv ID34");
const atCarriageStop = status("character.34.presence.carriageStop", "馬車乗り場の近くにいる", "Map047 E9／キャラ位置設定.csv ID34 日曜");
const atForestLake = status("character.34.presence.forestLake", "森の湖を見ている", "Map048 E14／キャラ位置設定.csv ID34 日曜");
const resting = status("character.34.presence.resting", "研究室で休んでいる", "Map123 E7／キャラ位置設定.csv ID34");
const sleeping = status("character.34.presence.sleeping", "眠っている", "Map123 E8／キャラ位置設定.csv ID34");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID34；Map047/048/121/123；日曜行",
  base: {
    "06-09": locationSlot("advancedResearchLab23", 123, 8, { status: sleeping }),
    "09-12": locationSlot("advancedResearchLab23", 123, 6, { status: inResearchRoom, allowedAllegiances: anywhere }),
    "12-15": locationSlot("magicResearchInstituteHall", 121, 15, { status: atInstitute, allowedAllegiances: anywhere }),
    "15-18": locationSlot("muofaVillageFront", 47, 13, { status: outsideInstitute, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("advancedResearchLab23", 123, 6, { status: inResearchRoom, allowedAllegiances: anywhere }),
    "21-24": locationSlot("advancedResearchLab23", 123, 7, { status: resting }),
    "00-06": locationSlot("advancedResearchLab23", 123, 8, { status: sleeping }),
  },
  overrides: [{
    id: "sunday",
    priority: 10,
    when: { kind: "weekday", weekdays: ["sun"] },
    sourceNote: "キャラ位置設定.csv ID34 日曜行；Map047/048/121/123",
    slots: {
      "06-09": locationSlot("magicResearchInstituteHall", 121, 15, { status: atInstitute, allowedAllegiances: anywhere }),
      "09-12": locationSlot("advancedResearchLab23", 123, 7, { status: resting }),
      "12-15": locationSlot("muofaVillageFront", 47, 9, { status: atCarriageStop, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("forestLake", 48, 14, { status: atForestLake, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("advancedResearchLab23", 123, 6, { status: inResearchRoom, allowedAllegiances: anywhere }),
      "21-24": locationSlot("advancedResearchLab23", 123, 7, { status: resting }),
      "00-06": locationSlot("advancedResearchLab23", 123, 8, { status: sleeping }),
    },
  }],
});
