import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const onSchoolGrounds = status("character.20.presence.schoolyard", "校庭を走っている", "Map130 E5／キャラ位置設定.csv ID20");
const atSchool = status("character.20.presence.school", "教室で過ごしている", "Map131 E5／キャラ位置設定.csv ID20");
const watchingTelevision = status("character.20.presence.watchingTelevision", "テレビを見ている", "Map156 E6／キャラ位置設定.csv ID20 土日");
const atFountainPark = status("character.20.presence.fountainPark", "噴水の近くにいる", "Map049 E18／キャラ位置設定.csv ID20 土日");
const sleeping = status("character.20.presence.sleeping", "眠っている", "Map156 E7／キャラ位置設定.csv ID20");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID20；Map049/130/131/156；土日行",
  base: {
    "06-09": locationSlot("schoolyard", 130, 5, { status: onSchoolGrounds, hiddenWhenAvoiding: true }),
    "09-12": locationSlot("upperclassmenClassroom", 131, 5, { status: atSchool, allowedAllegiances: anywhere }),
    "12-15": locationSlot("upperclassmenClassroom", 131, 5, { status: atSchool, allowedAllegiances: anywhere }),
    "15-18": locationSlot("schoolyard", 130, 5, { status: onSchoolGrounds, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("marlApartment", 156, 6, { status: watchingTelevision }),
    "21-24": locationSlot("marlApartment", 156, 7, { status: sleeping }),
    "00-06": locationSlot("marlApartment", 156, 7, { status: sleeping }),
  },
  overrides: [{
    id: "weekend",
    priority: 10,
    when: { kind: "weekday", weekdays: ["sat", "sun"] },
    sourceNote: "キャラ位置設定.csv ID20 土日行；Map049/156",
    slots: {
      "06-09": locationSlot("schoolyard", 130, 5, { status: onSchoolGrounds, hiddenWhenAvoiding: true }),
      "09-12": locationSlot("schoolyard", 130, 5, { status: onSchoolGrounds, hiddenWhenAvoiding: true }),
      "12-15": locationSlot("modanCityFountainPark", 49, 18, { status: atFountainPark, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("modanCityFountainPark", 49, 18, { status: atFountainPark, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("marlApartment", 156, 6, { status: watchingTelevision }),
      "21-24": locationSlot("marlApartment", 156, 7, { status: sleeping }),
      "00-06": locationSlot("marlApartment", 156, 7, { status: sleeping }),
    },
  }],
});
