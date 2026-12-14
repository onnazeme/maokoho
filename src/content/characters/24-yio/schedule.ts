import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const eating = status("character.24.presence.eating", "食事をしている", "Map159 E6／キャラ位置設定.csv ID24");
const atSchool = status("character.24.presence.school", "教室で過ごしている", "Map136 E4／キャラ位置設定.csv ID24");
const atOtakuShop = status("character.24.presence.otakuShop", "店内の商品を見ている", "Map170 E7／キャラ位置設定.csv ID24");
const studying = status("character.24.presence.studying", "自宅で過ごしている", "Map159 E7／キャラ位置設定.csv ID24");
const sleeping = status("character.24.presence.sleeping", "就寝中", "Map159 E8／Map159 E5 cmd63–74：寝");

// Author-approved legacy bug correction (2026-10-04): Map159 E5 cmd29
// incorrectly ANDs mutually exclusive weekday/weekend groups. The common
// schedule resolver uses the base OR weekend override below: 平日1560／休日1260.
// Keep the original RPG Maker data read-only; do not reintroduce that predicate.

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "キャラ位置設定.csv ID24；Map136/159/170；土日行；Map159 E5 cmd29：作者確認済みAND→OR補正（平日1560／休日1260）",
  base: {
    "06-09": locationSlot("yioApartment", 159, 6, { status: eating, isHome: true }),
    "09-12": locationSlot("underclassmenClassroom", 136, 4, { status: atSchool, allowedAllegiances: anywhere }),
    "12-15": locationSlot("underclassmenClassroom", 136, 4, { status: atSchool, allowedAllegiances: anywhere }),
    "15-18": locationSlot("otakuShop", 170, 7, { status: atOtakuShop, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
    "18-21": locationSlot("yioApartment", 159, 6, { status: eating, isHome: true }),
    "21-24": locationSlot("yioRoom", 159, 7, { status: studying, isHome: true }),
    "00-06": locationSlot("yioRoom", 159, 8, { status: sleeping, sleeping: true, isHome: true }),
  },
  overrides: [{
    id: "weekend",
    priority: 10,
    when: { kind: "weekday", weekdays: ["sat", "sun"] },
    sourceNote: "キャラ位置設定.csv ID24 土日行；Map159/170；Map159 E5 cmd28–77：休日1260",
    slots: {
      "06-09": locationSlot("yioApartment", 159, 6, { status: eating, isHome: true }),
      "09-12": locationSlot("yioRoom", 159, 7, { status: studying, isHome: true }),
      "12-15": locationSlot("otakuShop", 170, 7, { status: atOtakuShop, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "15-18": locationSlot("otakuShop", 170, 7, { status: atOtakuShop, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "18-21": locationSlot("otakuShop", 170, 7, { status: atOtakuShop, allowedAllegiances: anywhere, hiddenWhenAvoiding: true }),
      "21-24": locationSlot("yioRoom", 159, 7, { status: studying, isHome: true }),
      "00-06": locationSlot("yioRoom", 159, 8, { status: sleeping, sleeping: true, isHome: true }),
    },
  }],
});
