import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const sleeping = status("character.12.presence.sleeping", "眠っている", "Map041 E2 マップ設定：寝る");
const walkingHallway = status("character.12.presence.walkingHallway", "廊下を歩いている", "Map039 E15 マップ設定：表示位置");
const roadside = status("character.12.presence.roadside", "通りの脇にいる", "Map009 E15 マップ設定：表示位置");
const lookingAtClothes = status("character.12.presence.lookingAtClothes", "服を見ている", "Map090 E4 マップ設定：表示位置");
const nearFlowerbed = status("character.12.presence.nearFlowerbed", "花壇の近くにいる", "Map046 E4 マップ設定：表示位置");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID12；Map009/039/041/046/090 のマップ設定",
  base: {
    "06-09": locationSlot("quingCastleThirdFloorHeirChamber", 41, 2, {
      status: status("character.12.presence.drinkingTea", "お茶を飲んでいる", "Map041 E2 マップ設定：お茶中"),
    }),
    "09-12": locationSlot("quingCastleSecondFloor", 39, 15, { status: walkingHallway, hiddenWhenAvoiding: true }),
    "12-15": locationSlot("quingTownResidentialDistrict", 9, 15, { status: roadside, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("quingTownClothingShop", 90, 4, { status: lookingAtClothes, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("quingCastleSecondFloorGarden", 46, 4, { status: nearFlowerbed, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("quingCastleThirdFloorHeirChamber", 41, 2, { status: sleeping }),
    "00-06": locationSlot("quingCastleThirdFloorHeirChamber", 41, 2, { status: sleeping }),
  },
  overrides: [
    {
      id: "monday-afternoon",
      priority: 10,
      when: { kind: "weekday", weekdays: ["mon"] },
      sourceNote: "Map009 E15 と Map090 E4：月曜の時間帯4のみ住宅街",
      slots: {
        "15-18": locationSlot("quingTownResidentialDistrict", 9, 15, { status: roadside, hiddenWhenAvoiding: true }),
      },
    },
  ],
});
