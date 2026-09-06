import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.05.presence.sleeping", "眠っている", "Map109 E2 マップ設定：寝");
const atBedding = status("character.05.presence.atBedding", "寝床で過ごしている", "Map109 E2 マップ設定：表示位置");
const backAlley = status("character.05.presence.backAlley", "路地裏にいる", "Map027 E4 マップ設定：表示位置");
const nearBuilding = status("character.05.presence.nearBuilding", "建物の前にいる", "Map025 E8 マップ設定：表示位置");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID5；Map025 E8、Map027 E4、Map109 E2",
  base: {
    "06-09": locationSlot("kiyaShack", 109, 2, { status: sleeping }),
    "09-12": locationSlot("kiyaShack", 109, 2, { status: atBedding }),
    "12-15": locationSlot("quingTownSlums", 27, 4, { status: backAlley, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("quingTownBrothelFront", 25, 8, { status: nearBuilding, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("quingTownSlums", 27, 4, { status: backAlley, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("kiyaShack", 109, 2, { status: atBedding }),
    "00-06": locationSlot("kiyaShack", 109, 2, { status: sleeping }),
  },
});
