import { CharacterId } from "./profile";
import { defineSchedule } from "../../../game/schedule";

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID13 は全時間帯「×」。通常世界日程なし。",
  base: {
    "06-09": null,
    "09-12": null,
    "12-15": null,
    "15-18": null,
    "18-21": null,
    "21-24": null,
    "00-06": null,
  },
});
