import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const atFacultyDesk = status("character.19.presence.facultyRoom", "職員室の机に向かっている", "Map132 E4／キャラ位置設定.csv ID19");
const inClassroom = status("character.19.presence.classroom", "教室で授業をしている", "Map131 E4／キャラ位置設定.csv ID19");
const atConvenienceStore = status("character.19.presence.convenienceStore", "店内を見て回っている", "Map139 E7／キャラ位置設定.csv ID19");
const watchingTelevision = status("character.19.presence.watchingTelevision", "テレビを見ている", "Map140 E7／キャラ位置設定.csv ID19 土日");
const atCarriageStop = status("character.19.presence.carriageStop", "馬車乗り場の近くにいる", "Map062 E14／キャラ位置設定.csv ID19 土日");
const atLeisureLand = status("character.19.presence.leisureLand", "レジャーランドを見て回っている", "Map082 E9／キャラ位置設定.csv ID19 土日");
const atPub = status("character.19.presence.pub", "飲み屋の席にいる", "Map127 E6／キャラ位置設定.csv ID19 土日");
const atDesk = status("character.19.presence.desk", "机の前にいる", "Map140 E8／キャラ位置設定.csv ID19 土日");
const sleeping = status("character.19.presence.sleeping", "眠っている", "Map140 E9／キャラ位置設定.csv ID19");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID19；Map131/132/139/140；土日行",
  base: {
    "06-09": locationSlot("schoolFacultyRoom", 132, 4, { status: atFacultyDesk, allowedAllegiances: anywhere }),
    "09-12": locationSlot("upperclassmenClassroom", 131, 4, { status: inClassroom, allowedAllegiances: anywhere }),
    "12-15": locationSlot("upperclassmenClassroom", 131, 4, { status: inClassroom, allowedAllegiances: anywhere }),
    "15-18": locationSlot("schoolFacultyRoom", 132, 4, { status: atFacultyDesk, allowedAllegiances: anywhere }),
    "18-21": locationSlot("schoolFacultyRoom", 132, 4, { status: atFacultyDesk, allowedAllegiances: anywhere }),
    "21-24": locationSlot("convenienceStore", 139, 7, { status: atConvenienceStore, hiddenWhenAvoiding: true }),
    "00-06": locationSlot("reiloApartment", 140, 9, { status: sleeping }),
  },
  overrides: [{
    id: "weekend",
    priority: 10,
    when: { kind: "weekday", weekdays: ["sat", "sun"] },
    sourceNote: "キャラ位置設定.csv ID19 土日行；Map022/062/082/127/140",
    slots: {
      "06-09": locationSlot("reiloApartment", 140, 7, { status: watchingTelevision }),
      "09-12": locationSlot("modanCityWestGate", 62, 14, { status: atCarriageStop, hiddenWhenAvoiding: true }),
      "12-15": locationSlot("amusementPark", 82, 9, { status: atLeisureLand, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("amusementPark", 82, 9, { status: atLeisureLand, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("modanCityPub", 127, 6, { status: atPub, hiddenWhenAvoiding: true }),
      "21-24": locationSlot("reiloApartment", 140, 8, { status: atDesk }),
      "00-06": locationSlot("reiloApartment", 140, 9, { status: sleeping }),
    },
  }],
});
