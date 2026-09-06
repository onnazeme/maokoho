import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const atDocks = status("character.36.presence.docks", "埠頭で海を眺めている", "Map078 E10／キャラ位置設定.csv ID36");
const fishingAtDocks = status("character.36.presence.fishing", "埠頭で釣りをしている", "Map078 E12／キャラ位置設定.csv ID36 土日");
const atWaterfront = status("character.36.presence.waterfront", "臨海公園にいる", "Map077 E7／キャラ位置設定.csv ID36 土日");
const atDiner = status("character.36.presence.diner", "飯屋で食事をしている", "Map173 E7／キャラ位置設定.csv ID36 土日");
const atHome = status("character.36.presence.home", "自宅で過ごしている", "Map176 E5／キャラ位置設定.csv ID36");
const sleeping = status("character.36.presence.sleeping", "眠っている", "Map176 E6／キャラ位置設定.csv ID36");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID36；Map073/077/078/173/176；土日行；×時段はnull",
  base: {
    "06-09": locationSlot("portTownDocks", 78, 10, { status: atDocks, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "09-12": locationSlot("portTownDocks", 78, 10, { status: atDocks, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "12-15": null,
    "15-18": null,
    "18-21": locationSlot("portTownDocks", 78, 10, { status: atDocks, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("haiyaHouse", 176, 5, { status: atHome }),
    "00-06": locationSlot("haiyaHouse", 176, 6, { status: sleeping }),
  },
  overrides: [{
    id: "weekend",
    priority: 10,
    when: { kind: "weekday", weekdays: ["sat", "sun"] },
    sourceNote: "キャラ位置設定.csv ID36 土日行；Map073/077/078/173/176",
    slots: {
      "06-09": locationSlot("portTownDocks", 78, 12, { status: fishingAtDocks, hiddenWhenAvoiding: true }),
      "09-12": locationSlot("portTownDocks", 78, 12, { status: fishingAtDocks, hiddenWhenAvoiding: true }),
      "12-15": locationSlot("portTownWaterfrontPark", 77, 7, { status: atWaterfront, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("portTownWaterfrontPark", 77, 7, { status: atWaterfront, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("portTownDiner", 173, 7, { status: atDiner, allowedAllegiances: anywhere }),
      "21-24": locationSlot("haiyaHouse", 176, 5, { status: atHome }),
      "00-06": locationSlot("haiyaHouse", 176, 6, { status: sleeping }),
    },
  }],
});
