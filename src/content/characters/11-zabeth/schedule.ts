import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const tea = status("character.11.presence.drinkingTea", "お茶を飲んでいる", "Map044 E3 マップ設定：お茶中");
const reading = status("character.11.presence.reading", "本を読んでいる", "Map044 E3 マップ設定：読書中");
const nearFlowerbed = status("character.11.presence.nearFlowerbed", "花壇の近くにいる", "Map046 E4 マップ設定：表示位置");
const walkingHallway = status("character.11.presence.walkingHallway", "廊下を歩いている", "Map039 E15 マップ設定：表示位置");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID11；Map039 E15、Map044 E3、Map046 E4",
  base: {
    "06-09": locationSlot("quingCastleSecondFloorGarden", 46, 4, { status: nearFlowerbed, hiddenWhenAvoiding: true }),
    "09-12": locationSlot("quingCastleThirdFloorConsortChamber", 44, 3, { status: tea }),
    "12-15": locationSlot("quingCastleThirdFloorConsortChamber", 44, 3, { status: tea }),
    "15-18": locationSlot("quingCastleSecondFloor", 39, 15, { status: walkingHallway, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("quingCastleThirdFloorConsortChamber", 44, 3, { status: reading }),
    "21-24": locationSlot("quingCastleThirdFloorConsortChamber", 44, 3, { status: reading }),
    "00-06": locationSlot("quingCastleThirdFloorConsortChamber", 44, 3, {
      status: status("character.11.presence.sleeping", "眠っている", "Map044 E3 マップ設定：寝"),
    }),
  },
});
