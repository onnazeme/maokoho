import type { CharacterExistence, ProgressValue } from "./state";
import type { WorldClock } from "./time";

/** Former basement saves now open the actual training room under the same ID. */
export const TRAINING_ROOM_LOCATION_ID = "haremBasement";

export type Atmosphere =
  | "normal"
  | "happy"
  | "romantic"
  | "desire"
  | "sad"
  | "awkward"
  | "fear";

export interface CharacterPresence {
  id: string;
  name: string;
  portraitLabel: string;
  portraitImage?: string;
  portraitVariant?: string;
  status?: string;
  statusKey?: string;
}

export interface LegacyContentSource {
  mapId: number;
  eventId: number;
  note?: string;
}

export interface FunctionalNpcPresence {
  id: string;
  name: string;
  presentation: "text" | "portrait";
  actionLabel: string;
  storyEventId: string;
  portraitLabel?: string;
  portraitImage?: string;
  status?: string;
  source?: LegacyContentSource;
}

export interface BystanderTurn {
  speakerKey: string;
  speaker: string;
  textKey: string;
  text: string;
}

export type BystanderCondition =
  | { kind: "companion"; characterIds: readonly string[] }
  | { kind: "bystanderLatch"; sourceId: string; active: boolean }
  | { kind: "always" }
  | { kind: "never" }
  | {
      kind: "all";
      conditions: readonly BystanderCondition[];
    }
  | {
      kind: "any";
      conditions: readonly BystanderCondition[];
    }
  | {
      kind: "not";
      condition: BystanderCondition;
    }
  | {
      kind: "timeBand";
      operator: "in" | "notIn";
      timeBands: readonly WorldClock["timeBand"][];
    }
  | {
      kind: "weekday";
      operator: "equals" | "notEquals";
      weekdays: readonly WorldClock["weekdayId"][];
    }
  | {
      /** Legacy Map048: V158 is fixed for the day and selects lake pairs by modulo. */
      kind: "dailyRandomModulo";
      modulus: number;
      remainders: readonly number[];
    }
  | {
      /** One legacy map-entry random selector shared by every linked bystander branch. */
      kind: "locationVisitRandomModulo";
      selectorKey: string;
      modulus: number;
      remainders: readonly number[];
    }
  | {
      kind: "worldEventProgress";
      key: string;
      operator: "equals" | "notEquals";
      value: ProgressValue;
    }
  | {
      kind: "characterEventProgress";
      characterId: string;
      key: string;
      operator: "equals" | "notEquals";
      value: ProgressValue;
    }
  | {
      kind: "characterRelationship";
      characterId: string;
      key: "acquainted" | "hasBeenPlayerServant" | "avoidsProtagonist";
      operator: "equals" | "notEquals";
      value: boolean;
    }
  | {
      kind: "characterActivity";
      characterId: string;
      key: "inTrainingRoom";
      operator: "equals" | "notEquals";
      value: boolean;
    }
  | {
      kind: "characterExistence";
      characterId: string;
      operator: "equals" | "notEquals";
      value: CharacterExistence;
    }
  | {
      kind: "characterLocation";
      characterId: string;
      locationId: string;
      operator: "equals" | "notEquals";
    }
  | {
      /** Legacy V31/V32/V33: the character occupies this map's numbered presence slot. */
      kind: "characterLocationSlot";
      characterId: string;
      locationId: string;
      slot: 1 | 2 | 3;
      operator: "equals" | "notEquals";
    }
  | {
      /** Extensible data-only comparison for future named GameState fields. */
      kind: "stateValue";
      path: readonly (string | number)[];
      operator:
        | "equals"
        | "notEquals"
        | "greaterThan"
        | "greaterThanOrEqual"
        | "lessThan"
        | "lessThanOrEqual"
        | "in"
        | "notIn";
      value: ProgressValue | readonly ProgressValue[];
    };

export type BystanderEffect = { kind: "setBystanderLatch"; sourceId: string } | {
  kind: "setWorldEventProgress";
  key: string;
  value: ProgressValue;
};

export interface BystanderConversation {
  /** Stable internal key. Author-facing tools must not use list positions as identity. */
  id: string;
  /** The complete eligibility rule for this one atomic draw item, including time. */
  when: BystanderCondition;
  turns: readonly BystanderTurn[];
  effects?: readonly BystanderEffect[];
}

export interface Destination {
  id: string;
  /** Stable translation key, scoped by the source location. */
  labelKey: string;
  label: string;
  locationId?: string;
  carriage?: boolean;
}

export interface LocationObject {
  id: string;
  name: string;
  icon: string;
  dateInteraction?: boolean;
  source?: LegacyContentSource;
}

export interface LocationDefinition {
  id: string;
  /** Canonical, post-acquaintance name. */
  name: string;
  /** Optional pre-acquaintance presentation, scoped to the associated character. */
  unrecognizedDisplay?: {
    characterId: string;
    name: string;
  };
  banner: string;
  atmosphere: Atmosphere;
  /** Private homes, personal rooms and guest rooms use direct-listening copy. */
  spaceType?: "public" | "private";
  travelDestinations: readonly Destination[];
  venues: readonly Destination[];
  functionalNpcs: readonly FunctionalNpcPresence[];
  bystanderConversations: readonly BystanderConversation[];
  objects: readonly LocationObject[];
  sourceMapIds?: readonly number[];
}

const placeholder = assetUrl("placeholders/location-placeholder.svg");
const locationDefinitions: Record<string, LocationDefinition> = {
  castleFront: {
    id: "castleFront",
    name: "魔王城前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-demonVillageNorth", labelKey: "destination.castleFront.travel-to-demonVillageNorth", locationId: "demonVillageNorth", label: "中央街道へ" },
    ],
    venues: [
      {
        id: "castle-entrance", labelKey: "destination.castleFront.castle-entrance",
        locationId: "castleEntrance",
        label: "魔王城に入る",
      },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      {
        id: "demonfolk-monster-statue",
        name: "魔族と魔物の像",
        icon: "像",
        dateInteraction: true,
        source: { mapId: 21, eventId: 16, note: "魔族と魔物の像" },
      },
      {
        id: "dragon-statue",
        name: "魔竜の像",
        icon: "像",
        source: { mapId: 21, eventId: 18, note: "魔竜の像" },
      },
    ],
    sourceMapIds: [21],
  },
  maitHome: {
    id: "maitHome",
    name: "マイトの家",
    unrecognizedDisplay: { characterId: "03", name: "民家" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-maitRoom", labelKey: "destination.maitHome.enter-maitRoom", locationId: "maitRoom", label: "マイトの部屋へ" },
      { id: "back-to-residential-from-mait", labelKey: "destination.maitHome.back-to-residential-from-mait", locationId: "quingTownResidentialDistrict", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [102],
  },
  quingTownTavernFront: {
    id: "quingTownTavernFront",
    name: "クイング町 商業区",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      {
        id: "to-residential-district", labelKey: "destination.quingTownTavernFront.to-residential-district",
        locationId: "quingTownResidentialDistrict",
        label: "居住区へ",
      },
      { id: "to-quing-castle-front", labelKey: "destination.quingTownTavernFront.to-quing-castle-front", locationId: "quingCastleFront", label: "王城へ" },
      { id: "back-to-inn-front", labelKey: "destination.quingTownTavernFront.back-to-inn-front", locationId: "quingTown", label: "宿屋・町外へ" },
      {
        id: "to-brothel-front", labelKey: "destination.quingTownTavernFront.to-brothel-front",
        locationId: "quingTownBrothelFront",
        label: "唱館・スラムへ",
      },
    ],
    venues: [
      { id: "enter-tavern", labelKey: "destination.quingTownTavernFront.enter-tavern", locationId: "quingTownTavern", label: "酒場に入る" },
      { id: "enter-clothing-shop", labelKey: "destination.quingTownTavernFront.enter-clothing-shop", locationId: "quingTownClothingShop", label: "服屋に入る" },
      { id: "enter-church", labelKey: "destination.quingTownTavernFront.enter-church", locationId: "quingTownChurch", label: "教会に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [1],
  },
  quingTownGate: {
    id: "quingTownGate",
    name: "クイング町前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "enter-quing-town", labelKey: "destination.quingTownGate.enter-quing-town", locationId: "quingTown", label: "クイング町に入る" },
      { id: "to-mountain-path", labelKey: "destination.quingTownGate.to-mountain-path", locationId: "mountainPath", label: "山道へ" },
      { id: "to-poison-cave-front", labelKey: "destination.quingTownGate.to-poison-cave-front", locationId: "poisonCaveFront", label: "クイング街道へ" },
      { id: "to-forest", labelKey: "destination.quingTownGate.to-forest", locationId: "forest", label: "森へ" },
    ],
    venues: [{ id: "enter-ranch", labelKey: "destination.quingTownGate.enter-ranch", locationId: "ranch", label: "牧場を訪ねる" }],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [11, 16],
  },
  quingTownInn: {
    id: "quingTownInn",
    name: "クイング町 宿屋",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "leave-inn", labelKey: "destination.quingTownInn.leave-inn", locationId: "quingTown", label: "宿屋を出る" },
      { id: "to-forest-park-from-inn", labelKey: "destination.quingTownInn.to-forest-park-from-inn", locationId: "forestPark", label: "森林公園へ" },
      { id: "to-inn-east", labelKey: "destination.quingTownInn.to-inn-east", locationId: "quingTownInnEast", label: "東側へ" },
      { id: "to-inn-west", labelKey: "destination.quingTownInn.to-inn-west", locationId: "quingTownInnWest", label: "西側へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [92],
  },
  quingTownResidentialDistrict: {
    id: "quingTownResidentialDistrict",
    name: "クイング町 居住区",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "to-quing-castle-from-residential", labelKey: "destination.quingTownResidentialDistrict.to-quing-castle-from-residential", locationId: "quingCastleFront", label: "王城へ" },
      { id: "to-inn-front-from-residential", labelKey: "destination.quingTownResidentialDistrict.to-inn-front-from-residential", locationId: "quingTown", label: "宿屋・町外へ" },
      {
        id: "back-to-tavern-front-from-residential", labelKey: "destination.quingTownResidentialDistrict.back-to-tavern-front-from-residential",
        locationId: "quingTownTavernFront",
        label: "商業区へ",
      },
      { id: "to-forest-park-from-residential", labelKey: "destination.quingTownResidentialDistrict.to-forest-park-from-residential", locationId: "forestPark", label: "森林公園へ" },
    ],
    venues: [
      { id: "enter-mait-house", labelKey: "destination.quingTownResidentialDistrict.enter-mait-house", locationId: "maitHome", label: "マイトの家を訪ねる" },
      { id: "enter-keith-house", labelKey: "destination.quingTownResidentialDistrict.enter-keith-house", locationId: "keithHouse", label: "キースの家を訪ねる" },
      { id: "enter-zenel-house", labelKey: "destination.quingTownResidentialDistrict.enter-zenel-house", locationId: "zenelHouse", label: "ゼネルの家を訪ねる" },
      { id: "enter-airi-house", labelKey: "destination.quingTownResidentialDistrict.enter-airi-house", locationId: "airiHouse", label: "アイリの家を訪ねる" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [9],
  },
  mountainPath: {
    id: "mountainPath",
    name: "山道",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "to-summit-front", labelKey: "destination.mountainPath.to-summit-front", locationId: "summitFront", label: "山頂前へ" },
    { id: "back-to-quing-town-gate-from-mountain", labelKey: "destination.mountainPath.back-to-quing-town-gate-from-mountain", locationId: "quingTownGate", label: "クイング町前へ" },
  ],
    venues: [{ id: "enter-mountain-cave", labelKey: "destination.mountainPath.enter-mountain-cave", locationId: "mountainCave", label: "山の洞窟に入る" }],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "mountain-mushroom", name: "キノコ", icon: "茸", source: { mapId: 13, eventId: 11, note: "キノコ（内容）" } },
    ],
    sourceMapIds: [13],
  },
  quingTownBrothelFront: {
    id: "quingTownBrothelFront",
    name: "クイング町 唱館前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      {
        id: "back-to-tavern-front-from-brothel", labelKey: "destination.quingTownBrothelFront.back-to-tavern-front-from-brothel",
        locationId: "quingTownTavernFront",
        label: "商業区へ",
      },
      { id: "travel-to-quingTownSlums", labelKey: "destination.quingTownBrothelFront.travel-to-quingTownSlums", locationId: "quingTownSlums", label: "スラムへ" },
    ],
    venues: [{ id: "enter-brothel-reception", labelKey: "destination.quingTownBrothelFront.enter-brothel-reception", locationId: "brothelReception", label: "唱館に入る" }],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [25],
  },
  forest: {
    id: "forest",
    name: "森",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-quing-town-gate-from-forest", labelKey: "destination.forest.back-to-quing-town-gate-from-forest", locationId: "quingTownGate", label: "クイング町前へ" },
    { id: "to-muofa-village-front", labelKey: "destination.forest.to-muofa-village-front", locationId: "muofaVillageFront", label: "ムオファ村前へ" },
    { id: "to-forest-lake", labelKey: "destination.forest.to-forest-lake", locationId: "forestLake", label: "森の湖へ" },
  ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "forest-mushroom", name: "キノコ", icon: "茸", source: { mapId: 26, eventId: 13, note: "キノコ（内容）" } },
    ],
    sourceMapIds: [26],
  },
  muofaVillageFront: {
    id: "muofaVillageFront",
    name: "ムオファ村前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-forest-from-muofa-front", labelKey: "destination.muofaVillageFront.back-to-forest-from-muofa-front", locationId: "forest", label: "森へ" },
  ],
    venues: [{ id: "enter-muofa-village", labelKey: "destination.muofaVillageFront.enter-muofa-village", locationId: "muofaVillage", label: "ムオファ村に入る" }],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [47],
  },
  forestLake: {
    id: "forestLake",
    name: "森の湖",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-forest-from-lake", labelKey: "destination.forestLake.back-to-forest-from-lake", locationId: "forest", label: "森へ" },
  ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "lake-waterfall", name: "小さな滝", icon: "滝", dateInteraction: true, source: { mapId: 48, eventId: 1, note: "小さな滝" } },
      { id: "lake-date-spot", name: "森の湖のスポット", icon: "湖", dateInteraction: true, source: { mapId: 48, eventId: 12, note: "森の湖のスポット" } },
    ],
    sourceMapIds: [48],
  },
  ranch: {
    id: "ranch",
    name: "牧場",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-quing-town-gate-from-ranch", labelKey: "destination.ranch.back-to-quing-town-gate-from-ranch", locationId: "quingTownGate", label: "クイング町前へ" },
  ],
    venues: [{ id: "enter-coco-house", labelKey: "destination.ranch.enter-coco-house", locationId: "cocoHouse", label: "ココの家を訪ねる" }],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [51],
  },
  poisonCaveFront: {
    id: "poisonCaveFront",
    name: "クイング街道",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-quing-town-gate-from-poison-cave", labelKey: "destination.poisonCaveFront.back-to-quing-town-gate-from-poison-cave", locationId: "quingTownGate", label: "クイング町前へ" },
    { id: "to-demon-village-north", labelKey: "destination.poisonCaveFront.to-demon-village-north", locationId: "demonVillageNorth", label: "中央街道へ" },
  ],
    venues: [{ id: "enter-poison-cave", labelKey: "destination.poisonCaveFront.enter-poison-cave", locationId: "poisonCave", label: "毒の洞窟に入る" }],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [53],
  },
  quingTownClothingShop: {
    id: "quingTownClothingShop",
    name: "クイング町 服屋",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [{ id: "back-to-tavern-front-from-clothing", labelKey: "destination.quingTownClothingShop.back-to-tavern-front-from-clothing", locationId: "quingTownTavernFront", label: "服屋を出る" }],
    venues: [{ id: "enter-niina-room", labelKey: "destination.quingTownClothingShop.enter-niina-room", locationId: "niinaRoom", label: "ニーナの自室を訪ねる" }],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [{ id: "clothing-display", name: "服を見る", icon: "服", dateInteraction: true, source: { mapId: 90, eventId: 17, note: "服屋で服を見る" } }],
    sourceMapIds: [90],
  },
  quingTownInnEast: {
    id: "quingTownInnEast",
    name: "宿屋 東側",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [{ id: "back-to-inn-from-east-side", labelKey: "destination.quingTownInnEast.back-to-inn-from-east-side", locationId: "quingTownInn", label: "宿屋へ" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [93],
  },
  quingTownInnWest: {
    id: "quingTownInnWest",
    name: "宿屋 西側",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [{ id: "back-to-inn-from-west-side", labelKey: "destination.quingTownInnWest.back-to-inn-from-west-side", locationId: "quingTownInn", label: "宿屋へ" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [94],
  },
  quingTownTavern: {
    id: "quingTownTavern",
    name: "クイング町 酒場",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-tavern-front-from-tavern", labelKey: "destination.quingTownTavern.back-to-tavern-front-from-tavern", locationId: "quingTownTavernFront", label: "酒場を出る" },
  ],
    venues: [{ id: "enter-tavern-warehouse", labelKey: "destination.quingTownTavern.enter-tavern-warehouse", locationId: "quingTownTavernWarehouse", label: "倉庫に入る" }],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [95],
  },
  quingTownChurch: {
    id: "quingTownChurch",
    name: "クイング町 教会",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-tavern-front-from-church", labelKey: "destination.quingTownChurch.back-to-tavern-front-from-church", locationId: "quingTownTavernFront", label: "外に出る" },
  ],
    venues: [
    { id: "enter-church-warehouse", labelKey: "destination.quingTownChurch.enter-church-warehouse", locationId: "quingTownChurchWarehouse", label: "倉庫に入る" },
    { id: "enter-brother-room", labelKey: "destination.quingTownChurch.enter-brother-room", locationId: "brothersRoom", label: "ブラザーの部屋に入る" },
  ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [96],
  },
  summitFront: {
    id: "summitFront",
    name: "山頂前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-quingMountainSummit", labelKey: "destination.summitFront.travel-to-quingMountainSummit", locationId: "quingMountainSummit", label: "クイング山頂へ" },
      { id: "back-to-mountain-path-from-summit", labelKey: "destination.summitFront.back-to-mountain-path-from-summit", locationId: "mountainPath", label: "山道へ" },
    ],
    venues: [
      { id: "enter-banditHideout", labelKey: "destination.summitFront.enter-banditHideout", locationId: "banditHideout", label: "山賊のアジトを訪ねる" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [15],
  },
  quingTownSlums: {
    id: "quingTownSlums",
    name: "クイング町 スラム",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-brothel-front-from-slums", labelKey: "destination.quingTownSlums.back-to-brothel-front-from-slums", locationId: "quingTownBrothelFront", label: "唱館前へ" },
  ],
    venues: [
      { id: "enter-kiyaShack", labelKey: "destination.quingTownSlums.enter-kiyaShack", locationId: "kiyaShack", label: "キアの寝床を訪ねる" },
      { id: "enter-mumuHouse", labelKey: "destination.quingTownSlums.enter-mumuHouse", locationId: "mumuHouse", label: "ムムの家を訪ねる" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [27],
  },
  demonVillageNorth: {
    id: "demonVillageNorth",
    name: "中央街道",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "back-to-demon-castle-front", labelKey: "destination.demonVillageNorth.back-to-demon-castle-front", locationId: "castleFront", label: "魔王城前へ" },
      { id: "back-to-poison-cave-front-from-demon-village", labelKey: "destination.demonVillageNorth.back-to-poison-cave-front-from-demon-village", locationId: "poisonCaveFront", label: "クイング街道へ" },
      { id: "travel-to-modanRoad", labelKey: "destination.demonVillageNorth.travel-to-modanRoad", locationId: "modanRoad", label: "モダン街道へ" },
    ],
    venues: [
      { id: "travel-to-demonfolkVillageSquare", labelKey: "destination.demonVillageNorth.travel-to-demonfolkVillageSquare", locationId: "demonfolkVillageSquare", label: "魔族村を訪ねる" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [45],
  },
  mountainCave: {
    id: "mountainCave",
    name: "山の洞窟",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-mountain-path-from-cave", labelKey: "destination.mountainCave.back-to-mountain-path-from-cave", locationId: "mountainPath", label: "洞窟を出る" },
  ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [{ id: "cave-depths", name: "山の洞窟の奥", icon: "洞", dateInteraction: true, source: { mapId: 54, eventId: 4, note: "洞窟の奥へ進む" } }],
    sourceMapIds: [54],
  },
  poisonCave: {
    id: "poisonCave",
    name: "毒の洞窟",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-poison-cave-front", labelKey: "destination.poisonCave.back-to-poison-cave-front", locationId: "poisonCaveFront", label: "洞窟を出る" },
  ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "mysterious-plant", name: "謎の植物", icon: "植物", source: { mapId: 59, eventId: 4, note: "謎の植物" } },
    ],
    sourceMapIds: [59],
  },
  muofaVillage: {
    id: "muofaVillage",
    name: "ムオファ村",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-muofa-village-front", labelKey: "destination.muofaVillage.back-to-muofa-village-front", locationId: "muofaVillageFront", label: "ムオファ村前へ" },
  ],
    venues: [
      { id: "enter-magicResearchInstitute", labelKey: "destination.muofaVillage.enter-magicResearchInstitute", locationId: "magicResearchInstitute", label: "魔道研究所に入る" },
      { id: "enter-beach", labelKey: "destination.muofaVillage.enter-beach", locationId: "beach", label: "海水浴場に入る" },
      { id: "enter-muofaVillageInn", labelKey: "destination.muofaVillage.enter-muofaVillageInn", locationId: "muofaVillageInn", label: "ムオファ村 宿屋に入る" },
      { id: "enter-muofaVillageChurch", labelKey: "destination.muofaVillage.enter-muofaVillageChurch", locationId: "muofaVillageChurch", label: "ムオファ村の教会に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [50],
  },
  niinaRoom: {
    id: "niinaRoom",
    name: "ニーナの自室",
    unrecognizedDisplay: { characterId: "08", name: "店主の私室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
    { id: "back-to-clothing-shop-from-niina", labelKey: "destination.niinaRoom.back-to-clothing-shop-from-niina", locationId: "quingTownClothingShop", label: "部屋を出る" },
  ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [100],
  },
  quingTownTavernWarehouse: {
    id: "quingTownTavernWarehouse",
    name: "クイング町 酒場 倉庫",
    spaceType: "private",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-tavern-from-warehouse", labelKey: "destination.quingTownTavernWarehouse.back-to-tavern-from-warehouse", locationId: "quingTownTavern", label: "倉庫を出る" },
  ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [91],
  },
  quingTownChurchWarehouse: {
    id: "quingTownChurchWarehouse",
    name: "クイング町 教会 倉庫",
    spaceType: "private",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
    { id: "back-to-church-from-warehouse", labelKey: "destination.quingTownChurchWarehouse.back-to-church-from-warehouse", locationId: "quingTownChurch", label: "倉庫を出る" },
  ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [98],
  },
  brothersRoom: {
    id: "brothersRoom",
    name: "ブラザーの部屋",
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
    { id: "back-to-church-from-brother-room", labelKey: "destination.brothersRoom.back-to-church-from-brother-room", locationId: "quingTownChurch", label: "部屋を出る" },
  ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [99],
  },
  keithHouse: {
    id: "keithHouse",
    name: "キースの家",
    unrecognizedDisplay: { characterId: "04", name: "民家" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-keithRoom", labelKey: "destination.keithHouse.enter-keithRoom", locationId: "keithRoom", label: "キースの部屋へ" },
      { id: "back-to-residential-from-keith", labelKey: "destination.keithHouse.back-to-residential-from-keith", locationId: "quingTownResidentialDistrict", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [105],
  },
  zenelHouse: {
    id: "zenelHouse",
    name: "ゼネルの家",
    unrecognizedDisplay: { characterId: "07", name: "民家" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
    { id: "back-to-residential-from-zenel", labelKey: "destination.zenelHouse.back-to-residential-from-zenel", locationId: "quingTownResidentialDistrict", label: "外に出る" },
  ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [106],
  },
  airiHouse: {
    id: "airiHouse",
    name: "アイリの家",
    unrecognizedDisplay: { characterId: "10", name: "豪邸" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "back-to-residential-from-airi", labelKey: "destination.airiHouse.back-to-residential-from-airi", locationId: "quingTownResidentialDistrict", label: "外に出る" },
      { id: "travel-to-mansionKitchen", labelKey: "destination.airiHouse.travel-to-mansionKitchen", locationId: "mansionKitchen", label: "厨房へ" },
    ],
    venues: [
      { id: "travel-to-airiRoom", labelKey: "destination.airiHouse.travel-to-airiRoom", locationId: "airiRoom", label: "アイリの部屋へ" },
      { id: "travel-to-meiRoom", labelKey: "destination.airiHouse.travel-to-meiRoom", locationId: "meiRoom", label: "メイの部屋へ" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [108],
  },
  cocoHouse: {
    id: "cocoHouse",
    name: "ココの家",
    unrecognizedDisplay: { characterId: "42", name: "牧場の家" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-cocoRoom", labelKey: "destination.cocoHouse.enter-cocoRoom", locationId: "cocoRoom", label: "ココの部屋へ" },
      { id: "back-to-ranch-from-coco", labelKey: "destination.cocoHouse.back-to-ranch-from-coco", locationId: "ranch", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [114],
  },
  castleEntrance: {
    id: "castleEntrance",
    name: "魔王城 エントランス",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "leave-castle", labelKey: "destination.castleEntrance.leave-castle", locationId: "castleFront", label: "魔王城を出る" },
      { id: "to-harem", labelKey: "destination.castleEntrance.to-harem", locationId: "haremGreatHall", label: "自分のハーレムへ" },
    ],
    venues: [
      { id: "travel-to-demonCastleDemonLordChamber", labelKey: "destination.castleEntrance.travel-to-demonCastleDemonLordChamber", locationId: "demonCastleDemonLordChamber", label: "魔王の部屋へ" },
    ],
    functionalNpcs: [
      {
        id: "guide",
        name: "城の案内係",
        presentation: "text",
        actionLabel: "説明係の召使に話しかける",
        storyEventId: "castle-guide-tutorial",
        source: { mapId: 5, eventId: 20, note: "説明用の召使" },
      },
    ],
    bystanderConversations: [],
    objects: [
      {
        id: "demonfolk-monster-statue",
        name: "魔族と魔物の像",
        icon: "像",
        dateInteraction: true,
        source: { mapId: 5, eventId: 22, note: "魔族と魔物の像" },
      },
    ],
    sourceMapIds: [5],
  },
  haremGreatHall: {
    id: "haremGreatHall",
    name: "ハーレム 大広間",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "back-to-castle-entrance", labelKey: "destination.haremGreatHall.back-to-castle-entrance", locationId: "castleEntrance", label: "エントランスへ" },
      { id: "to-harem-servant-residence", labelKey: "destination.haremGreatHall.to-harem-servant-residence", locationId: "haremServantResidence", label: "シモベ居住棟へ" },
    ],
    venues: [
      { id: "to-harem-master-chamber", labelKey: "destination.haremGreatHall.to-harem-master-chamber", locationId: "haremMasterChamber", label: "自分の部屋へ" },
      { id: "to-harem-basement", labelKey: "destination.haremGreatHall.to-harem-basement", locationId: "haremBasement", label: "地下調教室" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  haremMasterChamber: {
    id: "haremMasterChamber",
    name: "ハーレム 主室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [{ id: "back-to-harem-great-hall", labelKey: "destination.haremMasterChamber.back-to-harem-great-hall", locationId: "haremGreatHall", label: "部屋を出る" }],
    venues: [{ id: "master-bed-training", labelKey: "destination.haremMasterChamber.master-bed-training", label: "ベッド" }],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  haremServantResidence: {
    id: "haremServantResidence",
    name: "ハーレム シモベ居住棟",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [{ id: "back-to-harem-great-hall", labelKey: "destination.haremServantResidence.back-to-harem-great-hall", locationId: "haremGreatHall", label: "居住棟を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  haremBasement: {
    id: "haremBasement",
    name: "地下調教室",
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  quingTown: {
    id: "quingTown",
    name: "クイング町 宿屋前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      {
        id: "to-tavern-front", labelKey: "destination.quingTown.to-tavern-front",
        locationId: "quingTownTavernFront",
        label: "商業区へ",
      },
      { id: "to-residential-district", labelKey: "destination.quingTown.to-residential-district", locationId: "quingTownResidentialDistrict", label: "居住区へ" },
      { id: "to-quing-castle-front", labelKey: "destination.quingTown.to-quing-castle-front", locationId: "quingCastleFront", label: "王城へ" },
      {
        id: "to-quing-town-gate", labelKey: "destination.quingTown.to-quing-town-gate",
        locationId: "quingTownGate",
        label: "町を出る",
      },
    ],
    venues: [
      { id: "enter-inn", labelKey: "destination.quingTown.enter-inn", locationId: "quingTownInn", label: "宿屋に入る" },
      { id: "carriage", labelKey: "destination.quingTown.carriage", label: "馬車に乗る", carriage: true },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      {
        id: "hero-statue",
        name: "勇者像",
        icon: "像",
        dateInteraction: true,
        source: { mapId: 4, eventId: 13, note: "勇者の像" },
      },
      {
        id: "small-pond",
        name: "小さな池",
        icon: "池",
        dateInteraction: true,
        source: { mapId: 4, eventId: 4, note: "小さな池" },
      },
    ],
    sourceMapIds: [4],
  },
  quingCastleFront: {
    id: "quingCastleFront",
    name: "クイング城前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-quingTown", labelKey: "destination.quingCastleFront.travel-to-quingTown", locationId: "quingTown", label: "宿屋・町外へ" },
      { id: "travel-to-quingTownTavernFront", labelKey: "destination.quingCastleFront.travel-to-quingTownTavernFront", locationId: "quingTownTavernFront", label: "商業区へ" },
      { id: "travel-to-quingTownResidentialDistrict", labelKey: "destination.quingCastleFront.travel-to-quingTownResidentialDistrict", locationId: "quingTownResidentialDistrict", label: "居住区へ" },
    ],
    venues: [
      { id: "enter-quingCastleFirstFloorEntrance", labelKey: "destination.quingCastleFront.enter-quingCastleFirstFloorEntrance", locationId: "quingCastleFirstFloorEntrance", label: "クイング城に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [6],
  },
  forestPark: {
    id: "forestPark",
    name: "クイング町 森林公園",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      {
        id: "back-to-residential-from-park", labelKey: "destination.forestPark.back-to-residential-from-park",
        locationId: "quingTownResidentialDistrict",
        label: "住宅街へ",
      },
      { id: "back-to-inn-from-park", labelKey: "destination.forestPark.back-to-inn-from-park", locationId: "quingTownInn", label: "宿屋へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      {
        id: "flower-bed",
        name: "花壇",
        icon: "花",
        dateInteraction: true,
        source: { mapId: 7, eventId: 26, note: "花壇" },
      },
      {
        id: "male-deity-statue",
        name: "男神像",
        icon: "像",
        dateInteraction: true,
        source: { mapId: 7, eventId: 30, note: "男神像" },
      },
    ],
    sourceMapIds: [7],
  },
  quingCastleThroneRoom: {
    id: "quingCastleThroneRoom",
    name: "クイング城 謁見室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-quingCastleThirdFloor", labelKey: "destination.quingCastleThroneRoom.travel-to-quingCastleThirdFloor", locationId: "quingCastleThirdFloor", label: "謁見室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [8],
  },
  modanCityHotelDistrict: {
    id: "modanCityHotelDistrict",
    name: "モダンシティ ホテル前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityResidentialDistrict", labelKey: "destination.modanCityHotelDistrict.travel-to-modanCityResidentialDistrict", locationId: "modanCityResidentialDistrict", label: "モダンシティ 住宅街へ" },
      { id: "travel-to-modanCitySchoolDistrict", labelKey: "destination.modanCityHotelDistrict.travel-to-modanCitySchoolDistrict", locationId: "modanCitySchoolDistrict", label: "モダンシティ 学校前へ" },
      { id: "travel-to-modanCityWestGate", labelKey: "destination.modanCityHotelDistrict.travel-to-modanCityWestGate", locationId: "modanCityWestGate", label: "モダンシティ 西門へ" },
      { id: "travel-to-modanCitySouthGate", labelKey: "destination.modanCityHotelDistrict.travel-to-modanCitySouthGate", locationId: "modanCitySouthGate", label: "モダンシティ 南門へ" },
    ],
    venues: [
      { id: "enter-modanCityHotel", labelKey: "destination.modanCityHotelDistrict.enter-modanCityHotel", locationId: "modanCityHotel", label: "ホテルに入る" },
      { id: "enter-modanCityPub", labelKey: "destination.modanCityHotelDistrict.enter-modanCityPub", locationId: "modanCityPub", label: "飲み屋に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [10],
  },
  quingMountainSummit: {
    id: "quingMountainSummit",
    name: "クイング山 山頂",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-summitFront", labelKey: "destination.quingMountainSummit.travel-to-summitFront", locationId: "summitFront", label: "山頂から降りる" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "summit-cliff", name: "山頂の崖", icon: "崖", source: { mapId: 12, eventId: 10, note: "山頂の崖" } },
      { id: "legendary-tree", name: "伝説の木", icon: "木", source: { mapId: 12, eventId: 11, note: "伝説の木" } },
    ],
    sourceMapIds: [12],
  },
  modanCityResidentialDistrict: {
    id: "modanCityResidentialDistrict",
    name: "モダンシティ 住宅街",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityHotelDistrict", labelKey: "destination.modanCityResidentialDistrict.travel-to-modanCityHotelDistrict", locationId: "modanCityHotelDistrict", label: "モダンシティ ホテル前へ" },
      { id: "travel-to-modanCityCultureDistrict", labelKey: "destination.modanCityResidentialDistrict.travel-to-modanCityCultureDistrict", locationId: "modanCityCultureDistrict", label: "カルチャー街へ" },
      { id: "travel-to-modanCityShoppingStreet", labelKey: "destination.modanCityResidentialDistrict.travel-to-modanCityShoppingStreet", locationId: "modanCityShoppingStreet", label: "ショッピング街へ" },
      { id: "travel-to-modanCityFountainPark", labelKey: "destination.modanCityResidentialDistrict.travel-to-modanCityFountainPark", locationId: "modanCityFountainPark", label: "噴水公園へ" },
    ],
    venues: [
      { id: "enter-cityHeights", labelKey: "destination.modanCityResidentialDistrict.enter-cityHeights", locationId: "cityHeights", label: "シティマンションに入る" },
      { id: "enter-modanApartments", labelKey: "destination.modanCityResidentialDistrict.enter-modanApartments", locationId: "modanApartments", label: "モダンメゾンに入る" },
      { id: "enter-convenienceStore", labelKey: "destination.modanCityResidentialDistrict.enter-convenienceStore", locationId: "convenienceStore", label: "コンビニに入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "takoyaki-stall", name: "たこ焼き屋台", icon: "屋台", source: { mapId: 17, eventId: 1, note: "たこ焼き屋台(右)／左" } },
    ],
    sourceMapIds: [17],
  },
  modanCityCultureDistrict: {
    id: "modanCityCultureDistrict",
    name: "モダンシティ カルチャー街",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityResidentialDistrict", labelKey: "destination.modanCityCultureDistrict.travel-to-modanCityResidentialDistrict", locationId: "modanCityResidentialDistrict", label: "モダンシティ 住宅街へ" },
    ],
    venues: [
      { id: "enter-office", labelKey: "destination.modanCityCultureDistrict.enter-office", locationId: "office", label: "オフィスに入る" },
      { id: "enter-maidCafe", labelKey: "destination.modanCityCultureDistrict.enter-maidCafe", locationId: "maidCafe", label: "メイド喫茶に入る" },
      { id: "enter-otakuShop", labelKey: "destination.modanCityCultureDistrict.enter-otakuShop", locationId: "otakuShop", label: "オタクショップに入る" },
      { id: "enter-liveTheater", labelKey: "destination.modanCityCultureDistrict.enter-liveTheater", locationId: "liveTheater", label: "ライブ劇場に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [18],
  },
  quingCastleFirstFloorEntrance: {
    id: "quingCastleFirstFloorEntrance",
    name: "クイング城 エントランス",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-quingCastleSecondFloor", labelKey: "destination.quingCastleFirstFloorEntrance.travel-to-quingCastleSecondFloor", locationId: "quingCastleSecondFloor", label: "２階へ" },
      { id: "travel-to-quingCastleFront", labelKey: "destination.quingCastleFirstFloorEntrance.travel-to-quingCastleFront", locationId: "quingCastleFront", label: "クイング城を出る" },
    ],
    venues: [
      { id: "travel-to-quingCastleFirstFloorKnightsOffice", labelKey: "destination.quingCastleFirstFloorEntrance.travel-to-quingCastleFirstFloorKnightsOffice", locationId: "quingCastleFirstFloorKnightsOffice", label: "騎士団執務室へ" },
      { id: "travel-to-quingCastleFirstFloorDiningHall", labelKey: "destination.quingCastleFirstFloorEntrance.travel-to-quingCastleFirstFloorDiningHall", locationId: "quingCastleFirstFloorDiningHall", label: "食堂へ" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [19],
  },
  banditHideout: {
    id: "banditHideout",
    name: "山賊のアジト",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-summitFront", labelKey: "destination.banditHideout.travel-to-summitFront", locationId: "summitFront", label: "アジトを出る" },
      { id: "travel-to-banditHangout", labelKey: "destination.banditHideout.travel-to-banditHangout", locationId: "banditHangout", label: "山賊の溜まり場へ" },
      { id: "travel-to-banditBossHut", labelKey: "destination.banditHideout.travel-to-banditBossHut", locationId: "banditBossHut", label: "山賊の男ボスの部屋へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [20],
  },
  modanCityShoppingStreet: {
    id: "modanCityShoppingStreet",
    name: "モダンシティ ショッピング街",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityResidentialDistrict", labelKey: "destination.modanCityShoppingStreet.travel-to-modanCityResidentialDistrict", locationId: "modanCityResidentialDistrict", label: "モダンシティ 住宅街へ" },
    ],
    venues: [
      { id: "enter-cafe", labelKey: "destination.modanCityShoppingStreet.enter-cafe", locationId: "cafe", label: "カフェに入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "light-meal-stall", name: "軽食屋台", icon: "屋台", source: { mapId: 22, eventId: 26, note: "軽食屋台" } },
      { id: "boutique", name: "ブティック", icon: "服", dateInteraction: true, source: { mapId: 22, eventId: 12, note: "ブティック" } },
    ],
    sourceMapIds: [22],
  },
  modanCitySchoolDistrict: {
    id: "modanCitySchoolDistrict",
    name: "モダンシティ 学校前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityHotelDistrict", labelKey: "destination.modanCitySchoolDistrict.travel-to-modanCityHotelDistrict", locationId: "modanCityHotelDistrict", label: "モダンシティ ホテル前へ" },
      { id: "travel-to-modanCityHospitalDistrict", labelKey: "destination.modanCitySchoolDistrict.travel-to-modanCityHospitalDistrict", locationId: "modanCityHospitalDistrict", label: "モダンシティ 病院前へ" },
    ],
    venues: [
      { id: "enter-school", labelKey: "destination.modanCitySchoolDistrict.enter-school", locationId: "school", label: "学校に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [23],
  },
  modanCityHospitalDistrict: {
    id: "modanCityHospitalDistrict",
    name: "モダンシティ 病院前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCitySchoolDistrict", labelKey: "destination.modanCityHospitalDistrict.travel-to-modanCitySchoolDistrict", locationId: "modanCitySchoolDistrict", label: "モダンシティ 学校前へ" },
    ],
    venues: [
      { id: "enter-hospital", labelKey: "destination.modanCityHospitalDistrict.enter-hospital", locationId: "hospital", label: "病院に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "hospital-flower-bed", name: "花壇", icon: "花", source: { mapId: 24, eventId: 13, note: "花壇" } },
      { id: "healing-deity-statue", name: "癒しを司る男神の像", icon: "像", source: { mapId: 24, eventId: 19, note: "癒しを司る男神の像" } },
    ],
    sourceMapIds: [24],
  },
  demonCastleDemonLordChamber: {
    id: "demonCastleDemonLordChamber",
    name: "魔王城 魔王の部屋",
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-castleEntrance", labelKey: "destination.demonCastleDemonLordChamber.travel-to-castleEntrance", locationId: "castleEntrance", label: "部屋を出る" },
      { id: "travel-to-demonCastleDemonLordBedroom", labelKey: "destination.demonCastleDemonLordChamber.travel-to-demonCastleDemonLordBedroom", locationId: "demonCastleDemonLordBedroom", label: "魔王の寝室へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [36],
  },
  quingCastleFirstFloorKnightsOffice: {
    id: "quingCastleFirstFloorKnightsOffice",
    name: "クイング城 騎士団執務室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-quingCastleFirstFloorEntrance", labelKey: "destination.quingCastleFirstFloorKnightsOffice.travel-to-quingCastleFirstFloorEntrance", locationId: "quingCastleFirstFloorEntrance", label: "執務室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [37],
  },
  quingCastleFirstFloorDiningHall: {
    id: "quingCastleFirstFloorDiningHall",
    name: "クイング城 食堂",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-quingCastleFirstFloorEntrance", labelKey: "destination.quingCastleFirstFloorDiningHall.travel-to-quingCastleFirstFloorEntrance", locationId: "quingCastleFirstFloorEntrance", label: "食堂を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [38],
  },
  quingCastleSecondFloor: {
    id: "quingCastleSecondFloor",
    name: "クイング城 2階",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-quingCastleThirdFloor", labelKey: "destination.quingCastleSecondFloor.travel-to-quingCastleThirdFloor", locationId: "quingCastleThirdFloor", label: "３階へ" },
      { id: "travel-to-quingCastleFirstFloorEntrance", labelKey: "destination.quingCastleSecondFloor.travel-to-quingCastleFirstFloorEntrance", locationId: "quingCastleFirstFloorEntrance", label: "エントランスへ" },
    ],
    venues: [
      { id: "travel-to-quingCastleSecondFloorLibrary", labelKey: "destination.quingCastleSecondFloor.travel-to-quingCastleSecondFloorLibrary", locationId: "quingCastleSecondFloorLibrary", label: "図書室へ" },
      { id: "travel-to-quingCastleSecondFloorGarden", labelKey: "destination.quingCastleSecondFloor.travel-to-quingCastleSecondFloorGarden", locationId: "quingCastleSecondFloorGarden", label: "庭園へ" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [39],
  },
  quingCastleSecondFloorLibrary: {
    id: "quingCastleSecondFloorLibrary",
    name: "クイング城 図書室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-quingCastleSecondFloor", labelKey: "destination.quingCastleSecondFloorLibrary.travel-to-quingCastleSecondFloor", locationId: "quingCastleSecondFloor", label: "図書室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [40],
  },
  quingCastleThirdFloorHeirChamber: {
    id: "quingCastleThirdFloorHeirChamber",
    name: "クイング城 王男の私室",
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-quingCastleThirdFloor", labelKey: "destination.quingCastleThirdFloorHeirChamber.travel-to-quingCastleThirdFloor", locationId: "quingCastleThirdFloor", label: "部屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [41],
  },
  quingCastleThirdFloor: {
    id: "quingCastleThirdFloor",
    name: "クイング城 3階",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-quingCastleThroneRoom", labelKey: "destination.quingCastleThirdFloor.travel-to-quingCastleThroneRoom", locationId: "quingCastleThroneRoom", label: "謁見室へ" },
      { id: "travel-to-quingCastleSecondFloor", labelKey: "destination.quingCastleThirdFloor.travel-to-quingCastleSecondFloor", locationId: "quingCastleSecondFloor", label: "２階へ" },
    ],
    venues: [
      { id: "travel-to-quingCastleThirdFloorConsortChamber", labelKey: "destination.quingCastleThirdFloor.travel-to-quingCastleThirdFloorConsortChamber", locationId: "quingCastleThirdFloorConsortChamber", label: "王配の私室へ" },
      { id: "travel-to-quingCastleThirdFloorHeirChamber", labelKey: "destination.quingCastleThirdFloor.travel-to-quingCastleThirdFloorHeirChamber", locationId: "quingCastleThirdFloorHeirChamber", label: "王男の私室へ" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [43],
  },
  quingCastleThirdFloorConsortChamber: {
    id: "quingCastleThirdFloorConsortChamber",
    name: "クイング城 王配の私室",
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-quingCastleThirdFloor", labelKey: "destination.quingCastleThirdFloorConsortChamber.travel-to-quingCastleThirdFloor", locationId: "quingCastleThirdFloor", label: "部屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [44],
  },
  quingCastleSecondFloorGarden: {
    id: "quingCastleSecondFloorGarden",
    name: "クイング城 庭園",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-quingCastleSecondFloor", labelKey: "destination.quingCastleSecondFloorGarden.travel-to-quingCastleSecondFloor", locationId: "quingCastleSecondFloor", label: "城内へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "castle-flower-bed", name: "城の花壇", icon: "花", dateInteraction: true, source: { mapId: 46, eventId: 11, note: "城の花壇／内容E15" } },
    ],
    sourceMapIds: [46],
  },
  modanCityFountainPark: {
    id: "modanCityFountainPark",
    name: "モダンシティ 噴水公園",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityResidentialDistrict", labelKey: "destination.modanCityFountainPark.travel-to-modanCityResidentialDistrict", locationId: "modanCityResidentialDistrict", label: "モダンシティ 住宅街へ" },
    ],
    venues: [
      { id: "enter-fountainParkToiletStall", labelKey: "destination.modanCityFountainPark.enter-fountainParkToiletStall", locationId: "fountainParkToiletStall", label: "噴水公園 トイレの個室に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      {
        id: "fountain",
        name: "噴水",
        icon: "水",
        dateInteraction: true,
        source: { mapId: 49, eventId: 1, note: "噴水" },
      },
      { id: "playground-slide", name: "すべり台", icon: "遊", dateInteraction: true, source: { mapId: 49, eventId: 33, note: "遊具／V178=0" } },
      { id: "playground-swing", name: "ブランコ", icon: "遊", dateInteraction: true, source: { mapId: 49, eventId: 35, note: "遊具／V178=1" } },
    ],
    sourceMapIds: [49],
  },
  magicResearchInstitute: {
    id: "magicResearchInstitute",
    name: "魔道研究所",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-muofaVillage", labelKey: "destination.magicResearchInstitute.travel-to-muofaVillage", locationId: "muofaVillage", label: "魔道研究所を出る" },
    ],
    venues: [
      { id: "enter-magicResearchInstituteHall", labelKey: "destination.magicResearchInstitute.enter-magicResearchInstituteHall", locationId: "magicResearchInstituteHall", label: "魔道研究所 広間に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      {
        id: "institute-dragon-statue",
        name: "魔竜の像",
        icon: "像",
        source: { mapId: 52, eventId: 16, note: "魔竜の像" },
      },
    ],
    sourceMapIds: [52],
  },
  beach: {
    id: "beach",
    name: "海水浴場",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-muofaVillage", labelKey: "destination.beach.travel-to-muofaVillage", locationId: "muofaVillage", label: "ムオファ村へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "beach-date-spot", name: "海水浴場のスポット", icon: "海", dateInteraction: true, source: { mapId: 55, eventId: 27, note: "海水浴場のスポット" } },
    ],
    sourceMapIds: [55],
  },
  demonfolkVillageSquare: {
    id: "demonfolkVillageSquare",
    name: "魔族村 広場",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-demonVillageNorth", labelKey: "destination.demonfolkVillageSquare.travel-to-demonVillageNorth", locationId: "demonVillageNorth", label: "中央街道へ" },
      { id: "travel-to-arenaGate", labelKey: "destination.demonfolkVillageSquare.travel-to-arenaGate", locationId: "arenaGate", label: "闘技場前へ" },
      { id: "enter-demonfolkVillageUndergroundDistrict", labelKey: "destination.demonfolkVillageSquare.enter-demonfolkVillageUndergroundDistrict", locationId: "demonfolkVillageUndergroundDistrict", label: "地下街へ" },
    ],
    venues: [
      { id: "enter-demonfolkVillageTeahouse", labelKey: "destination.demonfolkVillageSquare.enter-demonfolkVillageTeahouse", locationId: "demonfolkVillageTeahouse", label: "茶屋に入る" },
      { id: "enter-rochoHouse", labelKey: "destination.demonfolkVillageSquare.enter-rochoHouse", locationId: "rochoHouse", label: "ロチョの家を訪ねる" },
      { id: "enter-didiHouse", labelKey: "destination.demonfolkVillageSquare.enter-didiHouse", locationId: "didiHouse", label: "ディディの家を訪ねる" },
      { id: "enter-jaoHouse", labelKey: "destination.demonfolkVillageSquare.enter-jaoHouse", locationId: "jaoHouse", label: "ジャオの家を訪ねる" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [56],
  },
  demonfolkVillageUndergroundDistrict: {
    id: "demonfolkVillageUndergroundDistrict",
    name: "魔族村 地下街",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-demonfolkVillageSquare", labelKey: "destination.demonfolkVillageUndergroundDistrict.travel-to-demonfolkVillageSquare", locationId: "demonfolkVillageSquare", label: "魔族村 広場へ" },
    ],
    venues: [
      { id: "enter-demonfolkVillageInn", labelKey: "destination.demonfolkVillageUndergroundDistrict.enter-demonfolkVillageInn", locationId: "demonfolkVillageInn", label: "魔族村 宿屋に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "equipment-shop", name: "装備屋", icon: "服", dateInteraction: true, source: { mapId: 57, eventId: 3, note: "装備屋" } },
      { id: "weapon-shop", name: "武器屋", icon: "剣", dateInteraction: true, source: { mapId: 57, eventId: 4, note: "武器屋" } },
    ],
    sourceMapIds: [57],
  },
  modanRoad: {
    id: "modanRoad",
    name: "モダン街道",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-demonVillageNorth", labelKey: "destination.modanRoad.travel-to-demonVillageNorth", locationId: "demonVillageNorth", label: "中央街道へ" },
      { id: "travel-to-modanCityWestGate", labelKey: "destination.modanRoad.travel-to-modanCityWestGate", locationId: "modanCityWestGate", label: "モダンシティ 西門へ" },
      { id: "travel-to-hotSpringVillageGate", labelKey: "destination.modanRoad.travel-to-hotSpringVillageGate", locationId: "hotSpringVillageGate", label: "温泉村前へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [58],
  },
  mensBath: {
    id: "mensBath",
    name: "男湯",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-hotSpringFacility", labelKey: "destination.mensBath.travel-to-hotSpringFacility", locationId: "hotSpringFacility", label: "男湯を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [60],
  },
  snowviewOpenAirBath: {
    id: "snowviewOpenAirBath",
    name: "雪見露天風呂",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-hotSpringFacility", labelKey: "destination.snowviewOpenAirBath.travel-to-hotSpringFacility", locationId: "hotSpringFacility", label: "露天風呂を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [61],
  },
  modanCityWestGate: {
    id: "modanCityWestGate",
    name: "モダンシティ 西門",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityHotelDistrict", labelKey: "destination.modanCityWestGate.travel-to-modanCityHotelDistrict", locationId: "modanCityHotelDistrict", label: "モダンシティ ホテル前へ" },
      { id: "travel-to-modanRoad", labelKey: "destination.modanCityWestGate.travel-to-modanRoad", locationId: "modanRoad", label: "モダン街道へ" },
      { id: "travel-to-factoryDistrict", labelKey: "destination.modanCityWestGate.travel-to-factoryDistrict", locationId: "factoryDistrict", label: "工場前へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [62],
  },
  hotSpringVillageGate: {
    id: "hotSpringVillageGate",
    name: "温泉村前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanRoad", labelKey: "destination.hotSpringVillageGate.travel-to-modanRoad", locationId: "modanRoad", label: "モダン街道へ" },
      { id: "travel-to-hotSpringVillage", labelKey: "destination.hotSpringVillageGate.travel-to-hotSpringVillage", locationId: "hotSpringVillage", label: "温泉村へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [63],
  },
  womensBath: {
    id: "womensBath",
    name: "女湯",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-hotSpringFacility", labelKey: "destination.womensBath.travel-to-hotSpringFacility", locationId: "hotSpringFacility", label: "女湯を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [64],
  },
  hotSpringVillage: {
    id: "hotSpringVillage",
    name: "温泉村",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-hotSpringVillageGate", labelKey: "destination.hotSpringVillage.travel-to-hotSpringVillageGate", locationId: "hotSpringVillageGate", label: "温泉村前へ" },
      { id: "travel-to-snowfield", labelKey: "destination.hotSpringVillage.travel-to-snowfield", locationId: "snowfield", label: "雪原へ" },
    ],
    venues: [
      { id: "enter-hotSpringFacility", labelKey: "destination.hotSpringVillage.enter-hotSpringFacility", locationId: "hotSpringFacility", label: "温泉施設に入る" },
      { id: "enter-wattHouse", labelKey: "destination.hotSpringVillage.enter-wattHouse", locationId: "wattHouse", label: "ワットの家を訪ねる" },
      { id: "enter-hotSpringInn", labelKey: "destination.hotSpringVillage.enter-hotSpringInn", locationId: "hotSpringInn", label: "温泉宿に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [65],
  },
  snowfield: {
    id: "snowfield",
    name: "雪原",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-hotSpringVillage", labelKey: "destination.snowfield.travel-to-hotSpringVillage", locationId: "hotSpringVillage", label: "温泉村へ" },
    ],
    venues: [
      { id: "enter-iceCave", labelKey: "destination.snowfield.enter-iceCave", locationId: "iceCave", label: "氷の洞窟に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [66],
  },
  iceCave: {
    id: "iceCave",
    name: "氷の洞窟",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-snowfield", labelKey: "destination.iceCave.travel-to-snowfield", locationId: "snowfield", label: "洞窟を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [67],
  },
  hotSpringFacility: {
    id: "hotSpringFacility",
    name: "温泉施設",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-mensBath", labelKey: "destination.hotSpringFacility.travel-to-mensBath", locationId: "mensBath", label: "男湯へ" },
      { id: "travel-to-snowviewOpenAirBath", labelKey: "destination.hotSpringFacility.travel-to-snowviewOpenAirBath", locationId: "snowviewOpenAirBath", label: "雪見露天風呂へ" },
      { id: "travel-to-womensBath", labelKey: "destination.hotSpringFacility.travel-to-womensBath", locationId: "womensBath", label: "女湯へ" },
      { id: "travel-to-hotSpringVillage", labelKey: "destination.hotSpringFacility.travel-to-hotSpringVillage", locationId: "hotSpringVillage", label: "温泉施設を出る" },
      { id: "travel-to-hotSpringInn", labelKey: "destination.hotSpringFacility.travel-to-hotSpringInn", locationId: "hotSpringInn", label: "温泉宿へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [{ id: "mixed-bath", name: "雪見露天風呂（混浴）", icon: "湯", dateInteraction: true, source: { mapId: 68, eventId: 20, note: "E20／21 入場→E29" } }],
    sourceMapIds: [68],
  },
  modanCitySouthGate: {
    id: "modanCitySouthGate",
    name: "モダンシティ 南門",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityHotelDistrict", labelKey: "destination.modanCitySouthGate.travel-to-modanCityHotelDistrict", locationId: "modanCityHotelDistrict", label: "モダンシティ ホテル前へ" },
      { id: "travel-to-factoryDistrict", labelKey: "destination.modanCitySouthGate.travel-to-factoryDistrict", locationId: "factoryDistrict", label: "工場前へ" },
      { id: "travel-to-amusementParkGate", labelKey: "destination.modanCitySouthGate.travel-to-amusementParkGate", locationId: "amusementParkGate", label: "レジャーランド前へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [69],
  },
  factory: {
    id: "factory",
    name: "工場",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-factoryDistrict", labelKey: "destination.factory.travel-to-factoryDistrict", locationId: "factoryDistrict", label: "工場を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [70],
  },
  arenaGate: {
    id: "arenaGate",
    name: "闘技場前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-demonfolkVillageSquare", labelKey: "destination.arenaGate.travel-to-demonfolkVillageSquare", locationId: "demonfolkVillageSquare", label: "魔族村 広場へ" },
    ],
    venues: [
      { id: "enter-arenaLobby", labelKey: "destination.arenaGate.enter-arenaLobby", locationId: "arenaLobby", label: "闘技場受付に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [71],
  },
  factoryDistrict: {
    id: "factoryDistrict",
    name: "工場前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityWestGate", labelKey: "destination.factoryDistrict.travel-to-modanCityWestGate", locationId: "modanCityWestGate", label: "モダンシティ 西門へ" },
      { id: "travel-to-modanCitySouthGate", labelKey: "destination.factoryDistrict.travel-to-modanCitySouthGate", locationId: "modanCitySouthGate", label: "モダンシティ 南門へ" },
      { id: "travel-to-portTownGate", labelKey: "destination.factoryDistrict.travel-to-portTownGate", locationId: "portTownGate", label: "港町前へ" },
    ],
    venues: [
      { id: "enter-factory", labelKey: "destination.factoryDistrict.enter-factory", locationId: "factory", label: "工場に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [72],
  },
  portTown: {
    id: "portTown",
    name: "港町",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-portTownGate", labelKey: "destination.portTown.travel-to-portTownGate", locationId: "portTownGate", label: "港町前へ" },
      { id: "travel-to-portTownWaterfrontPark", labelKey: "destination.portTown.travel-to-portTownWaterfrontPark", locationId: "portTownWaterfrontPark", label: "臨海公園へ" },
      { id: "travel-to-portTownDocks", labelKey: "destination.portTown.travel-to-portTownDocks", locationId: "portTownDocks", label: "港町 埠頭へ" },
    ],
    venues: [
      { id: "enter-portTownDiner", labelKey: "destination.portTown.enter-portTownDiner", locationId: "portTownDiner", label: "飯屋に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [73],
  },
  portTownGate: {
    id: "portTownGate",
    name: "港町前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-factoryDistrict", labelKey: "destination.portTownGate.travel-to-factoryDistrict", locationId: "factoryDistrict", label: "工場前へ" },
      { id: "travel-to-portTown", labelKey: "destination.portTownGate.travel-to-portTown", locationId: "portTown", label: "港町へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [74],
  },
  demonCastleDemonLordBedroom: {
    id: "demonCastleDemonLordBedroom",
    name: "魔王城 魔王の寝室",
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-demonCastleDemonLordChamber", labelKey: "destination.demonCastleDemonLordBedroom.travel-to-demonCastleDemonLordChamber", locationId: "demonCastleDemonLordChamber", label: "魔王の寝室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [75],
  },
  portTownWaterfrontPark: {
    id: "portTownWaterfrontPark",
    name: "港町 臨海公園",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-portTown", labelKey: "destination.portTownWaterfrontPark.travel-to-portTown", locationId: "portTown", label: "港町へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "waterfront-monument", name: "記念碑", icon: "碑", source: { mapId: 77, eventId: 22, note: "記念碑" } },
    ],
    sourceMapIds: [77],
  },
  portTownDocks: {
    id: "portTownDocks",
    name: "港町 埠頭",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-portTown", labelKey: "destination.portTownDocks.travel-to-portTown", locationId: "portTown", label: "港町へ" },
    ],
    venues: [
      { id: "enter-haiyaHouse", labelKey: "destination.portTownDocks.enter-haiyaHouse", locationId: "haiyaHouse", label: "ハイヤの自宅を訪ねる" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "dock-date-spot", name: "埠頭のスポット", icon: "港", dateInteraction: true, source: { mapId: 78, eventId: 16, note: "埠頭のスポット" } },
    ],
    sourceMapIds: [78],
  },
  amusementParkGate: {
    id: "amusementParkGate",
    name: "レジャーランド前",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCitySouthGate", labelKey: "destination.amusementParkGate.travel-to-modanCitySouthGate", locationId: "modanCitySouthGate", label: "モダンシティ 南門へ" },
    ],
    venues: [
      { id: "enter-amusementPark", labelKey: "destination.amusementParkGate.enter-amusementPark", locationId: "amusementPark", label: "レジャーランドに入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [80],
  },
  arena: {
    id: "arena",
    name: "闘技場",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-arenaLobby", labelKey: "destination.arena.travel-to-arenaLobby", locationId: "arenaLobby", label: "闘技場受付へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [81],
  },
  amusementPark: {
    id: "amusementPark",
    name: "レジャーランド",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-amusementParkGate", labelKey: "destination.amusementPark.travel-to-amusementParkGate", locationId: "amusementParkGate", label: "レジャーランド前へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "haunted-house", name: "お化け屋敷", icon: "館", dateInteraction: true, source: { mapId: 82, eventId: 31, note: "お化け屋敷" } },
      { id: "movie-theater", name: "映画館", icon: "映", dateInteraction: true, source: { mapId: 82, eventId: 32, note: "映画館" } },
      { id: "roller-coaster", name: "ジェットコースター", icon: "遊", dateInteraction: true, source: { mapId: 82, eventId: 33, note: "ジェットコースター" } },
    ],
    sourceMapIds: [82],
  },
  arenaLobby: {
    id: "arenaLobby",
    name: "闘技場受付",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-arenaGate", labelKey: "destination.arenaLobby.travel-to-arenaGate", locationId: "arenaGate", label: "受付を出る" },
      { id: "travel-to-arena", labelKey: "destination.arenaLobby.travel-to-arena", locationId: "arena", label: "闘技場へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [83],
  },
  banditHangout: {
    id: "banditHangout",
    name: "山賊の溜まり場",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-banditHideout", labelKey: "destination.banditHangout.travel-to-banditHideout", locationId: "banditHideout", label: "溜まり場を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [101],
  },
  banditBossHut: {
    id: "banditBossHut",
    name: "山賊男ボスの部屋",
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-banditHideout", labelKey: "destination.banditBossHut.travel-to-banditHideout", locationId: "banditHideout", label: "部屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [103],
  },
  brothelReception: {
    id: "brothelReception",
    name: "唱館受付",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-quingTownBrothelFront", labelKey: "destination.brothelReception.travel-to-quingTownBrothelFront", locationId: "quingTownBrothelFront", label: "唱館を出る" },
      { id: "travel-to-brothelCabaretTavern", labelKey: "destination.brothelReception.travel-to-brothelCabaretTavern", locationId: "brothelCabaretTavern", label: "唱館 裏酒場へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [104],
  },
  kiyaShack: {
    id: "kiyaShack",
    name: "キアの寝床",
    unrecognizedDisplay: { characterId: "05", name: "あばら屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-quingTownSlums", labelKey: "destination.kiyaShack.travel-to-quingTownSlums", locationId: "quingTownSlums", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "kiya-magic-circle", name: "魔法陣", icon: "陣", source: { mapId: 109, eventId: 9, note: "魔法陣" } },
    ],
    sourceMapIds: [109],
  },
  mumuHouse: {
    id: "mumuHouse",
    name: "ムムの家",
    unrecognizedDisplay: { characterId: "41", name: "民家" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-quingTownSlums", labelKey: "destination.mumuHouse.travel-to-quingTownSlums", locationId: "quingTownSlums", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [110],
  },
  meiRoom: {
    id: "meiRoom",
    name: "メイの部屋",
    unrecognizedDisplay: { characterId: "09", name: "使用人の部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-airiHouse", labelKey: "destination.meiRoom.travel-to-airiHouse", locationId: "airiHouse", label: "部屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [111],
  },
  airiRoom: {
    id: "airiRoom",
    name: "アイリの部屋",
    unrecognizedDisplay: { characterId: "10", name: "令郎の私室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-airiHouse", labelKey: "destination.airiRoom.travel-to-airiHouse", locationId: "airiHouse", label: "部屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [112],
  },
  mansionKitchen: {
    id: "mansionKitchen",
    name: "豪邸の厨房",
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-airiHouse", labelKey: "destination.mansionKitchen.travel-to-airiHouse", locationId: "airiHouse", label: "厨房を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [113],
  },
  brothelCabaretTavern: {
    id: "brothelCabaretTavern",
    name: "唱館 裏酒場",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [],
    venues: [
      { id: "enter-brothelReception", labelKey: "destination.brothelCabaretTavern.enter-brothelReception", locationId: "brothelReception", label: "唱館受付に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [115],
  },
  muofaVillageInn: {
    id: "muofaVillageInn",
    name: "ムオファ村 宿屋",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-muofaVillage", labelKey: "destination.muofaVillageInn.travel-to-muofaVillage", locationId: "muofaVillage", label: "宿屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [119],
  },
  muofaVillageChurch: {
    id: "muofaVillageChurch",
    name: "ムオファ村 教会",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-muofaVillage", labelKey: "destination.muofaVillageChurch.travel-to-muofaVillage", locationId: "muofaVillage", label: "教会を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [120],
  },
  magicResearchInstituteHall: {
    id: "magicResearchInstituteHall",
    name: "魔道研究所 広間",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [],
    venues: [
      { id: "enter-magicResearchInstitute", labelKey: "destination.magicResearchInstituteHall.enter-magicResearchInstitute", locationId: "magicResearchInstitute", label: "魔道研究所に入る" },
      { id: "enter-advancedResearchLab22", labelKey: "destination.magicResearchInstituteHall.enter-advancedResearchLab22", locationId: "advancedResearchLab22", label: "上級研究室 22号室に入る" },
      { id: "enter-advancedResearchLab23", labelKey: "destination.magicResearchInstituteHall.enter-advancedResearchLab23", locationId: "advancedResearchLab23", label: "上級研究室 23号室に入る" },
      { id: "enter-magicResearchInstituteDirectorsQuarters", labelKey: "destination.magicResearchInstituteHall.enter-magicResearchInstituteDirectorsQuarters", locationId: "magicResearchInstituteDirectorsQuarters", label: "魔道研究所・所長室に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [121],
  },
  advancedResearchLab22: {
    id: "advancedResearchLab22",
    name: "上級研究室 22号室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-magicResearchInstituteHall", labelKey: "destination.advancedResearchLab22.travel-to-magicResearchInstituteHall", locationId: "magicResearchInstituteHall", label: "研究室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [122],
  },
  advancedResearchLab23: {
    id: "advancedResearchLab23",
    name: "上級研究室 23号室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-magicResearchInstituteHall", labelKey: "destination.advancedResearchLab23.travel-to-magicResearchInstituteHall", locationId: "magicResearchInstituteHall", label: "研究室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [123],
  },
  magicResearchInstituteDirectorsQuarters: {
    id: "magicResearchInstituteDirectorsQuarters",
    name: "魔道研究所 所長室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-magicResearchInstituteHall", labelKey: "destination.magicResearchInstituteDirectorsQuarters.travel-to-magicResearchInstituteHall", locationId: "magicResearchInstituteHall", label: "所長室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [124],
  },
  modanCityHotel: {
    id: "modanCityHotel",
    name: "モダンシティ ホテル",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityHotelDistrict", labelKey: "destination.modanCityHotel.travel-to-modanCityHotelDistrict", locationId: "modanCityHotelDistrict", label: "ホテルを出る" },
    ],
    venues: [
      { id: "enter-protagonistHotelRoom", labelKey: "destination.modanCityHotel.enter-protagonistHotelRoom", locationId: "protagonistHotelRoom", label: "ホテルルームに入る" },
      { id: "enter-targetHotelRoom", labelKey: "destination.modanCityHotel.enter-targetHotelRoom", locationId: "targetHotelRoom", label: "ホテルルームに入る" },
      { id: "enter-tenoHotelRoom", labelKey: "destination.modanCityHotel.enter-tenoHotelRoom", locationId: "tenoHotelRoom", label: "テノのホテルルームに入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [126],
  },
  modanCityPub: {
    id: "modanCityPub",
    name: "モダンシティ 飲み屋",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityHotelDistrict", labelKey: "destination.modanCityPub.travel-to-modanCityHotelDistrict", locationId: "modanCityHotelDistrict", label: "飲み屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [127],
  },
  protagonistHotelRoom: {
    id: "protagonistHotelRoom",
    name: "ホテルルーム",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityHotel", labelKey: "destination.protagonistHotelRoom.travel-to-modanCityHotel", locationId: "modanCityHotel", label: "部屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "hotel-shower", name: "ホテルのシャワー", icon: "水", source: { mapId: 128, eventId: 3, note: "ホテルのシャワー" } },
    ],
    sourceMapIds: [128],
  },
  school: {
    id: "school",
    name: "学校",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCitySchoolDistrict", labelKey: "destination.school.travel-to-modanCitySchoolDistrict", locationId: "modanCitySchoolDistrict", label: "学校を出る" },
    ],
    venues: [
      { id: "enter-schoolyard", labelKey: "destination.school.enter-schoolyard", locationId: "schoolyard", label: "校庭に入る" },
      { id: "enter-upperclassmenClassroom", labelKey: "destination.school.enter-upperclassmenClassroom", locationId: "upperclassmenClassroom", label: "上級生の教室に入る" },
      { id: "enter-schoolFacultyRoom", labelKey: "destination.school.enter-schoolFacultyRoom", locationId: "schoolFacultyRoom", label: "職員室に入る" },
      { id: "enter-underclassmenClassroom", labelKey: "destination.school.enter-underclassmenClassroom", locationId: "underclassmenClassroom", label: "下級生の教室に入る" },
      { id: "enter-girlsRestroomStall", labelKey: "destination.school.enter-girlsRestroomStall", locationId: "girlsRestroomStall", label: "女子トイレの個室に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [129],
  },
  schoolyard: {
    id: "schoolyard",
    name: "校庭",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-school", labelKey: "destination.schoolyard.travel-to-school", locationId: "school", label: "校舎へ" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [130],
  },
  upperclassmenClassroom: {
    id: "upperclassmenClassroom",
    name: "上級生の教室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-school", labelKey: "destination.upperclassmenClassroom.travel-to-school", locationId: "school", label: "教室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [131],
  },
  schoolFacultyRoom: {
    id: "schoolFacultyRoom",
    name: "職員室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-school", labelKey: "destination.schoolFacultyRoom.travel-to-school", locationId: "school", label: "職員室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [132],
  },
  hospital: {
    id: "hospital",
    name: "病院",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityHospitalDistrict", labelKey: "destination.hospital.travel-to-modanCityHospitalDistrict", locationId: "modanCityHospitalDistrict", label: "病院を出る" },
    ],
    venues: [
      { id: "enter-examinationRoom", labelKey: "destination.hospital.enter-examinationRoom", locationId: "examinationRoom", label: "診察室に入る" },
      { id: "enter-hospitalRoom", labelKey: "destination.hospital.enter-hospitalRoom", locationId: "hospitalRoom", label: "病室に入る" },
      { id: "enter-womensRestroomStall", labelKey: "destination.hospital.enter-womensRestroomStall", locationId: "womensRestroomStall", label: "女性用トイレの個室に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [133],
  },
  examinationRoom: {
    id: "examinationRoom",
    name: "診察室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-hospital", labelKey: "destination.examinationRoom.travel-to-hospital", locationId: "hospital", label: "診察室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [134],
  },
  hospitalRoom: {
    id: "hospitalRoom",
    name: "病室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-hospital", labelKey: "destination.hospitalRoom.travel-to-hospital", locationId: "hospital", label: "病室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [135],
  },
  underclassmenClassroom: {
    id: "underclassmenClassroom",
    name: "下級生の教室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-school", labelKey: "destination.underclassmenClassroom.travel-to-school", locationId: "school", label: "教室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [136],
  },
  cityHeights: {
    id: "cityHeights",
    name: "シティマンション",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityResidentialDistrict", labelKey: "destination.cityHeights.travel-to-modanCityResidentialDistrict", locationId: "modanCityResidentialDistrict", label: "シティマンションを出る" },
    ],
    venues: [
      { id: "enter-cityHeightsSecondFloor", labelKey: "destination.cityHeights.enter-cityHeightsSecondFloor", locationId: "cityHeightsSecondFloor", label: "マンション２階に入る" },
      { id: "enter-cityHeightsThirdFloor", labelKey: "destination.cityHeights.enter-cityHeightsThirdFloor", locationId: "cityHeightsThirdFloor", label: "マンション３階に入る" },
      { id: "enter-cityHeightsFourthFloor", labelKey: "destination.cityHeights.enter-cityHeightsFourthFloor", locationId: "cityHeightsFourthFloor", label: "マンション４階に入る" },
      { id: "enter-cityHeightsFifthFloor", labelKey: "destination.cityHeights.enter-cityHeightsFifthFloor", locationId: "cityHeightsFifthFloor", label: "マンション５階に入る" },
      { id: "enter-cityHeightsSixthFloor", labelKey: "destination.cityHeights.enter-cityHeightsSixthFloor", locationId: "cityHeightsSixthFloor", label: "マンション６階に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [137],
  },
  modanApartments: {
    id: "modanApartments",
    name: "モダンメゾン",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityResidentialDistrict", labelKey: "destination.modanApartments.travel-to-modanCityResidentialDistrict", locationId: "modanCityResidentialDistrict", label: "モダンメゾンを出る" },
    ],
    venues: [
      { id: "enter-modanApartmentsSecondFloor", labelKey: "destination.modanApartments.enter-modanApartmentsSecondFloor", locationId: "modanApartmentsSecondFloor", label: "モダンメゾン２階に入る" },
      { id: "enter-modanApartmentsThirdFloor", labelKey: "destination.modanApartments.enter-modanApartmentsThirdFloor", locationId: "modanApartmentsThirdFloor", label: "モダンメゾン３階に入る" },
      { id: "enter-modanApartmentsFourthFloor", labelKey: "destination.modanApartments.enter-modanApartmentsFourthFloor", locationId: "modanApartmentsFourthFloor", label: "モダンメゾン４階に入る" },
      { id: "enter-modanApartmentsFifthFloor", labelKey: "destination.modanApartments.enter-modanApartmentsFifthFloor", locationId: "modanApartmentsFifthFloor", label: "モダンメゾン５階に入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [138],
  },
  convenienceStore: {
    id: "convenienceStore",
    name: "コンビニ",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityResidentialDistrict", labelKey: "destination.convenienceStore.travel-to-modanCityResidentialDistrict", locationId: "modanCityResidentialDistrict", label: "コンビニを出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [139],
  },
  reiloApartment: {
    id: "reiloApartment",
    name: "レイロの自宅",
    unrecognizedDisplay: { characterId: "19", name: "シティマンション 401号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-reiloRoom", labelKey: "destination.reiloApartment.enter-reiloRoom", locationId: "reiloRoom", label: "レイロの部屋へ" },
      { id: "travel-to-cityHeightsFourthFloor", labelKey: "destination.reiloApartment.travel-to-cityHeightsFourthFloor", locationId: "cityHeightsFourthFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [140],
  },
  rylanApartment: {
    id: "rylanApartment",
    name: "ライランの自宅",
    unrecognizedDisplay: { characterId: "21", name: "シティマンション 404号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-rylanRoom", labelKey: "destination.rylanApartment.enter-rylanRoom", locationId: "rylanRoom", label: "ライランの部屋へ" },
      { id: "travel-to-cityHeightsFourthFloor", labelKey: "destination.rylanApartment.travel-to-cityHeightsFourthFloor", locationId: "cityHeightsFourthFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [141],
  },
  rettaApartment: {
    id: "rettaApartment",
    name: "レッタの自宅",
    unrecognizedDisplay: { characterId: "26", name: "シティマンション 502号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-rettaRoom", labelKey: "destination.rettaApartment.enter-rettaRoom", locationId: "rettaRoom", label: "レッタの部屋へ" },
      { id: "travel-to-cityHeightsFifthFloor", labelKey: "destination.rettaApartment.travel-to-cityHeightsFifthFloor", locationId: "cityHeightsFifthFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [142],
  },
  ethanApartment: {
    id: "ethanApartment",
    name: "イーサンの自宅",
    unrecognizedDisplay: { characterId: "22", name: "シティマンション 603号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-ethanRoom", labelKey: "destination.ethanApartment.enter-ethanRoom", locationId: "ethanRoom", label: "イーサンの部屋へ" },
      { id: "travel-to-cityHeightsSixthFloor", labelKey: "destination.ethanApartment.travel-to-cityHeightsSixthFloor", locationId: "cityHeightsSixthFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [143],
  },
  modanApartmentsSecondFloor: {
    id: "modanApartmentsSecondFloor",
    name: "モダンメゾン2階",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanApartments", labelKey: "destination.modanApartmentsSecondFloor.travel-to-modanApartments", locationId: "modanApartments", label: "モダンメゾンへ" },
      { id: "travel-to-marlApartment", labelKey: "destination.modanApartmentsSecondFloor.travel-to-marlApartment", locationId: "marlApartment", label: "マールの自宅を訪ねる" },
      { id: "travel-to-pienApartment", labelKey: "destination.modanApartmentsSecondFloor.travel-to-pienApartment", locationId: "pienApartment", label: "ピエンの自宅を訪ねる" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [144],
  },
  cityHeightsSecondFloor: {
    id: "cityHeightsSecondFloor",
    name: "マンション2階",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-cityHeights", labelKey: "destination.cityHeightsSecondFloor.travel-to-cityHeights", locationId: "cityHeights", label: "シティマンションへ" },
      { id: "travel-to-fonApartment", labelKey: "destination.cityHeightsSecondFloor.travel-to-fonApartment", locationId: "fonApartment", label: "フォンの自宅を訪ねる" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [145],
  },
  cityHeightsThirdFloor: {
    id: "cityHeightsThirdFloor",
    name: "マンション3階",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-cityHeights", labelKey: "destination.cityHeightsThirdFloor.travel-to-cityHeights", locationId: "cityHeights", label: "シティマンションへ" },
      { id: "travel-to-asukaApartment", labelKey: "destination.cityHeightsThirdFloor.travel-to-asukaApartment", locationId: "asukaApartment", label: "アスカの自宅を訪ねる" },
      { id: "travel-to-suanApartment", labelKey: "destination.cityHeightsThirdFloor.travel-to-suanApartment", locationId: "suanApartment", label: "スアンの自宅を訪ねる" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [146],
  },
  cityHeightsFourthFloor: {
    id: "cityHeightsFourthFloor",
    name: "マンション4階",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-cityHeights", labelKey: "destination.cityHeightsFourthFloor.travel-to-cityHeights", locationId: "cityHeights", label: "シティマンションへ" },
      { id: "travel-to-reiloApartment", labelKey: "destination.cityHeightsFourthFloor.travel-to-reiloApartment", locationId: "reiloApartment", label: "レイロの自宅を訪ねる" },
      { id: "travel-to-rylanApartment", labelKey: "destination.cityHeightsFourthFloor.travel-to-rylanApartment", locationId: "rylanApartment", label: "ライランの自宅を訪ねる" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [147],
  },
  cityHeightsFifthFloor: {
    id: "cityHeightsFifthFloor",
    name: "マンション5階",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-cityHeights", labelKey: "destination.cityHeightsFifthFloor.travel-to-cityHeights", locationId: "cityHeights", label: "シティマンションへ" },
      { id: "travel-to-rettaApartment", labelKey: "destination.cityHeightsFifthFloor.travel-to-rettaApartment", locationId: "rettaApartment", label: "レッタの自宅を訪ねる" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [148],
  },
  cityHeightsSixthFloor: {
    id: "cityHeightsSixthFloor",
    name: "マンション6階",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-cityHeights", labelKey: "destination.cityHeightsSixthFloor.travel-to-cityHeights", locationId: "cityHeights", label: "シティマンションへ" },
      { id: "travel-to-ethanApartment", labelKey: "destination.cityHeightsSixthFloor.travel-to-ethanApartment", locationId: "ethanApartment", label: "イーサンの自宅を訪ねる" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [149],
  },
  fonApartment: {
    id: "fonApartment",
    name: "フォンの自宅",
    unrecognizedDisplay: { characterId: "35", name: "シティマンション 204号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-fonRoom", labelKey: "destination.fonApartment.enter-fonRoom", locationId: "fonRoom", label: "フォンの部屋へ" },
      { id: "travel-to-cityHeightsSecondFloor", labelKey: "destination.fonApartment.travel-to-cityHeightsSecondFloor", locationId: "cityHeightsSecondFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [150],
  },
  asukaApartment: {
    id: "asukaApartment",
    name: "アスカの自宅",
    unrecognizedDisplay: { characterId: "31", name: "シティマンション 302号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-asukaRoom", labelKey: "destination.asukaApartment.enter-asukaRoom", locationId: "asukaRoom", label: "アスカの部屋へ" },
      { id: "travel-to-cityHeightsThirdFloor", labelKey: "destination.asukaApartment.travel-to-cityHeightsThirdFloor", locationId: "cityHeightsThirdFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [151],
  },
  suanApartment: {
    id: "suanApartment",
    name: "スアンの自宅",
    unrecognizedDisplay: { characterId: "38", name: "シティマンション 303号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-suanRoom", labelKey: "destination.suanApartment.enter-suanRoom", locationId: "suanRoom", label: "スアンの部屋へ" },
      { id: "travel-to-cityHeightsThirdFloor", labelKey: "destination.suanApartment.travel-to-cityHeightsThirdFloor", locationId: "cityHeightsThirdFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [152],
  },
  modanApartmentsThirdFloor: {
    id: "modanApartmentsThirdFloor",
    name: "モダンメゾン3階",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanApartments", labelKey: "destination.modanApartmentsThirdFloor.travel-to-modanApartments", locationId: "modanApartments", label: "モダンメゾンへ" },
      { id: "travel-to-charlieApartment", labelKey: "destination.modanApartmentsThirdFloor.travel-to-charlieApartment", locationId: "charlieApartment", label: "チャーリーの自宅を訪ねる" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [153],
  },
  modanApartmentsFourthFloor: {
    id: "modanApartmentsFourthFloor",
    name: "モダンメゾン4階",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanApartments", labelKey: "destination.modanApartmentsFourthFloor.travel-to-modanApartments", locationId: "modanApartments", label: "モダンメゾンへ" },
      { id: "travel-to-yioApartment", labelKey: "destination.modanApartmentsFourthFloor.travel-to-yioApartment", locationId: "yioApartment", label: "イオの自宅を訪ねる" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [154],
  },
  modanApartmentsFifthFloor: {
    id: "modanApartmentsFifthFloor",
    name: "モダンメゾン5階",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanApartments", labelKey: "destination.modanApartmentsFifthFloor.travel-to-modanApartments", locationId: "modanApartments", label: "モダンメゾンへ" },
      { id: "travel-to-giovanniApartment", labelKey: "destination.modanApartmentsFifthFloor.travel-to-giovanniApartment", locationId: "giovanniApartment", label: "ジョバンニの自宅を訪ねる" },
      { id: "travel-to-danApartment", labelKey: "destination.modanApartmentsFifthFloor.travel-to-danApartment", locationId: "danApartment", label: "ダンの自宅を訪ねる" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [155],
  },
  marlApartment: {
    id: "marlApartment",
    name: "マールの自宅",
    unrecognizedDisplay: { characterId: "20", name: "モダンメゾン 201号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-marlRoom", labelKey: "destination.marlApartment.enter-marlRoom", locationId: "marlRoom", label: "マールの部屋へ" },
      { id: "travel-to-modanApartmentsSecondFloor", labelKey: "destination.marlApartment.travel-to-modanApartmentsSecondFloor", locationId: "modanApartmentsSecondFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [156],
  },
  pienApartment: {
    id: "pienApartment",
    name: "ピエンの自宅",
    unrecognizedDisplay: { characterId: "29", name: "モダンメゾン 203号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-pienRoom", labelKey: "destination.pienApartment.enter-pienRoom", locationId: "pienRoom", label: "ピエンの部屋へ" },
      { id: "travel-to-modanApartmentsSecondFloor", labelKey: "destination.pienApartment.travel-to-modanApartmentsSecondFloor", locationId: "modanApartmentsSecondFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [157],
  },
  charlieApartment: {
    id: "charlieApartment",
    name: "チャーリーの自宅",
    unrecognizedDisplay: { characterId: "32", name: "モダンメゾン 302号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-charlieRoom", labelKey: "destination.charlieApartment.enter-charlieRoom", locationId: "charlieRoom", label: "チャーリーの部屋へ" },
      { id: "travel-to-modanApartmentsThirdFloor", labelKey: "destination.charlieApartment.travel-to-modanApartmentsThirdFloor", locationId: "modanApartmentsThirdFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [158],
  },
  yioApartment: {
    id: "yioApartment",
    name: "イオの自宅",
    unrecognizedDisplay: { characterId: "24", name: "モダンメゾン 402号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-yioRoom", labelKey: "destination.yioApartment.enter-yioRoom", locationId: "yioRoom", label: "イオの部屋へ" },
      { id: "travel-to-modanApartmentsFourthFloor", labelKey: "destination.yioApartment.travel-to-modanApartmentsFourthFloor", locationId: "modanApartmentsFourthFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [159],
  },
  giovanniApartment: {
    id: "giovanniApartment",
    name: "ジョバンニの自宅",
    unrecognizedDisplay: { characterId: "25", name: "モダンメゾン 502号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-giovanniRoom", labelKey: "destination.giovanniApartment.enter-giovanniRoom", locationId: "giovanniRoom", label: "ジョバンニの部屋へ" },
      { id: "travel-to-modanApartmentsFifthFloor", labelKey: "destination.giovanniApartment.travel-to-modanApartmentsFifthFloor", locationId: "modanApartmentsFifthFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [160],
  },
  danApartment: {
    id: "danApartment",
    name: "ダンの自宅",
    unrecognizedDisplay: { characterId: "23", name: "モダンメゾン 503号室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-danRoom", labelKey: "destination.danApartment.enter-danRoom", locationId: "danRoom", label: "ダンの部屋へ" },
      { id: "travel-to-modanApartmentsFifthFloor", labelKey: "destination.danApartment.travel-to-modanApartmentsFifthFloor", locationId: "modanApartmentsFifthFloor", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [161],
  },
  cafe: {
    id: "cafe",
    name: "カフェ",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityShoppingStreet", labelKey: "destination.cafe.travel-to-modanCityShoppingStreet", locationId: "modanCityShoppingStreet", label: "カフェを出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [162],
  },
  targetHotelRoom: {
    id: "targetHotelRoom",
    name: "ホテルルーム",
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-modanCityHotel", labelKey: "destination.targetHotelRoom.travel-to-modanCityHotel", locationId: "modanCityHotel", label: "部屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [163],
  },
  fountainParkToiletStall: {
    id: "fountainParkToiletStall",
    name: "噴水公園 トイレの個室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityFountainPark", labelKey: "destination.fountainParkToiletStall.travel-to-modanCityFountainPark", locationId: "modanCityFountainPark", label: "個室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [164],
  },
  girlsRestroomStall: {
    id: "girlsRestroomStall",
    name: "女子トイレの個室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-school", labelKey: "destination.girlsRestroomStall.travel-to-school", locationId: "school", label: "個室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [165],
  },
  womensRestroomStall: {
    id: "womensRestroomStall",
    name: "女性用トイレの個室",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-hospital", labelKey: "destination.womensRestroomStall.travel-to-hospital", locationId: "hospital", label: "個室を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [166],
  },
  office: {
    id: "office",
    name: "オフィス",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityCultureDistrict", labelKey: "destination.office.travel-to-modanCityCultureDistrict", locationId: "modanCityCultureDistrict", label: "オフィスを出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [167],
  },
  maidCafe: {
    id: "maidCafe",
    name: "メイド喫茶",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityCultureDistrict", labelKey: "destination.maidCafe.travel-to-modanCityCultureDistrict", locationId: "modanCityCultureDistrict", label: "メイド喫茶を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [168],
  },
  liveTheater: {
    id: "liveTheater",
    name: "ライブ劇場",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityCultureDistrict", labelKey: "destination.liveTheater.travel-to-modanCityCultureDistrict", locationId: "modanCityCultureDistrict", label: "ライブ劇場を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [169],
  },
  otakuShop: {
    id: "otakuShop",
    name: "オタクショップ",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-modanCityCultureDistrict", labelKey: "destination.otakuShop.travel-to-modanCityCultureDistrict", locationId: "modanCityCultureDistrict", label: "オタクショップを出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [170],
  },
  portTownDiner: {
    id: "portTownDiner",
    name: "港町 飯屋",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-portTown", labelKey: "destination.portTownDiner.travel-to-portTown", locationId: "portTown", label: "飯屋を出る" },
    ],
    venues: [
      { id: "enter-alvaRoom", labelKey: "destination.portTownDiner.enter-alvaRoom", locationId: "alvaRoom", label: "アルヴァの自室を訪ねる" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [173],
  },
  alvaRoom: {
    id: "alvaRoom",
    name: "アルヴァの自室",
    unrecognizedDisplay: { characterId: "27", name: "店主の私室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-portTownDiner", labelKey: "destination.alvaRoom.travel-to-portTownDiner", locationId: "portTownDiner", label: "部屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [174],
  },
  haiyaHouse: {
    id: "haiyaHouse",
    name: "ハイヤの自宅",
    unrecognizedDisplay: { characterId: "36", name: "民家" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-yuaRoom", labelKey: "destination.haiyaHouse.enter-yuaRoom", locationId: "yuaRoom", label: "ユアの部屋へ" },
      { id: "enter-haiyaRoom", labelKey: "destination.haiyaHouse.enter-haiyaRoom", locationId: "haiyaRoom", label: "ハイヤの部屋へ" },
      { id: "travel-to-portTownDocks", labelKey: "destination.haiyaHouse.travel-to-portTownDocks", locationId: "portTownDocks", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [176],
  },
  wattHouse: {
    id: "wattHouse",
    name: "ワットの家",
    unrecognizedDisplay: { characterId: "30", name: "民家" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-hotSpringVillage", labelKey: "destination.wattHouse.travel-to-hotSpringVillage", locationId: "hotSpringVillage", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [177],
  },
  hotSpringInn: {
    id: "hotSpringInn",
    name: "温泉宿",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-hotSpringVillage", labelKey: "destination.hotSpringInn.travel-to-hotSpringVillage", locationId: "hotSpringVillage", label: "温泉宿を出る" },
    ],
    venues: [
      { id: "enter-hotSpringFacility", labelKey: "destination.hotSpringInn.enter-hotSpringFacility", locationId: "hotSpringFacility", label: "温泉施設に入る" },
      { id: "enter-hotSpringInnGuestRoom", labelKey: "destination.hotSpringInn.enter-hotSpringInnGuestRoom", locationId: "hotSpringInnGuestRoom", label: "温泉宿の部屋に入る" },
      { id: "enter-xueRoom", labelKey: "destination.hotSpringInn.enter-xueRoom", locationId: "xueRoom", label: "シュエの部屋を訪ねる" },
      { id: "enter-hotSpringInnDoubleRoom", labelKey: "destination.hotSpringInn.enter-hotSpringInnDoubleRoom", locationId: "hotSpringInnDoubleRoom", label: "温泉宿のダブルルームに入る" },
    ],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [178],
  },
  hotSpringInnGuestRoom: {
    id: "hotSpringInnGuestRoom",
    name: "温泉宿の部屋",
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-hotSpringInn", labelKey: "destination.hotSpringInnGuestRoom.travel-to-hotSpringInn", locationId: "hotSpringInn", label: "部屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [179],
  },
  xueRoom: {
    id: "xueRoom",
    name: "シュエの部屋",
    unrecognizedDisplay: { characterId: "43", name: "私室" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-hotSpringInn", labelKey: "destination.xueRoom.travel-to-hotSpringInn", locationId: "hotSpringInn", label: "部屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [180],
  },
  hotSpringInnDoubleRoom: {
    id: "hotSpringInnDoubleRoom",
    name: "温泉宿のダブルルーム",
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-hotSpringInn", labelKey: "destination.hotSpringInnDoubleRoom.travel-to-hotSpringInn", locationId: "hotSpringInn", label: "部屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [181],
  },
  demonfolkVillageTeahouse: {
    id: "demonfolkVillageTeahouse",
    name: "魔族村 茶屋",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-demonfolkVillageSquare", labelKey: "destination.demonfolkVillageTeahouse.travel-to-demonfolkVillageSquare", locationId: "demonfolkVillageSquare", label: "茶屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [182],
  },
  demonfolkVillageInn: {
    id: "demonfolkVillageInn",
    name: "魔族村 宿屋",
    banner: placeholder,
    atmosphere: "normal",
    travelDestinations: [
      { id: "travel-to-demonfolkVillageUndergroundDistrict", labelKey: "destination.demonfolkVillageInn.travel-to-demonfolkVillageUndergroundDistrict", locationId: "demonfolkVillageUndergroundDistrict", label: "宿屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [184],
  },
  rochoHouse: {
    id: "rochoHouse",
    name: "ロチョの家",
    unrecognizedDisplay: { characterId: "39", name: "民家" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-demonfolkVillageSquare", labelKey: "destination.rochoHouse.travel-to-demonfolkVillageSquare", locationId: "demonfolkVillageSquare", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [
      { id: "rocho-crystal", name: "水晶", icon: "晶", source: { mapId: 185, eventId: 1, note: "水晶" } },
    ],
    sourceMapIds: [185],
  },
  didiHouse: {
    id: "didiHouse",
    name: "ディディの家",
    unrecognizedDisplay: { characterId: "40", name: "民家" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-didiRoom", labelKey: "destination.didiHouse.enter-didiRoom", locationId: "didiRoom", label: "ディディの部屋へ" },
      { id: "travel-to-demonfolkVillageSquare", labelKey: "destination.didiHouse.travel-to-demonfolkVillageSquare", locationId: "demonfolkVillageSquare", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [186],
  },
  jaoHouse: {
    id: "jaoHouse",
    name: "ジャオの家",
    unrecognizedDisplay: { characterId: "44", name: "民家" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "enter-jaoRoom", labelKey: "destination.jaoHouse.enter-jaoRoom", locationId: "jaoRoom", label: "ジャオの部屋へ" },
      { id: "travel-to-demonfolkVillageSquare", labelKey: "destination.jaoHouse.travel-to-demonfolkVillageSquare", locationId: "demonfolkVillageSquare", label: "外に出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [187],
  },
  tenoHotelRoom: {
    id: "tenoHotelRoom",
    name: "テノのホテルルーム",
    unrecognizedDisplay: { characterId: "14", name: "ホテルルーム" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [
      { id: "travel-to-modanCityHotel", labelKey: "destination.tenoHotelRoom.travel-to-modanCityHotel", locationId: "modanCityHotel", label: "部屋を出る" },
    ],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [188],
  },
  maitRoom: {
    id: "maitRoom",
    name: "マイトの部屋",
    unrecognizedDisplay: { characterId: "03", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.maitRoom.leave-room", locationId: "maitHome", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  keithRoom: {
    id: "keithRoom",
    name: "キースの部屋",
    unrecognizedDisplay: { characterId: "04", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.keithRoom.leave-room", locationId: "keithHouse", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  cocoRoom: {
    id: "cocoRoom",
    name: "ココの部屋",
    unrecognizedDisplay: { characterId: "42", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.cocoRoom.leave-room", locationId: "cocoHouse", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  reiloRoom: {
    id: "reiloRoom",
    name: "レイロの部屋",
    unrecognizedDisplay: { characterId: "19", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.reiloRoom.leave-room", locationId: "reiloApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  rylanRoom: {
    id: "rylanRoom",
    name: "ライランの部屋",
    unrecognizedDisplay: { characterId: "21", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.rylanRoom.leave-room", locationId: "rylanApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  rettaRoom: {
    id: "rettaRoom",
    name: "レッタの部屋",
    unrecognizedDisplay: { characterId: "26", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.rettaRoom.leave-room", locationId: "rettaApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  ethanRoom: {
    id: "ethanRoom",
    name: "イーサンの部屋",
    unrecognizedDisplay: { characterId: "22", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.ethanRoom.leave-room", locationId: "ethanApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  fonRoom: {
    id: "fonRoom",
    name: "フォンの部屋",
    unrecognizedDisplay: { characterId: "35", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.fonRoom.leave-room", locationId: "fonApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  asukaRoom: {
    id: "asukaRoom",
    name: "アスカの部屋",
    unrecognizedDisplay: { characterId: "31", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.asukaRoom.leave-room", locationId: "asukaApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  suanRoom: {
    id: "suanRoom",
    name: "スアンの部屋",
    unrecognizedDisplay: { characterId: "38", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.suanRoom.leave-room", locationId: "suanApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  marlRoom: {
    id: "marlRoom",
    name: "マールの部屋",
    unrecognizedDisplay: { characterId: "20", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.marlRoom.leave-room", locationId: "marlApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  pienRoom: {
    id: "pienRoom",
    name: "ピエンの部屋",
    unrecognizedDisplay: { characterId: "29", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.pienRoom.leave-room", locationId: "pienApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  charlieRoom: {
    id: "charlieRoom",
    name: "チャーリーの部屋",
    unrecognizedDisplay: { characterId: "32", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.charlieRoom.leave-room", locationId: "charlieApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  yioRoom: {
    id: "yioRoom",
    name: "イオの部屋",
    unrecognizedDisplay: { characterId: "24", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.yioRoom.leave-room", locationId: "yioApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  giovanniRoom: {
    id: "giovanniRoom",
    name: "ジョバンニの部屋",
    unrecognizedDisplay: { characterId: "25", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.giovanniRoom.leave-room", locationId: "giovanniApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  danRoom: {
    id: "danRoom",
    name: "ダンの部屋",
    unrecognizedDisplay: { characterId: "23", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.danRoom.leave-room", locationId: "danApartment", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  haiyaRoom: {
    id: "haiyaRoom",
    name: "ハイヤの部屋",
    unrecognizedDisplay: { characterId: "36", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.haiyaRoom.leave-room", locationId: "haiyaHouse", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  yuaRoom: {
    id: "yuaRoom",
    name: "ユアの部屋",
    unrecognizedDisplay: { characterId: "37", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.yuaRoom.leave-room", locationId: "haiyaHouse", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  didiRoom: {
    id: "didiRoom",
    name: "ディディの部屋",
    unrecognizedDisplay: { characterId: "40", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.didiRoom.leave-room", locationId: "didiHouse", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
  jaoRoom: {
    id: "jaoRoom",
    name: "ジャオの部屋",
    unrecognizedDisplay: { characterId: "44", name: "部屋" },
    banner: placeholder,
    atmosphere: "normal",
    spaceType: "private",
    travelDestinations: [{ id: "leave-room", labelKey: "destination.jaoRoom.leave-room", locationId: "jaoHouse", label: "部屋を出る" }],
    venues: [],
    functionalNpcs: [],
    bystanderConversations: [],
    objects: [],
    sourceMapIds: [],
  },
};

function assertLocationCatalog(definitions: Record<string, LocationDefinition>) {
  const sourceMapIds = new Set<number>();
  for (const location of Object.values(definitions)) {
    for (const sourceMapId of location.sourceMapIds ?? []) {
      if (sourceMapIds.has(sourceMapId)) {
        throw new Error(`地圖來源 ${sourceMapId} 對應到多個新版地點。`);
      }
      sourceMapIds.add(sourceMapId);
    }
    for (const destination of [...location.travelDestinations, ...location.venues]) {
      if (!destination.labelKey) {
        throw new Error(`地點 ${location.id} 的出口 ${destination.id} 缺少 labelKey。`);
      }
      if (destination.locationId && !definitions[destination.locationId]) {
        throw new Error(`地點 ${location.id} 指向不存在的目的地 ${destination.locationId}。`);
      }
    }
  }
}

assertLocationCatalog(locationDefinitions);
export const locations = Object.freeze(locationDefinitions);

/** Resolves presentation only; stable location IDs and canonical names never change. */
export function resolveLocationDisplayName(locationId: string, gameState: import("./state").GameState) {
  const location = locations[locationId];
  if (!location) return locationId;
  const unrecognized = location.unrecognizedDisplay;
  if (
    unrecognized &&
    !gameState.characters[unrecognized.characterId]?.relationship.acquainted
  ) {
    return unrecognized.name;
  }
  return location.name;
}

/** Replaces only the target location name inside its Japanese destination label. */
export function resolveDestinationDisplayLabel(
  destination: Destination,
  gameState: import("./state").GameState,
) {
  const location = destination.locationId ? locations[destination.locationId] : undefined;
  if (!location) return destination.label;
  return destination.label.replace(location.name, resolveLocationDisplayName(location.id, gameState));
}

/** Stable lookup for migration references such as source schedules. */
export const locationIdBySourceMap = Object.freeze(
  Object.fromEntries(
    Object.values(locations).flatMap((location) =>
      (location.sourceMapIds ?? []).map((sourceMapId) => [sourceMapId, location.id]),
    ),
  ) as Record<number, string>,
);
import { assetUrl } from "./assets";
