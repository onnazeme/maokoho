import { CharacterId } from "./profile";
import { allowAllAllegiances, defineSchedule, locationSlot, status } from "../../../game/schedule";

const anywhere = allowAllAllegiances();
const sleeping = status("character.18.presence.sleeping", "就寝中", "CE140 ID18／各宿泊先");
const resting = status("character.18.presence.resting", "宿で過ごしている", "CE140 ID18／旅キャラ日程");
const eating = status("character.18.presence.eating", "宿の食堂で食事をしている", "Map119 E22／キャラ位置設定.csv ID18");
const travelling = status("character.18.presence.travelling", "旅を続けている", "CE140 ID18／旅キャラ日程");
const atMountainPath = status("character.18.presence.mountainPath", "山道の景色を眺めている", "Map013 E7／キャラ位置設定.csv ID18 金曜");
const atSouthGate = status("character.18.presence.southGate", "町南の景色を眺めている", "Map016 E13／キャラ位置設定.csv ID18 土曜");
const atSummit = status("character.18.presence.summit", "山頂から景色を眺めている", "Map012 E5／キャラ位置設定.csv ID18 金曜");
const atForestLake = status("character.18.presence.forestLake", "湖畔を眺めている", "Map048 E4／キャラ位置設定.csv ID18 土曜");
const atEastGate = status("character.18.presence.eastGate", "景色を眺めている", "Map011 E18／キャラ位置設定.csv ID18 金曜");
const atInnFront = status("character.18.presence.innFront", "宿屋前で休んでいる", "Map004 E21／キャラ位置設定.csv ID18");

const outside = (locationId: string, mapId: number, eventId: number, currentStatus = travelling) =>
  locationSlot(locationId, mapId, eventId, { status: currentStatus, allowedAllegiances: anywhere, hiddenWhenAvoiding: true });
const lodging = (locationId: string, mapId: number, eventId: number, currentStatus = resting) =>
  locationSlot(locationId, mapId, eventId, { status: currentStatus });

export const CharacterSchedule = defineSchedule({
  characterId: CharacterId,
  sourceNote: "CE140 cmd879～1120；29處Map設定 V31；旅キャラ完整星期日程",
  base: {
    "00-06": lodging("muofaVillageInn", 119, 22, sleeping),
    "06-09": lodging("muofaVillageInn", 119, 22, eating),
    "09-12": outside("modanCityHotelDistrict", 10, 15),
    "12-15": outside("convenienceStore", 139, 5),
    "15-18": outside("modanCityShoppingStreet", 22, 0),
    "18-21": outside("modanCityPub", 127, 5),
    "21-24": lodging("targetHotelRoom", 163, 5),
  },
  overrides: [
    {
      id: "tuesday-route", priority: 10, when: { kind: "weekday", weekdays: ["tue"] }, sourceNote: "CE140 ID18 S42；Map設定",
      slots: {
        "00-06": lodging("targetHotelRoom", 163, 5, sleeping), "06-09": lodging("targetHotelRoom", 163, 5),
        "09-12": outside("modanCityHotelDistrict", 10, 15), "12-15": outside("modanCityCultureDistrict", 18, 6),
        "15-18": outside("amusementPark", 82, 4), "18-21": outside("modanCityPub", 127, 5), "21-24": lodging("targetHotelRoom", 163, 5),
      },
    },
    {
      id: "wednesday-route", priority: 10, when: { kind: "weekday", weekdays: ["wed"] }, sourceNote: "CE140 ID18 S43；Map設定",
      slots: {
        "00-06": lodging("targetHotelRoom", 163, 5, sleeping), "06-09": lodging("targetHotelRoom", 163, 5),
        "09-12": outside("portTown", 73, 9), "12-15": outside("portTownDocks", 78, 1),
        "15-18": outside("portTownWaterfrontPark", 77, 1), "18-21": outside("portTownDiner", 173, 1), "21-24": lodging("targetHotelRoom", 163, 5),
      },
    },
    {
      id: "thursday-route", priority: 10, when: { kind: "weekday", weekdays: ["thu"] }, sourceNote: "CE140 ID18 S44；Map設定",
      slots: {
        "00-06": lodging("targetHotelRoom", 163, 5, sleeping), "06-09": lodging("targetHotelRoom", 163, 5),
        "09-12": outside("hotSpringVillage", 65, 8), "12-15": outside("snowfield", 66, 1),
        "15-18": outside("iceCave", 67, 2), "18-21": outside("snowviewOpenAirBath", 61, 2), "21-24": lodging("hotSpringInn", 178, 2),
      },
    },
    {
      id: "friday-route", priority: 10, when: { kind: "weekday", weekdays: ["fri"] }, sourceNote: "CE140 ID18 S45；Map設定",
      slots: {
        "00-06": lodging("hotSpringInn", 178, 2, sleeping), "06-09": lodging("hotSpringInn", 178, 2),
        "09-12": outside("mountainPath", 13, 6, atMountainPath), "12-15": outside("quingMountainSummit", 12, 4, atSummit),
        "15-18": outside("quingTownGate", 11, 16, atEastGate), "18-21": outside("quingTown", 4, 2, atInnFront), "21-24": lodging("quingTownInn", 92, 11),
      },
    },
    {
      id: "saturday-route", priority: 10, when: { kind: "weekday", weekdays: ["sat"] }, sourceNote: "CE140 ID18 S46；Map設定",
      slots: {
        "00-06": lodging("quingTownInn", 92, 11, sleeping), "06-09": lodging("quingTownInn", 92, 11),
        "09-12": outside("quingTownGate", 16, 12, atSouthGate), "12-15": outside("forest", 26, 6),
        "15-18": outside("forestLake", 48, 5, atForestLake), "18-21": outside("quingTown", 4, 2, atInnFront), "21-24": lodging("quingTownInn", 92, 11),
      },
    },
    {
      id: "sunday-route", priority: 10, when: { kind: "weekday", weekdays: ["sun"] }, sourceNote: "CE140 ID18 S47；Map設定",
      slots: {
        "00-06": lodging("quingTownInn", 92, 11, sleeping), "06-09": lodging("quingTownInn", 92, 11),
        "09-12": outside("muofaVillageFront", 47, 6), "12-15": outside("magicResearchInstitute", 52, 6),
        "15-18": outside("beach", 55, 1), "18-21": outside("muofaVillage", 50, 7), "21-24": lodging("muofaVillageInn", 119, 22),
      },
    },
  ],
});
