import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.08.presence.sleeping", "眠っている", "Map100 E1 マップ設定：寝");
const inRoom = status("character.08.presence.inRoom", "部屋で過ごしている", "Map100 E1 マップ設定：表示位置");
const mindingShop = status("character.08.presence.mindingShop", "店番をしている", "Map090 E4 マップ設定：表示位置");
const nearCounter = status("character.08.presence.nearCounter", "カウンターの近くにいる", "Map095 E1 マップ設定：表示位置");
const nearHeroStatue = status("character.08.presence.nearHeroStatue", "勇者像の近くにいる", "Map004 E2 マップ設定：表示位置");
const lookingAtStorefront = status("character.08.presence.lookingAtStorefront", "店先を見ている", "Map022 E10 マップ設定：表示位置");
const nearGate = status("character.08.presence.nearGate", "門の近くにいる", "Map062 E13 マップ設定：表示位置");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID8；Map004/022/062/090/095/100 のマップ設定",
  base: {
    "06-09": locationSlot("niinaRoom", 100, 1, { status: inRoom }),
    "09-12": locationSlot("quingTownClothingShop", 90, 4, { status: mindingShop, allowedAllegiances: anywhere }),
    "12-15": locationSlot("quingTownClothingShop", 90, 4, { status: mindingShop, allowedAllegiances: anywhere }),
    "15-18": locationSlot("quingTownClothingShop", 90, 4, { status: mindingShop, allowedAllegiances: anywhere }),
    "18-21": locationSlot("quingTownTavern", 95, 1, { status: nearCounter, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("niinaRoom", 100, 1, { status: inRoom }),
    "00-06": locationSlot("niinaRoom", 100, 1, { status: sleeping }),
  },
  overrides: [
    {
      id: "monday",
      priority: 10,
      when: { kind: "weekday", weekdays: ["mon"] },
      sourceNote: "S41（月）；各対象マップのマップ設定",
      slots: {
        "09-12": locationSlot("quingTown", 4, 2, { status: nearHeroStatue, hiddenWhenAvoiding: true }),
        "12-15": locationSlot("modanCityShoppingStreet", 22, 10, { status: lookingAtStorefront, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
        "15-18": locationSlot("modanCityShoppingStreet", 22, 10, { status: lookingAtStorefront, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
        "18-21": locationSlot("modanCityWestGate", 62, 13, { status: nearGate, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      },
    },
  ],
});
