import { CharacterId } from "./profile";
import { defineSchedule, locationSlot, status } from "../../../game/schedule";

const atHome = status("character.35.presence.home", "自宅で過ごしている", "Map150 E6／キャラ位置設定.csv ID35");
const atFountainPark = status("character.35.presence.fountainPark", "噴水の近くにいる", "Map049 E20／キャラ位置設定.csv ID35");
const sleeping = status("character.35.presence.sleeping", "眠っている", "Map150 E7／キャラ位置設定.csv ID35");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID35；Map049/150；固定日程",
  base: {
    "06-09": locationSlot("fonApartment", 150, 6, { status: atHome }),
    "09-12": locationSlot("modanCityFountainPark", 49, 20, { status: atFountainPark, hiddenWhenAvoiding: true }),
    "12-15": locationSlot("modanCityFountainPark", 49, 20, { status: atFountainPark, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("modanCityFountainPark", 49, 20, { status: atFountainPark, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("fonApartment", 150, 6, { status: atHome }),
    "21-24": locationSlot("fonApartment", 150, 7, { status: sleeping }),
    "00-06": locationSlot("fonApartment", 150, 7, { status: sleeping }),
  },
  overrides: [],
});
