import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.15.presence.sleeping", "宿の部屋で眠っている", "Map119 E20／キャラ位置設定.csv ID15");
const eating = status("character.15.presence.eating", "宿の食堂で食事をしている", "Map119 E19／キャラ位置設定.csv ID15");
const atTownEntrance = status("character.15.presence.townEntrance", "町の入口を眺めている", "Map004 E9／キャラ位置設定.csv ID15");
const atForestPark = status("character.15.presence.forestPark", "公園を歩いている", "Map007 E8／キャラ位置設定.csv ID15");
const nearCastle = status("character.15.presence.castle", "城前を眺めている", "Map006 E11／キャラ位置設定.csv ID15");
const atPub = status("character.15.presence.pub", "酒場の席にいる", "Map127 E3／キャラ位置設定.csv ID15");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID15；Map004/006/007/119/127；旅キャラ日程",
  base: {
    "06-09": locationSlot("muofaVillageInn", 119, 20, { status: sleeping }),
    "09-12": locationSlot("muofaVillageInn", 119, 20, { status: sleeping }),
    "12-15": locationSlot("muofaVillageInn", 119, 19, { status: eating }),
    "15-18": locationSlot("quingTown", 4, 9, { status: atTownEntrance, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("forestPark", 7, 8, { status: atForestPark, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("quingCastleFront", 6, 11, { status: nearCastle, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "00-06": locationSlot("modanCityPub", 127, 3, { status: atPub, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
  },
  overrides: [],
});
