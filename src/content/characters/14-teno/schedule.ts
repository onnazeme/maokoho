import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const nearWindow = status("character.14.presence.nearWindow", "窓の近くにいる", "Map094 E4／Map188 E5 マップ設定：表示位置");
const underTree = status("character.14.presence.underTree", "木陰にいる", "Map007 E2 マップ設定：表示位置");
const lookingAtClothes = status("character.14.presence.lookingAtClothes", "服を見ている", "Map090 E4 マップ設定：表示位置");
const inLobby = status("character.14.presence.inLobby", "ロビーでくつろいでいる", "Map092 E11 マップ設定：表示位置");
const nearCounter = status("character.14.presence.nearCounter", "カウンターの近くにいる", "Map115 E8 マップ設定：表示位置");
const nearFountain = status("character.14.presence.nearFountain", "噴水の近くにいる", "Map049 E10 マップ設定：表示位置");
const lookingAtStorefront = status("character.14.presence.lookingAtStorefront", "店先を見ている", "Map022 E10 マップ設定：表示位置");
const nearStage = status("character.14.presence.nearStage", "舞台のそばにいる", "Map169 E5 マップ設定：表示位置");
const inRoom = status("character.14.presence.inRoom", "部屋で過ごしている", "Map188 E5 マップ設定：表示位置");
export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID14；Map007/022/049/090/092/094/115/169/188；Legacy S51",
  base: {
    "06-09": locationSlot("quingTownInnWest", 94, 4, { status: nearWindow }),
    "09-12": locationSlot("forestPark", 7, 2, { status: underTree, hiddenWhenAvoiding: true }),
    "12-15": locationSlot("quingTownClothingShop", 90, 4, { status: lookingAtClothes, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("quingTownInn", 92, 11, { status: inLobby }),
    "18-21": locationSlot("brothelCabaretTavern", 115, 8, { status: nearCounter, allowedAllegiances: anywhere }),
    "21-24": locationSlot("brothelCabaretTavern", 115, 8, { status: nearCounter, allowedAllegiances: anywhere }),
    "00-06": locationSlot("quingTownInnWest", 94, 4, { status: nearWindow }),
  },
  overrides: [
    {
      id: "monday-before-idol-debut",
      priority: 10,
      when: { kind: "weekday", weekdays: ["mon"] },
      sourceNote: "S41（月）；Map090 E4 と Map092 E11",
      slots: {
        "12-15": locationSlot("quingTownInn", 92, 11, { status: inLobby }),
      },
    },
    {
      id: "after-idol-debut",
      priority: 100,
      when: { kind: "characterProgress", key: "idolDebut", equals: true },
      sourceNote: "Legacy S51；イベント後日程。Map049/022/169/188 のマップ設定",
      slots: {
        "06-09": locationSlot("tenoHotelRoom", 188, 5, { status: nearWindow }),
        "09-12": locationSlot("modanCityFountainPark", 49, 10, { status: nearFountain, hiddenWhenAvoiding: true }),
        "12-15": locationSlot("modanCityShoppingStreet", 22, 10, { status: lookingAtStorefront, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
        "15-18": locationSlot("liveTheater", 169, 5, { status: nearStage, allowedAllegiances: anywhere }),
        "18-21": locationSlot("liveTheater", 169, 5, { status: nearStage, allowedAllegiances: anywhere }),
        "21-24": locationSlot("tenoHotelRoom", 188, 5, { status: inRoom }),
        "00-06": locationSlot("tenoHotelRoom", 188, 5, { status: inRoom }),
      },
    },
  ],
});
