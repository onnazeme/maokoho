import { CharacterId } from "./profile";
import {
  allowAllAllegiances,
  defineSchedule,
  locationSlot,
  status,
} from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.03.presence.sleeping", "就寝中", "Map102 E2 マップ設定：寝");
const nearHeroStatue = status("character.03.presence.nearHeroStatue", "勇者像の近くにいる", "Map004 E2 マップ設定：表示位置");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID3；Map004 E2、Map006 E15、Map102 E2",
  familiarSourceMapIds: [1, 9],
  base: {
    "06-09": locationSlot("maitHome", 102, 2, {
      isHome: true,
      status: status("character.03.presence.eating", "食事をしている", "Map102 E2 マップ設定：飯"),
    }),
    "09-12": locationSlot("quingTown", 4, 2, { status: nearHeroStatue, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "12-15": locationSlot("quingTown", 4, 2, { status: nearHeroStatue, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("quingCastleFront", 6, 15, {
      allowedAllegiances: anywhere,
      hiddenWhenAvoiding: true,
      status: status("character.03.presence.watchingCastle", "城を眺めている", "作者確認済み表示"),
    }),
    "18-21": locationSlot("maitRoom", 102, 2, {
      arrivalReason: "returnHome",
      isHome: true,
      status: status("character.03.presence.atDesk", "くつろいでいる", "Map102 E2 マップ設定：机"),
    }),
    "21-24": locationSlot("maitRoom", 102, 2, { status: sleeping, sleeping: true, arrivalReason: "sleep", isHome: true }),
    "00-06": locationSlot("maitRoom", 102, 2, { status: sleeping, sleeping: true, isHome: true }),
  },
});
