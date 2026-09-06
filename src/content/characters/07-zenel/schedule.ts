import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.07.presence.sleeping", "眠っている", "Map106 E2 マップ設定：寝");
const inRoom = status("character.07.presence.inRoom", "部屋で過ごしている", "Map106 E2 マップ設定：表示位置");
const atOwnSeat = status("character.07.presence.atOwnSeat", "自分の席にいる", "Map037 E2 マップ設定：表示位置");
const nearBookshelf = status("character.07.presence.nearBookshelf", "本棚の近くにいる", "Map040 E2 マップ設定：表示位置");
const nearCounter = status("character.07.presence.nearCounter", "カウンターの近くにいる", "Map095 E1 マップ設定：表示位置");
const watchingSummit = status("character.07.presence.watchingSummit", "山頂を眺めている", "Map012 E4 マップ設定：表示位置");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID7；Map012/037/040/095/106 のマップ設定",
  base: {
    "06-09": locationSlot("zenelHouse", 106, 2, { status: inRoom }),
    "09-12": locationSlot("quingCastleFirstFloorKnightsOffice", 37, 2, { status: atOwnSeat, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "12-15": locationSlot("quingCastleFirstFloorKnightsOffice", 37, 2, { status: atOwnSeat, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("quingCastleSecondFloorLibrary", 40, 2, { status: nearBookshelf, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("quingCastleFirstFloorKnightsOffice", 37, 2, { status: atOwnSeat, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("quingTownTavern", 95, 1, { status: nearCounter, hiddenWhenAvoiding: true }),
    "00-06": locationSlot("zenelHouse", 106, 2, { status: sleeping }),
  },
  overrides: [
    {
      id: "sunday",
      priority: 10,
      when: { kind: "weekday", weekdays: ["sun"] },
      sourceNote: "S47（日）；各対象マップのマップ設定",
      slots: {
        "09-12": locationSlot("quingTownTavern", 95, 1, { status: nearCounter, hiddenWhenAvoiding: true }),
        "12-15": locationSlot("quingMountainSummit", 12, 4, { status: watchingSummit, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
        "15-18": locationSlot("quingMountainSummit", 12, 4, { status: watchingSummit, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
        "18-21": locationSlot("quingTownTavern", 95, 1, { status: nearCounter, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
        "21-24": locationSlot("zenelHouse", 106, 2, { status: inRoom }),
      },
    },
  ],
});
