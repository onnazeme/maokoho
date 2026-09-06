import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const inKitchen = status("character.32.presence.kitchen", "台所で過ごしている", "Map158 E4／キャラ位置設定.csv ID32");
const atFountainPark = status("character.32.presence.fountainPark", "公園で走っている", "Map049 E19／キャラ位置設定.csv ID32");
const atResidentialStall = status("character.32.presence.residentialStall", "屋台で客を待っている", "Map017 E30／キャラ位置設定.csv ID32");
const atConvenienceStore = status("character.32.presence.convenienceStore", "店内を見て回っている", "Map139 E9／キャラ位置設定.csv ID32");
const atCarriageStop = status("character.32.presence.carriageStop", "馬車乗り場の近くにいる", "Map062 E16／キャラ位置設定.csv ID32 木曜");
const atWaterfront = status("character.32.presence.waterfront", "臨海公園を走っている", "Map077 E8／キャラ位置設定.csv ID32 木曜");
const atDiner = status("character.32.presence.diner", "飯屋で過ごしている", "Map173 E7／キャラ位置設定.csv ID32 木曜");
const atPortCarriage = status("character.32.presence.portCarriage", "港町の馬車乗り場にいる", "Map074 E11／キャラ位置設定.csv ID32 木曜");
const sleeping = status("character.32.presence.sleeping", "眠っている", "Map158 E6／キャラ位置設定.csv ID32");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID32；Map017/049/062/074/077/139/158/173；木曜行",
  base: {
    "06-09": locationSlot("charlieApartment", 158, 4, { status: inKitchen }),
    "09-12": locationSlot("modanCityFountainPark", 49, 19, { status: atFountainPark, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "12-15": locationSlot("modanCityResidentialDistrict", 17, 30, { status: atResidentialStall, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("modanCityResidentialDistrict", 17, 30, { status: atResidentialStall, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("modanCityResidentialDistrict", 17, 30, { status: atResidentialStall, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("convenienceStore", 139, 9, { status: atConvenienceStore, hiddenWhenAvoiding: true }),
    "00-06": locationSlot("charlieApartment", 158, 6, { status: sleeping }),
  },
  overrides: [{
    id: "thursday",
    priority: 10,
    when: { kind: "weekday", weekdays: ["thu"] },
    sourceNote: "キャラ位置設定.csv ID32 木曜行；Map062/074/077/173",
    slots: {
      "06-09": locationSlot("charlieApartment", 158, 4, { status: inKitchen }),
      "09-12": locationSlot("modanCityFountainPark", 49, 19, { status: atFountainPark, hiddenWhenAvoiding: true }),
      "12-15": locationSlot("modanCityWestGate", 62, 16, { status: atCarriageStop, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("portTownWaterfrontPark", 77, 8, { status: atWaterfront, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("portTownDiner", 173, 7, { status: atDiner, allowedAllegiances: anywhere }),
      "21-24": locationSlot("portTownGate", 74, 11, { status: atPortCarriage, hiddenWhenAvoiding: true }),
      "00-06": locationSlot("charlieApartment", 158, 6, { status: sleeping }),
    },
  }],
});
