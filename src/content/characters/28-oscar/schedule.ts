import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.28.presence.sleeping", "眠っている", "Map103 E3／キャラ位置設定.csv ID28");
const inPrivateRoom = status("character.28.presence.privateRoom", "部屋で過ごしている", "Map103 E2／キャラ位置設定.csv ID28");
const inHideout = status("character.28.presence.hideout", "溜まり場にいる", "Map101 E3／キャラ位置設定.csv ID28");
const atTavern = status("character.28.presence.tavern", "酒場の席にいる", "Map095 E8／キャラ位置設定.csv ID28");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID28；Map095/101/103；固定日程",
  base: {
    "06-09": locationSlot("banditBossHut", 103, 3, { status: sleeping }),
    "09-12": locationSlot("banditBossHut", 103, 2, { status: inPrivateRoom }),
    "12-15": locationSlot("banditHideout", 101, 3, { status: inHideout, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("banditHideout", 101, 3, { status: inHideout, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("banditHideout", 101, 3, { status: inHideout, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("quingTownTavern", 95, 8, { status: atTavern, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "00-06": locationSlot("banditBossHut", 103, 3, { status: sleeping }),
  },
  overrides: [],
});
