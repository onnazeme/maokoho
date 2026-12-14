import { DateSceneEvent as Event4, DateSceneFlow as Flow4 } from "./date-spot-004";
import { DateSceneEvent as Event5, DateSceneFlow as Flow5 } from "./date-spot-005";
import { DateSceneEvent as Event6, DateSceneFlow as Flow6 } from "./date-spot-006";
import { DateSceneEvent as Event7, DateSceneFlow as Flow7 } from "./date-spot-007";
import { DateSceneEvent as Event8, DateSceneFlow as Flow8 } from "./date-spot-008";
import { DateSceneEvent as Event9, DateSceneFlow as Flow9 } from "./date-spot-009";
import { DateSceneEvent as Event10, DateSceneFlow as Flow10 } from "./date-spot-010";
import { DateSceneEvent as Event11, DateSceneFlow as Flow11 } from "./date-spot-011";
import { DateSceneEvent as Event13, DateSceneFlow as Flow13 } from "./date-spot-013";
import { DateSceneEvent as Event14, DateSceneFlow as Flow14 } from "./date-spot-014";
import { DateSceneEvent as Event15, DateSceneFlow as Flow15 } from "./date-spot-015";
import { DateSceneEvent as Event16, DateSceneFlow as Flow16 } from "./date-spot-016";
import { DateSceneEvent as Event17, DateSceneFlow as Flow17 } from "./date-spot-017";
import { DateSceneEvent as Event18, DateSceneFlow as Flow18 } from "./date-spot-018";
import { DateSceneEvent as Event19, DateSceneFlow as Flow19 } from "./date-spot-019";
import { DateSceneEvent as Event20, DateSceneFlow as Flow20 } from "./date-spot-020";
import { DateSceneEvent as Event21, DateSceneFlow as Flow21 } from "./date-spot-021";
import { DateSceneEvent as Event22, DateSceneFlow as Flow22 } from "./date-spot-022";
import { DateSceneEvent as Event23, DateSceneFlow as Flow23 } from "./date-spot-023";
import { DateSceneEvent as Event24, DateSceneFlow as Flow24 } from "./date-spot-024";
import { DateSceneEvent as Event25, DateSceneFlow as Flow25 } from "./date-spot-025";
import { DateSceneEvent as Event26, DateSceneFlow as Flow26 } from "./date-spot-026";
import { DateSceneEvent as Event27, DateSceneFlow as Flow27 } from "./date-spot-027";
import { DateSceneEvent as Event28, DateSceneFlow as Flow28 } from "./date-spot-028";
import { DateSceneEvent as Event29, DateSceneFlow as Flow29 } from "./date-spot-029";
import { DateSceneEvent as Event30, DateSceneFlow as Flow30 } from "./date-spot-030";
import { DateSceneEvent as Event31, DateSceneFlow as Flow31 } from "./date-spot-031";
import { DateSceneEvent as Event32, DateSceneFlow as Flow32 } from "./date-spot-032";
import { DateSceneEvent as Event33, DateSceneFlow as Flow33 } from "./date-spot-033";
import { DateSceneEvent as Event34, DateSceneFlow as Flow34 } from "./date-spot-034";
import { DateSceneEvent as Event35, DateSceneFlow as Flow35 } from "./date-spot-035";
import type { DateSceneBinding } from "../../game/dateSceneContract";

/** Explicitly source-verified entrances and cross-lock groups. */
export const DateSceneBindings: readonly DateSceneBinding[] = [
  { id: "date-spot-004", event: { ...Event4, defaultSceneId: "forestPark" }, program: Flow4, locationId: "forestPark", objectIds: ["male-deity-statue"], usedInteractionIds: ["date-spot-004"] },
  { id: "date-spot-005", event: { ...Event5, defaultSceneId: "forestPark" }, program: Flow5, locationId: "forestPark", objectIds: ["flower-bed"], usedInteractionIds: ["date-spot-005","date-spot-015"] },
  { id: "date-spot-006", event: { ...Event6, defaultSceneId: "quingMountainSummit" }, program: Flow6, locationId: "quingMountainSummit", objectIds: ["summit-cliff"], usedInteractionIds: ["date-spot-006"] },
  { id: "date-spot-007", event: { ...Event7, defaultSceneId: "quingMountainSummit" }, program: Flow7, locationId: "quingMountainSummit", objectIds: ["legendary-tree"], usedInteractionIds: ["date-spot-007"] },
  { id: "date-spot-008", event: { ...Event8, defaultSceneId: "mountainPath" }, program: Flow8, locationId: "mountainPath", objectIds: ["mountain-mushroom"], usedInteractionIds: ["date-spot-008","date-spot-017"] },
  { id: "date-spot-009", event: { ...Event9, defaultSceneId: "modanCityResidentialDistrict" }, program: Flow9, locationId: "modanCityResidentialDistrict", objectIds: ["takoyaki-stall"], usedInteractionIds: ["date-spot-009"] },
  { id: "date-spot-010", event: { ...Event10, defaultSceneId: "modanCityCultureDistrict" }, program: Flow10, locationId: "modanCityCultureDistrict", objectIds: ["enter-liveTheater"], usedInteractionIds: ["date-spot-010"] },
  { id: "date-spot-011", event: { ...Event11, defaultSceneId: "castleFront" }, program: Flow11, locationId: "castleFront", objectIds: ["dragon-statue"], usedInteractionIds: ["date-spot-011","date-spot-023"] },
  { id: "date-spot-013", event: { ...Event13, defaultSceneId: "modanCityShoppingStreet" }, program: Flow13, locationId: "modanCityShoppingStreet", objectIds: ["boutique"], usedInteractionIds: ["date-spot-013"] },
  { id: "date-spot-014", event: { ...Event14, defaultSceneId: "modanCityShoppingStreet" }, program: Flow14, locationId: "modanCityShoppingStreet", objectIds: ["light-meal-stall"], usedInteractionIds: ["date-spot-014"] },
  { id: "date-spot-015", event: { ...Event15, defaultSceneId: "modanCityHospitalDistrict" }, program: Flow15, locationId: "modanCityHospitalDistrict", objectIds: ["hospital-flower-bed"], usedInteractionIds: ["date-spot-005","date-spot-015"] },
  { id: "date-spot-016", event: { ...Event16, defaultSceneId: "modanCityHospitalDistrict" }, program: Flow16, locationId: "modanCityHospitalDistrict", objectIds: ["healing-deity-statue"], usedInteractionIds: ["date-spot-016"] },
  { id: "date-spot-017", event: { ...Event17, defaultSceneId: "forest" }, program: Flow17, locationId: "forest", objectIds: ["forest-mushroom"], usedInteractionIds: ["date-spot-008","date-spot-017"] },
  { id: "date-spot-018", event: { ...Event18, defaultSceneId: "quingCastleSecondFloorGarden" }, program: Flow18, locationId: "quingCastleSecondFloorGarden", objectIds: ["castle-flower-bed"], usedInteractionIds: ["date-spot-018"] },
  { id: "date-spot-019", event: { ...Event19, defaultSceneId: "forestLake" }, program: Flow19, locationId: "forestLake", objectIds: ["lake-waterfall"], usedInteractionIds: ["date-spot-019"] },
  { id: "date-spot-020", event: { ...Event20, defaultSceneId: "forestLake" }, program: Flow20, locationId: "forestLake", objectIds: ["lake-date-spot"], usedInteractionIds: ["date-spot-020"] },
  { id: "date-spot-021", event: { ...Event21, defaultSceneId: "modanCityFountainPark" }, program: Flow21, locationId: "modanCityFountainPark", objectIds: ["fountain"], usedInteractionIds: ["date-spot-021"] },
  { id: "date-spot-022", event: { ...Event22, defaultSceneId: "modanCityFountainPark" }, program: Flow22, locationId: "modanCityFountainPark", objectIds: ["playground-slide","playground-swing"], usedInteractionIds: ["date-spot-022"], entranceScenarios: { "playground-slide": 0, "playground-swing": 1 } },
  { id: "date-spot-023", event: { ...Event23, defaultSceneId: "magicResearchInstitute" }, program: Flow23, locationId: "magicResearchInstitute", objectIds: ["institute-dragon-statue"], usedInteractionIds: ["date-spot-011","date-spot-023"] },
  { id: "date-spot-024", event: { ...Event24, defaultSceneId: "mountainCave" }, program: Flow24, locationId: "mountainCave", objectIds: ["cave-depths"], usedInteractionIds: ["date-spot-024"] },
  { id: "date-spot-025", event: { ...Event25, defaultSceneId: "beach" }, program: Flow25, locationId: "beach", objectIds: ["beach-date-spot"], usedInteractionIds: ["date-spot-025"] },
  { id: "date-spot-026", event: { ...Event26, defaultSceneId: "demonfolkVillageUndergroundDistrict" }, program: Flow26, locationId: "demonfolkVillageUndergroundDistrict", objectIds: ["equipment-shop"], usedInteractionIds: ["date-spot-026"] },
  { id: "date-spot-027", event: { ...Event27, defaultSceneId: "demonfolkVillageUndergroundDistrict" }, program: Flow27, locationId: "demonfolkVillageUndergroundDistrict", objectIds: ["weapon-shop"], usedInteractionIds: ["date-spot-027"] },
  { id: "date-spot-028", event: { ...Event28, defaultSceneId: "poisonCave" }, program: Flow28, locationId: "poisonCave", objectIds: ["mysterious-plant"], usedInteractionIds: ["date-spot-028"] },
  { id: "date-spot-029", event: { ...Event29, defaultSceneId: "hotSpringFacility" }, program: Flow29, locationId: "hotSpringFacility", objectIds: ["mixed-bath", "travel-to-mensBath", "travel-to-womensBath", "travel-to-snowviewOpenAirBath"], usedInteractionIds: ["date-spot-029"] },
  { id: "date-spot-030", event: { ...Event30, defaultSceneId: "portTownWaterfrontPark" }, program: Flow30, locationId: "portTownWaterfrontPark", objectIds: ["waterfront-monument"], usedInteractionIds: ["date-spot-030"] },
  { id: "date-spot-031", event: { ...Event31, defaultSceneId: "portTownDocks" }, program: Flow31, locationId: "portTownDocks", objectIds: ["dock-date-spot"], usedInteractionIds: ["date-spot-031"] },
  { id: "date-spot-032", event: { ...Event32, defaultSceneId: "amusementPark" }, program: Flow32, locationId: "amusementPark", objectIds: ["haunted-house"], usedInteractionIds: ["date-spot-032"] },
  { id: "date-spot-033", event: { ...Event33, defaultSceneId: "amusementPark" }, program: Flow33, locationId: "amusementPark", objectIds: ["movie-theater"], usedInteractionIds: ["date-spot-033"] },
  { id: "date-spot-034", event: { ...Event34, defaultSceneId: "amusementPark" }, program: Flow34, locationId: "amusementPark", objectIds: ["roller-coaster"], usedInteractionIds: ["date-spot-034"] },
  { id: "date-spot-035", event: { ...Event35, defaultSceneId: "quingTownClothingShop" }, program: Flow35, locationId: "quingTownClothingShop", objectIds: ["clothing-display"], usedInteractionIds: ["date-spot-035"] },
];
