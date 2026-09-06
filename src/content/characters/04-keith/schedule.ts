import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.04.presence.sleeping", "就寝中", "Map105 E7 マップ設定：寝る");
const atDesk = status("character.04.presence.atDesk", "自室にいる", "Map105 E7 マップ設定：机前");
const nearEntrance = status("character.04.presence.nearEntrance", "警備の仕事中", "Map019 E13 マップ設定：表示位置");
const eating = status("character.04.presence.eating", "食事をしている", "Map038 E5 マップ設定：食堂");
const roadside = status("character.04.presence.roadside", "街道の脇にいる", "Map011 E16 マップ設定：表示位置");
const underTree = status("character.04.presence.underTree", "木陰にいる", "Map007 E2 マップ設定：表示位置");
const lookingAtClothes = status("character.04.presence.lookingAtClothes", "服を見ている", "Map090 E4 マップ設定：表示位置");
const nearCounter = status("character.04.presence.nearCounter", "カウンターの近くにいる", "Map095 E1 マップ設定：表示位置");

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID4；Map007/011/019/038/090/095/105 のマップ設定",
  familiarSourceMapIds: [1, 9],
  base: {
    "06-09": locationSlot("keithHouse", 105, 7, { status: eating, isHome: true }),
    "09-12": locationSlot("quingCastleFirstFloorEntrance", 19, 13, { status: nearEntrance, outfitId: "2", onDuty: true, arrivalReason: "work", allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "12-15": locationSlot("quingCastleFirstFloorDiningHall", 38, 5, { status: eating, outfitId: "2", allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "15-18": locationSlot("quingTownGate", 11, 16, { status: roadside, outfitId: "2", onDuty: true, arrivalReason: "work", allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("quingCastleFirstFloorEntrance", 19, 13, { status: nearEntrance, outfitId: "2", onDuty: true, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "21-24": locationSlot("keithHouse", 105, 7, { status: atDesk, arrivalReason: "returnHome", isHome: true }),
    "00-06": locationSlot("keithHouse", 105, 7, { status: sleeping, sleeping: true, arrivalReason: "sleep", isHome: true }),
  },
  overrides: [
    {
      id: "wed-fri-holiday",
      priority: 10,
      when: { kind: "weekday", weekdays: ["wed", "fri"] },
      sourceNote: "S43/S45（水・金）；各対象マップのマップ設定",
      slots: {
        "09-12": locationSlot("forestPark", 7, 2, { status: underTree, hiddenWhenAvoiding: true }),
        "12-15": locationSlot("quingTownClothingShop", 90, 4, { status: lookingAtClothes, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
        "15-18": locationSlot("quingTownTavern", 95, 1, { status: nearCounter, hiddenWhenAvoiding: true }),
        "18-21": locationSlot("keithHouse", 105, 7, { status: atDesk, arrivalReason: "returnHome", isHome: true }),
      },
    },
  ],
});
