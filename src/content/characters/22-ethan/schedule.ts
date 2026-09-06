import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const atHome = status("character.22.presence.home", "自宅で過ごしている", "Map143 E9／キャラ位置設定.csv ID22");
const atHospitalRoom = status("character.22.presence.hospitalRoom", "病室を診ている", "Map135 E6／キャラ位置設定.csv ID22");
const inExaminationRoom = status("character.22.presence.examinationRoom", "診察室で仕事をしている", "Map134 E3／キャラ位置設定.csv ID22");
const atPub = status("character.22.presence.pub", "飲み屋の席にいる", "Map127 E10／キャラ位置設定.csv ID22");
const atCarriageStop = status("character.22.presence.carriageStop", "馬車乗り場の近くにいる", "Map062 E14／キャラ位置設定.csv ID22 水日");
const atResearchInstitute = status("character.22.presence.researchInstitute", "研究所で過ごしている", "Map121 E14／キャラ位置設定.csv ID22 水日");
const atMuofaCarriage = status("character.22.presence.muofaCarriage", "村の馬車乗り場にいる", "Map047 E12／キャラ位置設定.csv ID22 水日");
const sleeping = status("character.22.presence.sleeping", "眠っている", "Map143 E11／キャラ位置設定.csv ID22");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID22；Map047/062/121/127/134/135/143；水日行",
  base: {
    "06-09": locationSlot("ethanApartment", 143, 9, { status: atHome }),
    "09-12": locationSlot("hospitalRoom", 135, 6, { status: atHospitalRoom, allowedAllegiances: anywhere }),
    "12-15": locationSlot("examinationRoom", 134, 3, { status: inExaminationRoom, allowedAllegiances: anywhere }),
    "15-18": locationSlot("examinationRoom", 134, 3, { status: inExaminationRoom, allowedAllegiances: anywhere }),
    "18-21": locationSlot("modanCityPub", 127, 10, { status: atPub, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("ethanApartment", 143, 10, { status: atHome }),
    "00-06": locationSlot("ethanApartment", 143, 11, { status: sleeping }),
  },
  overrides: [{
    id: "wednesday-sunday",
    priority: 10,
    when: { kind: "weekday", weekdays: ["wed", "sun"] },
    sourceNote: "キャラ位置設定.csv ID22 水日行；Map047/062/121/143",
    slots: {
      "06-09": locationSlot("ethanApartment", 143, 9, { status: atHome }),
      "09-12": locationSlot("modanCityWestGate", 62, 18, { status: atCarriageStop, hiddenWhenAvoiding: true }),
      "12-15": locationSlot("magicResearchInstituteHall", 121, 14, { status: atResearchInstitute, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("magicResearchInstituteHall", 121, 14, { status: atResearchInstitute, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("muofaVillageFront", 47, 12, { status: atMuofaCarriage, hiddenWhenAvoiding: true }),
      "21-24": locationSlot("ethanApartment", 143, 10, { status: atHome }),
      "00-06": locationSlot("ethanApartment", 143, 11, { status: sleeping }),
    },
  }],
});
