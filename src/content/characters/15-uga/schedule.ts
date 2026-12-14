import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.15.presence.sleeping", "就寝中", "CE140 ID15／各宿泊先");
const atDiner = status("character.15.presence.diner", "飯屋で過ごしている", "CE140 ID15／Map173");
const atTownEntrance = status("character.15.presence.townEntrance", "町の入口を眺めている", "Map004 E9／キャラ位置設定.csv ID15");
const atForestPark = status("character.15.presence.forestPark", "公園を歩いている", "Map007 E8／キャラ位置設定.csv ID15");
const nearCastle = status("character.15.presence.castle", "城前を眺めている", "Map006 E11／キャラ位置設定.csv ID15");
const atTavern = status("character.15.presence.tavern", "酒場で過ごしている", "CE140 ID15／Map095");
const travelling = status("character.15.presence.travelling", "旅を続けている", "CE140 ID15／旅キャラ日程");
const atPub = status("character.15.presence.pub", "酒場の席にいる", "Map127 E3／キャラ位置設定.csv ID15");

const outside = (locationId: string, mapId: number, eventId: number, currentStatus = travelling) =>
  locationSlot(locationId, mapId, eventId, { status: currentStatus, allowedAllegiances: anywhere, hiddenWhenAvoiding: true });
const lodging = (locationId: string, mapId: number, eventId: number) =>
  locationSlot(locationId, mapId, eventId, { status: sleeping });

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "CE140 cmd533～780；31處Map設定 V31；旅キャラ完整星期日程",
  base: {
    "00-06": outside("portTownDiner", 173, 1, atDiner),
    "06-09": lodging("targetHotelRoom", 163, 5),
    "09-12": lodging("targetHotelRoom", 163, 5),
    "12-15": lodging("targetHotelRoom", 163, 5),
    "15-18": outside("quingTown", 4, 2, atTownEntrance),
    "18-21": outside("forestPark", 7, 2, atForestPark),
    "21-24": outside("quingCastleFront", 6, 15, nearCastle),
  },
  overrides: [
    {
      id: "tuesday-route", priority: 10, when: { kind: "weekday", weekdays: ["tue"] }, sourceNote: "CE140 ID15 S42；Map設定",
      slots: {
        "00-06": outside("quingTownTavern", 95, 1, atTavern),
        "06-09": lodging("quingTownInn", 92, 11), "09-12": lodging("quingTownInn", 92, 11), "12-15": lodging("quingTownInn", 92, 11),
        "15-18": outside("forest", 26, 6), "18-21": outside("forestLake", 48, 5), "21-24": outside("muofaVillage", 50, 7),
      },
    },
    {
      id: "wednesday-route", priority: 10, when: { kind: "weekday", weekdays: ["wed"] }, sourceNote: "CE140 ID15 S43；Map設定",
      slots: {
        "00-06": outside("beach", 55, 1),
        "06-09": lodging("muofaVillageInn", 119, 20), "09-12": lodging("muofaVillageInn", 119, 20), "12-15": lodging("muofaVillageInn", 119, 20),
        "15-18": outside("demonfolkVillageSquare", 56, 6), "18-21": outside("demonfolkVillageUndergroundDistrict", 57, 2), "21-24": outside("arena", 81, 2),
      },
    },
    {
      id: "thursday-route", priority: 10, when: { kind: "weekday", weekdays: ["thu"] }, sourceNote: "CE140 ID15 S44；Map設定",
      slots: {
        "00-06": outside("demonfolkVillageTeahouse", 182, 6),
        "06-09": lodging("demonfolkVillageInn", 184, 6), "09-12": lodging("demonfolkVillageInn", 184, 6), "12-15": lodging("demonfolkVillageInn", 184, 6),
        "15-18": outside("hotSpringVillage", 65, 8), "18-21": outside("snowfield", 66, 1), "21-24": outside("iceCave", 67, 2),
      },
    },
    {
      id: "friday-route", priority: 10, when: { kind: "weekday", weekdays: ["fri"] }, sourceNote: "CE140 ID15 S45；Map設定",
      slots: {
        "00-06": outside("snowviewOpenAirBath", 61, 2),
        "06-09": lodging("hotSpringInn", 178, 2), "09-12": lodging("hotSpringInn", 178, 2), "12-15": lodging("hotSpringInn", 178, 2),
        "15-18": outside("modanCityHotelDistrict", 10, 15), "18-21": outside("modanCityCultureDistrict", 18, 6), "21-24": outside("modanCityFountainPark", 49, 10),
      },
    },
    {
      id: "saturday-route", priority: 10, when: { kind: "weekday", weekdays: ["sat"] }, sourceNote: "CE140 ID15 S46；Map設定",
      slots: {
        "00-06": outside("modanCityPub", 127, 5, atPub),
        "06-09": lodging("targetHotelRoom", 163, 5), "09-12": lodging("targetHotelRoom", 163, 5), "12-15": lodging("targetHotelRoom", 163, 5),
        "15-18": outside("modanCityHotelDistrict", 10, 15), "18-21": outside("modanCityCultureDistrict", 18, 6), "21-24": outside("amusementPark", 82, 4),
      },
    },
    {
      id: "sunday-route", priority: 10, when: { kind: "weekday", weekdays: ["sun"] }, sourceNote: "CE140 ID15 S47；Map設定",
      slots: {
        "00-06": outside("modanCityPub", 127, 5, atPub),
        "06-09": lodging("targetHotelRoom", 163, 5), "09-12": lodging("targetHotelRoom", 163, 5), "12-15": lodging("targetHotelRoom", 163, 5),
        "15-18": outside("portTown", 73, 9), "18-21": outside("portTownWaterfrontPark", 77, 1), "21-24": outside("portTownDocks", 78, 1),
      },
    },
  ],
});
