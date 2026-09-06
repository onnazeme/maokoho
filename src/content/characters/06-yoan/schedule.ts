import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.06.presence.sleeping", "眠っている", "Map099 E2 マップ設定：寝");
const nearHeroStatue = status("character.06.presence.nearHeroStatue", "勇者像の近くにいる", "Map001 E16 マップ設定：表示位置");
const nearAltar = status("character.06.presence.nearAltar", "祭壇の近くにいる", "Map096 E4／Map120 E3 マップ設定：表示位置");
const inRoom = status("character.06.presence.inRoom", "部屋で過ごしている", "Map099 E2 マップ設定：表示位置");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID6；Map001 E16、Map096 E4、Map099 E2、Map120 E3；S56",
  base: {
    "06-09": locationSlot("quingTownTavernFront", 1, 16, { status: nearHeroStatue, hiddenWhenAvoiding: false }),
    "09-12": locationSlot("quingTownChurch", 96, 4, { status: nearAltar, allowedAllegiances: anywhere }),
    "12-15": locationSlot("quingTownChurch", 96, 4, { status: nearAltar, allowedAllegiances: anywhere }),
    "15-18": locationSlot("quingTownChurch", 96, 4, { status: nearAltar, allowedAllegiances: anywhere }),
    "18-21": locationSlot("brothersRoom", 99, 2, { status: inRoom }),
    "21-24": locationSlot("brothersRoom", 99, 2, { status: sleeping }),
    "00-06": locationSlot("brothersRoom", 99, 2, { status: sleeping }),
  },
  overrides: [
    {
      id: "transferred-to-muofa-church",
      priority: 100,
      when: { kind: "characterProgress", key: "transferredToMuofaChurch", equals: true },
      sourceNote: "Legacy S56；Map096 E4 與 Map120 E3",
      slots: {
        "09-12": locationSlot("muofaVillageChurch", 120, 3, { status: nearAltar, allowedAllegiances: anywhere }),
        "12-15": locationSlot("muofaVillageChurch", 120, 3, { status: nearAltar, allowedAllegiances: anywhere }),
        "15-18": locationSlot("muofaVillageChurch", 120, 3, { status: nearAltar, allowedAllegiances: anywhere }),
      },
    },
  ],
});
