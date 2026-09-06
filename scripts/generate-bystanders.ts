import fs from "node:fs";
import path from "node:path";
import { locationIdBySourceMap } from "../src/game/locations";

type LegacyCommand = { code: number; indent: number | null; parameters?: unknown[] };
type LegacyPage = {
  conditions: {
    switch1Id: number;
    switch1Valid: boolean;
    switch2Id: number;
    switch2Valid: boolean;
    variableId: number;
    variableValid: boolean;
    variableValue: number;
    actorValid: boolean;
    itemValid: boolean;
    selfSwitchValid: boolean;
  };
  list: LegacyCommand[];
  trigger?: number;
  priorityType?: number;
  image?: { characterName?: string };
};
type LegacyEvent = { id: number; name: string; pages: LegacyPage[] };
type LegacyMap = { events: (LegacyEvent | null)[] };
type Turn = { speaker: string; text: string };
type WeekdayId = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
type RuntimeCondition =
  | { kind: "weekday"; operator: "equals" | "notEquals"; weekdays: WeekdayId[] }
  | { kind: "dailyRandomModulo"; modulus: number; remainders: number[] }
  | { kind: "locationVisitRandomModulo"; selectorKey: string; modulus: number; remainders: number[] }
  | { kind: "worldEventProgress"; key: string; operator: "equals" | "notEquals"; value: boolean | number | string }
  | { kind: "characterEventProgress"; characterId: string; key: string; operator: "equals" | "notEquals"; value: boolean | number | string }
  | { kind: "characterRelationship"; characterId: string; key: "acquainted" | "hasBeenPlayerServant" | "avoidsProtagonist"; operator: "equals" | "notEquals"; value: boolean }
  | { kind: "characterActivity"; characterId: string; key: "inTrainingRoom"; operator: "equals" | "notEquals"; value: boolean }
  | { kind: "characterExistence"; characterId: string; operator: "equals" | "notEquals"; value: "present" | "eliminated" }
  | { kind: "characterLocation"; characterId: string; locationId: string; operator: "equals" | "notEquals" }
  | { kind: "characterLocationSlot"; characterId: string; locationId: string; slot: 1 | 2 | 3; operator: "equals" | "notEquals" };
type RuntimeEffect =
  | { kind: "setWorldEventProgress"; key: string; value: boolean | number | string };
type LegacyConversation = {
  legacyId: string;
  mapId: number;
  eventId: number;
  pageIndex: number;
  page: LegacyPage;
  turns: Turn[];
  timeBands: TimeBand[];
  conditions: RuntimeCondition[];
};
type TimeBand = "00-06" | "06-09" | "09-12" | "12-15" | "15-18" | "18-21" | "21-24";

// Public exploration maps that contain ordinary visible bystanders. Character homes,
// private-interaction containers, story-only maps and system maps are intentionally
// excluded from this source scan; their dialogue belongs to their own migration scope.
const mapIds = [
  1, 4, 7, 9, 10, 11, 12, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27,
  37, 38, 39, 40, 45, 46, 48, 49, 50, 52, 53, 55, 56, 57, 58, 60, 61, 62, 63,
  64, 65, 66, 67, 68, 69, 71, 72, 73, 77, 78, 80, 81, 82, 83, 90, 93, 94, 95,
  96, 101, 104, 115, 119, 120, 121, 126, 127, 129, 130, 131, 132, 133, 134, 136,
  137, 138, 139, 162, 167, 168, 170, 173, 178, 182, 184,
];

// Household members, domestic staff and occupants of private guest rooms use
// the same runtime pool as public bystanders, but are deliberately enumerated.
// Private maps also contain character/story events whose sprites resemble mob
// graphics, so they must never be admitted by the broad public-map scan.
const privateBystanderSourceIds = [
  "map102-event9-page1", "map102-event10-page1",
  "map105-event9-page1", "map105-event10-page1",
  "map108-event14-page1",
  "map110-event10-page1",
  "map114-event5-page1",
  "map150-event9-page1",
  "map151-event10-page1", "map151-event11-page1",
  "map152-event10-page1", "map152-event11-page1",
  "map156-event9-page1", "map156-event10-page1",
  "map159-event10-page1", "map159-event11-page1",
  "map161-event9-page1", "map161-event10-page1",
  "map179-event19-page1", "map179-event20-page1",
  "map186-event10-page2",
  "map187-event1-page1", "map187-event15-page1",
] as const;
const timeBands: { id: TimeBand; legacyV58: number }[] = [
  { id: "00-06", legacyV58: 0 },
  { id: "06-09", legacyV58: 1 },
  { id: "09-12", legacyV58: 2 },
  { id: "12-15", legacyV58: 3 },
  { id: "15-18", legacyV58: 4 },
  { id: "18-21", legacyV58: 5 },
  { id: "21-24", legacyV58: 6 },
];
const allTimeBands = timeBands.map(({ id }) => id);

// Map settings that use V31/V32/V33 as ordered occupants and have a confirmed
// location in the new registry.
const legacyPresenceLocationIds = new Map<number, string>([
  [127, "modanCityPub"],
]);

// Event-shaped or functional-NPC candidates confirmed by the author to stay
// outside the exploration voice pool.
const excludedLegacyEventKeys = new Set([
  "map011-event17",
  "map019-event14",
  "map037-event3",
  "map090-event7",
  "map101-event3",
  "map133-event22",
  "map134-event7",
  "map182-event9",
]);

const groupDefinitions: string[][] = [
  // E26 offers to escort him; E25 is the reply, so semantic order differs from event ID order.
  ["map001-event26-page1", "map001-event25-page1"],
  ["map004-event34-page1", "map004-event35-page1"],
  ["map007-event21-page1", "map007-event22-page1"],
  ["map007-event24-page1", "map007-event25-page1"],
  ["map040-event18-page1", "map040-event19-page1"],
];

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
}

const legacyActorNames = new Map(
  readJson<({ id: number; name: string } | null)[]>(path.resolve(process.cwd(), "../data/Actors.json"))
    .filter((actor): actor is { id: number; name: string } => Boolean(actor))
    .map((actor) => [actor.id, actor.name] as const),
);

function parseLegacyId(id: string) {
  const match = /^map(\d+)-event(\d+)-page(\d+)$/.exec(id);
  if (!match) throw new Error(`Invalid legacy bystander id: ${id}`);
  return { mapId: Number(match[1]), eventId: Number(match[2]), pageIndex: Number(match[3]) - 1 };
}

function evaluateVariableCondition(parameters: unknown[], v58: number) {
  if (parameters[0] !== 1 || parameters[1] !== 58) return false;
  const left = v58;
  const right = parameters[2] === 0 ? Number(parameters[3]) : v58;
  switch (parameters[4]) {
    case 0: return left === right;
    case 1: return left >= right;
    case 2: return left <= right;
    case 3: return left > right;
    case 4: return left < right;
    case 5: return left !== right;
    default: return false;
  }
}

function evaluatePureV58ScriptCondition(parameters: unknown[], v58: number) {
  if (parameters[0] !== 12 || typeof parameters[1] !== "string") return false;
  const expression = parameters[1].replace(/\s+/gu, "");
  const clauses = expression.split("||").map((clause) => clause.split("&&"));
  if (clauses.length === 0 || clauses.some((clause) => clause.length === 0)) return false;
  const termPattern = /^\$gameVariables\.value\(58\)(==|!=|>=|<=|>|<)(\d+)$/u;
  const evaluateTerm = (term: string) => {
    const match = termPattern.exec(term);
    if (!match) return null;
    const right = Number(match[2]);
    switch (match[1]) {
      case "==": return v58 === right;
      case "!=": return v58 !== right;
      case ">=": return v58 >= right;
      case "<=": return v58 <= right;
      case ">": return v58 > right;
      case "<": return v58 < right;
      default: return null;
    }
  };
  const results = clauses.map((clause) => clause.map(evaluateTerm));
  if (results.some((clause) => clause.some((result) => result === null))) return false;
  return results.some((clause) => clause.every((result) => result === true));
}

function resolvePresenceSlotCondition(map: LegacyMap, mapId: number, page: LegacyPage): RuntimeCondition[] {
  const condition = page.conditions;
  if (!condition.variableValid || ![31, 32, 33].includes(condition.variableId)) return [];
  const locationId = legacyPresenceLocationIds.get(mapId);
  if (!locationId) {
    throw new Error(`Unsupported presence-slot bystander condition: map${String(mapId).padStart(3, "0")} ${JSON.stringify(condition)}`);
  }
  const setup = map.events.find((event) => event?.name === "マップ設定");
  const assignedActorIds = new Set<number>();
  for (const command of setup?.pages[0]?.list ?? []) {
    const parameters = command.parameters ?? [];
    if (command.code === 122 && Number(parameters[0]) === condition.variableId && Number(parameters[3]) === 0) {
      const actorId = Number(parameters[4]);
      if (actorId > 0) assignedActorIds.add(actorId);
    }
  }
  // RPG Maker event-page variable conditions are >=, not equality. Reduce the
  // threshold against this map's proven actor assignments first.
  const matchingActorIds = [...assignedActorIds].filter((actorId) => actorId >= condition.variableValue);
  if (matchingActorIds.length === 0) return [];
  if (matchingActorIds.length !== 1) {
    throw new Error(`Ambiguous presence-slot bystander condition: map${String(mapId).padStart(3, "0")} ${JSON.stringify(condition)} actors=${matchingActorIds.join(",")}`);
  }
  return [{
    kind: "characterLocationSlot",
    characterId: String(matchingActorIds[0]).padStart(2, "0"),
    locationId,
    slot: (condition.variableId - 30) as 1 | 2 | 3,
    operator: "equals",
  }];
}

function resolveRuntimeConditions(map: LegacyMap, mapId: number, page: LegacyPage): RuntimeCondition[] {
  const condition = page.conditions;
  const conditions: RuntimeCondition[] = [];
  if (condition.switch2Valid && condition.switch2Id !== 56) {
    throw new Error(`Unsupported bystander runtime switch condition: ${JSON.stringify(condition)}`);
  }
  if (condition.switch2Valid) conditions.push({
    kind: "characterEventProgress",
    characterId: "06",
    key: "transferredToMuofaChurch",
    operator: "equals",
    value: true,
  });
  conditions.push(...resolvePresenceSlotCondition(map, mapId, page));
  return conditions;
}

function runTimeSwitchSetup(map: LegacyMap, v58: number, targetSwitches: Set<number>) {
  const setup = map.events.find((event) => event?.name === "マップ設定");
  if (!setup) return new Map<number, boolean>();
  const commands = setup.pages[0]?.list ?? [];
  const switches = new Map<number, boolean>();
  const frames: { indent: number; condition: boolean; active: boolean }[] = [];

  const isActive = () => frames.every((frame) => frame.active);
  const parentIsActive = (indent: number) => frames.filter((frame) => frame.indent < indent).every((frame) => frame.active);

  for (const command of commands) {
    const indent = command.indent ?? 0;
    while (frames.length > 0 && frames[frames.length - 1].indent > indent) frames.pop();
    const parameters = command.parameters ?? [];

    if (command.code === 111) {
      while (frames.length > 0 && frames[frames.length - 1].indent >= indent) frames.pop();
      let condition = false;
      if (parameters[0] === 1) condition = evaluateVariableCondition(parameters, v58);
      if (parameters[0] === 12) condition = evaluatePureV58ScriptCondition(parameters, v58);
      if (parameters[0] === 0) {
        const switchId = Number(parameters[1]);
        const expected = parameters[2] === 0;
        condition = (switches.get(switchId) ?? false) === expected;
      }
      frames.push({ indent, condition, active: parentIsActive(indent) && condition });
      continue;
    }
    if (command.code === 411) {
      const frame = frames.findLast((item) => item.indent === indent);
      if (frame) frame.active = parentIsActive(indent) && !frame.condition;
      continue;
    }
    if (command.code === 412) {
      const frameIndex = frames.findLastIndex((item) => item.indent === indent);
      if (frameIndex >= 0) frames.splice(frameIndex, 1);
      continue;
    }
    if (command.code === 121 && isActive()) {
      const first = Number(parameters[0]);
      const last = Number(parameters[1]);
      const value = Number(parameters[2]) === 0;
      for (let switchId = first; switchId <= last; switchId += 1) {
        if (targetSwitches.has(switchId)) switches.set(switchId, value);
      }
    }
  }
  return switches;
}

function resolveTimeBands(map: LegacyMap, mapId: number, page: LegacyPage) {
  const condition = page.conditions;
  if (condition.selfSwitchValid && !page.list.some((command) => command.code === 101)) {
    // A self-switch-only blank page in these maps is a special-event hide page,
    // not an exploration time page. It must not become an all-day mask here.
    return [];
  }
  let selectedBands = timeBands;
  if (condition.switch1Valid && condition.switch1Id === 14) {
    // System.json names Switch 14 "時間：夜". CE23 keeps it active for V58=6 and V58=0.
    selectedBands = timeBands.filter(({ legacyV58 }) => legacyV58 === 6 || legacyV58 === 0);
  } else if (condition.switch1Valid && condition.switch1Id >= 35 && condition.switch1Id <= 40) {
    if (mapId === 48 && (condition.switch1Id === 35 || condition.switch1Id === 36)) {
      // Map048 first limits both random lake pairs to V58=2..4. The inner
      // V158-derived V1 branch only chooses S35/S36, so dailyRandom is kept
      // as a runtime condition on the grouped conversations below.
      selectedBands = timeBands.filter(({ legacyV58 }) => legacyV58 >= 2 && legacyV58 <= 4);
    } else if (mapId === 161 && condition.switch1Id === 38) {
      // Map161 S38 is Monday V58=1 OR Sunday V58=5. The weekday half is
      // preserved on the explicit variants below; this is the time-band union.
      selectedBands = timeBands.filter(({ legacyV58 }) => legacyV58 === 1 || legacyV58 === 5);
    } else if (mapId === 161 && condition.switch1Id === 39) {
      // Map161 S39 is Sunday V58=6.
      selectedBands = timeBands.filter(({ legacyV58 }) => legacyV58 === 6);
    } else {
      const target = new Set([condition.switch1Id]);
      selectedBands = timeBands
        .filter(({ legacyV58 }) => runTimeSwitchSetup(map, legacyV58, target).get(condition.switch1Id) === true)
    }
  } else if (condition.switch1Valid) {
    throw new Error(`Unsupported direct bystander page condition: ${JSON.stringify(condition)}`);
  }
  if (condition.variableValid) {
    if (condition.variableId === 58) {
      // RPG Maker's variable page condition is >= the configured value.
      selectedBands = selectedBands.filter(({ legacyV58 }) => legacyV58 >= condition.variableValue);
    } else if ([31, 32, 33].includes(condition.variableId)) {
      // Presence-slot conditions are resolved through WorldPresence. An
      // impossible threshold must not mask a lower dialogue page.
      if (resolvePresenceSlotCondition(map, mapId, page).length === 0) return [];
    } else {
      throw new Error(`Unsupported direct bystander page condition: ${JSON.stringify(condition)}`);
    }
  }
  if (condition.actorValid || condition.itemValid || condition.selfSwitchValid) {
    throw new Error(`Unsupported direct bystander page condition: ${JSON.stringify(condition)}`);
  }
  return selectedBands.map(({ id }) => id);
}

function parseSpeakerAndText(raw: string, previousSpeaker: string) {
  let text = raw.replace(/^\s+|\s+$/gu, "");
  const marker = /^\\n<([^>]+)>/u.exec(text);
  const speaker = marker?.[1] ?? previousSpeaker;
  if (marker) text = text.slice(marker[0].length);
  text = text.replace(/\\n\[(\d+)\]/giu, (_match, actorId: string) => {
    const actorName = legacyActorNames.get(Number(actorId));
    if (!actorName) throw new Error(`Unknown actor-name escape in bystander dialogue: ${actorId}`);
    return actorName;
  });
  text = text.replace(/\\n/gu, "").replace(/[\r\n]/gu, "");
  return { speaker, text: text.trim() };
}

function extractTurnsFromWindows(windows: string[][]) {
  const turns: Turn[] = [];
  let speaker = "路人";
  for (const rawLines of windows) {
    let text = "";
    for (const raw of rawLines) {
      const parsed = parseSpeakerAndText(raw, speaker);
      speaker = parsed.speaker;
      text += parsed.text;
    }
    if (!text) continue;
    const previous = turns.at(-1);
    if (previous && previous.speaker === speaker) previous.text += text;
    else turns.push({ speaker, text });
  }
  return turns;
}

function extractTurns(page: LegacyPage) {
  return extractTurnsFromWindows(turnsFromMessageWindows(page));
}

function turnsFromMessageWindows(page: LegacyPage) {
  const windows: string[][] = [];
  let current: string[] | null = null;
  for (const command of page.list) {
    if (command.code === 101) {
      current = [];
      windows.push(current);
    } else if (command.code === 401 && current) {
      current.push(String(command.parameters?.[0] ?? ""));
    } else if (command.code === 0) {
      current = null;
    }
  }
  return windows;
}

function isGeneralBystanderPage(page: LegacyPage) {
  const list = page.list ?? [];
  const hasSpeakerText = list.some((command) =>
    command.code === 401 && typeof command.parameters?.[0] === "string" && command.parameters[0].includes("\\n<"),
  );
  const imageName = page.image?.characterName ?? "";
  return page.trigger === 0
    && page.priorityType === 1
    && /^(mob|Mob_|SF_People)/u.test(imageName)
    && hasSpeakerText
    && !list.some((command) => [102, 117, 201, 301].includes(command.code));
}

function readWhitelist() {
  const whitelist: string[] = [];
  for (const mapId of mapIds) {
    const map = readJson<LegacyMap>(path.resolve(process.cwd(), `../data/Map${String(mapId).padStart(3, "0")}.json`));
    for (const event of map.events.filter((item): item is LegacyEvent => Boolean(item))) {
      event.pages.forEach((page, pageIndex) => {
        const legacyId = `map${String(mapId).padStart(3, "0")}-event${event.id}-page${pageIndex + 1}`;
        const eventKey = `map${String(mapId).padStart(3, "0")}-event${event.id}`;
    if (isGeneralBystanderPage(page) && !excludedLegacyEventKeys.has(eventKey)) whitelist.push(legacyId);
      });
    }
  }
  return whitelist;
}

function render(value: unknown, indent = 0): string {
  return JSON.stringify(value, null, 2)
    .split("\n")
    .map((line, index) => (index === 0 ? line : `${" ".repeat(indent)}${line}`))
    .join("\n");
}

const whitelist = readWhitelist();
const conditionedSourceIds = new Set([
  "map001-event27-page1",
  "map135-event20-page1",
  "map011-event15-page1",
  "map016-event15-page1", "map016-event16-page1",
  "map019-event15-page1", "map019-event16-page1", "map019-event17-page1",
  "map104-event10-page1", "map104-event11-page1",
  "map082-event12-page1", "map082-event13-page1",
  "map048-event8-page1", "map048-event9-page1", "map048-event10-page1", "map048-event11-page1",
]);
type ConditionedVariant = {
  source: string;
  windowIndexes: number[];
  conditions: RuntimeCondition[];
  timeBands?: TimeBand[];
};
type ConditionedGroupVariant = {
  sources: string[];
  windowIndexes: number[][];
  conditions: RuntimeCondition[];
  timeBands?: TimeBand[];
};
type InPlaceConditionedVariant = {
  windowIndexes: number[];
  conditions: RuntimeCondition[];
  timeBands?: TimeBand[];
  effects?: RuntimeEffect[];
};

// Map038 E7-E10 start with date-partner reactions (V90=4 Keith, V90=7 captain)
// that terminate the legacy event immediately. The exploration pool has no date
// partner, so keep only the subsequent V90=0 branches here. E8/E10 additionally
// branch on whether Keith has been eliminated.
const inPlaceConditionedVariants = new Map<string, InPlaceConditionedVariant[]>([
  // Internal V58 branches are mutually exclusive dialogue, not consecutive lines.
  ["map018-event19-page1", [
    { windowIndexes: [0], timeBands: ["06-09"], conditions: [] },
    { windowIndexes: [1], timeBands: ["18-21"], conditions: [] },
  ]],
  ["map062-event25-page1", [
    { windowIndexes: [0], timeBands: ["00-06", "06-09", "21-24"], conditions: [] },
    { windowIndexes: [1], timeBands: ["09-12", "12-15", "15-18", "18-21"], conditions: [] },
  ]],
  // Map081 chooses one of four arena patterns per map visit. Both spectators
  // share the same selector so their 3:1 branch always agrees.
  ["map081-event27-page1", [
    { windowIndexes: [0], conditions: [{ kind: "locationVisitRandomModulo", selectorKey: "map081-arena-pattern", modulus: 4, remainders: [0, 2, 3] }] },
    { windowIndexes: [1], conditions: [{ kind: "locationVisitRandomModulo", selectorKey: "map081-arena-pattern", modulus: 4, remainders: [1] }] },
  ]],
  ["map081-event28-page1", [
    { windowIndexes: [0], conditions: [{ kind: "locationVisitRandomModulo", selectorKey: "map081-arena-pattern", modulus: 4, remainders: [0, 2, 3] }] },
    { windowIndexes: [1], conditions: [{ kind: "locationVisitRandomModulo", selectorKey: "map081-arena-pattern", modulus: 4, remainders: [1] }] },
  ]],
  ["map096-event12-page1", [
    { windowIndexes: [0], conditions: [{ kind: "characterExistence", characterId: "06", operator: "equals", value: "eliminated" }] },
    {
      windowIndexes: [1],
      conditions: [
        { kind: "characterExistence", characterId: "06", operator: "notEquals", value: "eliminated" },
        { kind: "characterEventProgress", characterId: "06", key: "transferredToMuofaChurch", operator: "notEquals", value: true },
      ],
    },
    {
      windowIndexes: [2],
      conditions: [
        { kind: "characterExistence", characterId: "06", operator: "notEquals", value: "eliminated" },
        { kind: "characterEventProgress", characterId: "06", key: "transferredToMuofaChurch", operator: "equals", value: true },
      ],
    },
  ]],
  // The second Map096 branch only occurs while a demon character accompanies
  // the protagonist on a date. Ordinary exploration keeps the base line.
  ["map096-event15-page1", [
    { windowIndexes: [0], conditions: [] },
  ]],
  ["map120-event1-page1", [
    {
      windowIndexes: [0, 1],
      conditions: [{ kind: "worldEventProgress", key: "muofaBrotherRecruitmentKnown", operator: "notEquals", value: true }],
      effects: [{ kind: "setWorldEventProgress", key: "muofaBrotherRecruitmentKnown", value: true }],
    },
    {
      windowIndexes: [0],
      conditions: [{ kind: "worldEventProgress", key: "muofaBrotherRecruitmentKnown", operator: "equals", value: true }],
    },
  ]],
  // The conditional branch only turns the sprite; its sole message is already
  // outside the unavailable time branch selected by this page.
  ["map131-event12-page1", [
    { windowIndexes: [0], conditions: [] },
  ]],
  ["map131-event15-page1", [
    { windowIndexes: [0], conditions: [{ kind: "characterExistence", characterId: "19", operator: "equals", value: "eliminated" }] },
    { windowIndexes: [1], conditions: [{ kind: "characterExistence", characterId: "19", operator: "notEquals", value: "eliminated" }] },
  ]],
  ["map132-event6-page1", [
    { windowIndexes: [0], conditions: [{ kind: "characterExistence", characterId: "19", operator: "equals", value: "eliminated" }] },
    { windowIndexes: [1], conditions: [{ kind: "characterExistence", characterId: "19", operator: "notEquals", value: "eliminated" }] },
  ]],
  ["map167-event8-page1", [
    { windowIndexes: [0], conditions: [{ kind: "characterExistence", characterId: "29", operator: "equals", value: "eliminated" }] },
    { windowIndexes: [1], conditions: [{ kind: "characterExistence", characterId: "29", operator: "notEquals", value: "eliminated" }] },
  ]],
  // V90 owner/date reactions are outside ordinary exploration.
  ["map173-event8-page1", [
    { windowIndexes: [1], conditions: [] },
  ]],
  ["map173-event28-page1", [
    { windowIndexes: [1], timeBands: ["06-09", "09-12"], conditions: [] },
    { windowIndexes: [2], timeBands: ["00-06", "12-15", "15-18", "18-21", "21-24"], conditions: [] },
  ]],
  ["map178-event11-page1", [
    { windowIndexes: [0], conditions: [{ kind: "characterRelationship", characterId: "43", key: "acquainted", operator: "equals", value: true }] },
    { windowIndexes: [1], conditions: [{ kind: "characterRelationship", characterId: "43", key: "acquainted", operator: "notEquals", value: true }] },
  ]],
  ["map038-event7-page1", [
    { windowIndexes: [2, 3], conditions: [] },
  ]],
  ["map038-event8-page1", [
    { windowIndexes: [2, 3], conditions: [{ kind: "characterExistence", characterId: "04", operator: "equals", value: "eliminated" }] },
    { windowIndexes: [4, 5], conditions: [{ kind: "characterExistence", characterId: "04", operator: "notEquals", value: "eliminated" }] },
  ]],
  ["map038-event9-page1", [
    { windowIndexes: [2, 3], conditions: [] },
  ]],
  ["map038-event10-page1", [
    { windowIndexes: [2, 3], conditions: [{ kind: "characterExistence", characterId: "04", operator: "equals", value: "eliminated" }] },
    { windowIndexes: [4, 5], conditions: [{ kind: "characterExistence", characterId: "04", operator: "notEquals", value: "eliminated" }] },
  ]],
]);

// These adjacent map events form one exchange, but keep the first source's
// numeric ID and reserve the following source's ID so unrelated keys do not move.
const inPlaceConversationGroups = new Map<string, string[][]>([
  ["map038-event25-page1", [["map038-event25-page1", "map038-event26-page1"]]],
  ["map095-event11-page1", [["map095-event11-page1", "map095-event12-page1"]]],
]);
const inPlaceConversationGroupFollowers = new Set(
  [...inPlaceConversationGroups.values()].flat().flatMap((sources) => sources.slice(1)),
);
const conditionedVariants: ConditionedVariant[] = [
  {
    source: "map001-event27-page1",
    windowIndexes: [0],
    conditions: [{ kind: "weekday", operator: "equals", weekdays: ["mon"] }],
  },
  {
    source: "map001-event27-page1",
    windowIndexes: [1],
    conditions: [{ kind: "weekday", operator: "notEquals", weekdays: ["mon"] }],
  },
  {
    source: "map135-event20-page1",
    windowIndexes: [0],
    timeBands: ["09-12", "12-15", "15-18", "18-21"],
    conditions: [{ kind: "characterExistence", characterId: "22", operator: "equals", value: "eliminated" }],
  },
  {
    source: "map135-event20-page1",
    windowIndexes: [1],
    timeBands: ["09-12", "12-15", "15-18", "18-21"],
    conditions: [{ kind: "characterExistence", characterId: "22", operator: "notEquals", value: "eliminated" }],
  },
  {
    source: "map011-event15-page1",
    windowIndexes: [1],
    timeBands: ["15-18"],
    conditions: [
      { kind: "weekday", operator: "notEquals", weekdays: ["wed", "fri"] },
      { kind: "characterExistence", characterId: "04", operator: "equals", value: "present" },
      { kind: "characterLocation", characterId: "04", locationId: "quingTownGate", operator: "notEquals" },
    ],
  },
  {
    source: "map011-event15-page1",
    windowIndexes: [2],
    timeBands: ["15-18"],
    conditions: [
      { kind: "weekday", operator: "notEquals", weekdays: ["wed", "fri"] },
      { kind: "characterExistence", characterId: "04", operator: "equals", value: "present" },
      { kind: "characterLocation", characterId: "04", locationId: "quingTownGate", operator: "equals" },
      { kind: "characterRelationship", characterId: "04", key: "acquainted", operator: "equals", value: true },
    ],
  },
  {
    source: "map011-event15-page1",
    windowIndexes: [3],
    timeBands: ["15-18"],
    conditions: [
      { kind: "weekday", operator: "notEquals", weekdays: ["wed", "fri"] },
      { kind: "characterExistence", characterId: "04", operator: "equals", value: "present" },
      { kind: "characterLocation", characterId: "04", locationId: "quingTownGate", operator: "equals" },
      { kind: "characterRelationship", characterId: "04", key: "acquainted", operator: "notEquals", value: true },
    ],
  },
  {
    source: "map011-event15-page1",
    windowIndexes: [4],
    timeBands: ["00-06", "06-09", "09-12", "12-15", "18-21", "21-24"],
    conditions: [],
  },
  {
    source: "map011-event15-page1",
    windowIndexes: [4],
    timeBands: ["15-18"],
    conditions: [{ kind: "weekday", operator: "equals", weekdays: ["wed", "fri"] }],
  },
  {
    source: "map011-event15-page1",
    windowIndexes: [4],
    timeBands: ["15-18"],
    conditions: [
      { kind: "weekday", operator: "notEquals", weekdays: ["wed", "fri"] },
      { kind: "characterExistence", characterId: "04", operator: "equals", value: "eliminated" },
    ],
  },
  {
    source: "map016-event15-page1",
    windowIndexes: [1],
    conditions: [],
  },
  {
    source: "map016-event16-page1",
    windowIndexes: [1],
    conditions: [],
  },
  {
    source: "map019-event15-page1",
    windowIndexes: [2],
    timeBands: ["00-06", "21-24"],
    conditions: [],
  },
  {
    source: "map019-event15-page1",
    windowIndexes: [3],
    timeBands: ["06-09", "09-12", "12-15", "15-18", "18-21"],
    conditions: [],
  },
  {
    source: "map019-event16-page1",
    windowIndexes: [2],
    timeBands: ["00-06", "21-24"],
    conditions: [],
  },
  {
    source: "map019-event16-page1",
    windowIndexes: [3],
    timeBands: ["06-09", "09-12", "12-15", "15-18", "18-21"],
    conditions: [],
  },
  {
    source: "map019-event17-page1",
    windowIndexes: [2],
    timeBands: ["09-12", "18-21"],
    conditions: [
      { kind: "weekday", operator: "notEquals", weekdays: ["wed", "fri"] },
      { kind: "characterExistence", characterId: "04", operator: "equals", value: "present" },
      { kind: "characterRelationship", characterId: "04", key: "avoidsProtagonist", operator: "notEquals", value: true },
      { kind: "characterLocation", characterId: "04", locationId: "quingCastleFirstFloorEntrance", operator: "notEquals" },
    ],
  },
  {
    source: "map019-event17-page1",
    windowIndexes: [3],
    timeBands: ["09-12", "18-21"],
    conditions: [
      { kind: "weekday", operator: "notEquals", weekdays: ["wed", "fri"] },
      { kind: "characterExistence", characterId: "04", operator: "equals", value: "present" },
      { kind: "characterRelationship", characterId: "04", key: "avoidsProtagonist", operator: "notEquals", value: true },
      { kind: "characterLocation", characterId: "04", locationId: "quingCastleFirstFloorEntrance", operator: "equals" },
      { kind: "characterRelationship", characterId: "04", key: "acquainted", operator: "equals", value: true },
    ],
  },
  {
    source: "map019-event17-page1",
    windowIndexes: [4],
    timeBands: ["00-06", "06-09", "12-15", "15-18", "21-24"],
    conditions: [],
  },
  {
    source: "map019-event17-page1",
    windowIndexes: [4],
    timeBands: ["09-12", "18-21"],
    conditions: [{ kind: "weekday", operator: "equals", weekdays: ["wed", "fri"] }],
  },
  {
    source: "map019-event17-page1",
    windowIndexes: [4],
    timeBands: ["09-12", "18-21"],
    conditions: [
      { kind: "weekday", operator: "notEquals", weekdays: ["wed", "fri"] },
      { kind: "characterExistence", characterId: "04", operator: "equals", value: "eliminated" },
    ],
  },
  {
    source: "map019-event17-page1",
    windowIndexes: [4],
    timeBands: ["09-12", "18-21"],
    conditions: [
      { kind: "weekday", operator: "notEquals", weekdays: ["wed", "fri"] },
      { kind: "characterExistence", characterId: "04", operator: "equals", value: "present" },
      { kind: "characterRelationship", characterId: "04", key: "avoidsProtagonist", operator: "equals", value: true },
    ],
  },
  {
    source: "map019-event17-page1",
    windowIndexes: [4],
    timeBands: ["09-12", "18-21"],
    conditions: [
      { kind: "weekday", operator: "notEquals", weekdays: ["wed", "fri"] },
      { kind: "characterExistence", characterId: "04", operator: "equals", value: "present" },
      { kind: "characterRelationship", characterId: "04", key: "avoidsProtagonist", operator: "notEquals", value: true },
      { kind: "characterLocation", characterId: "04", locationId: "quingCastleFirstFloorEntrance", operator: "equals" },
      { kind: "characterRelationship", characterId: "04", key: "acquainted", operator: "notEquals", value: true },
    ],
  },
  {
    source: "map104-event10-page1",
    windowIndexes: [0],
    conditions: [{ kind: "characterRelationship", characterId: "13", key: "hasBeenPlayerServant", operator: "equals", value: true }],
  },
  {
    source: "map104-event10-page1",
    windowIndexes: [1],
    conditions: [{ kind: "characterRelationship", characterId: "13", key: "hasBeenPlayerServant", operator: "notEquals", value: true }],
  },
  {
    source: "map104-event11-page1",
    windowIndexes: [0],
    conditions: [],
  },
];

function acquaintanceAndTrainingVariants(source: string, characterId: string): ConditionedVariant[] {
  return [
    {
      source,
      windowIndexes: [0],
      conditions: [
        { kind: "characterRelationship", characterId, key: "acquainted", operator: "equals", value: true },
        { kind: "characterActivity", characterId, key: "inTrainingRoom", operator: "equals", value: true },
      ],
    },
    {
      source,
      windowIndexes: [1],
      conditions: [
        { kind: "characterRelationship", characterId, key: "acquainted", operator: "equals", value: true },
        { kind: "characterActivity", characterId, key: "inTrainingRoom", operator: "notEquals", value: true },
      ],
    },
    {
      source,
      windowIndexes: [2],
      conditions: [{ kind: "characterRelationship", characterId, key: "acquainted", operator: "notEquals", value: true }],
    },
  ];
}

function acquaintanceVariants(source: string, characterId: string): ConditionedVariant[] {
  return [
    {
      source,
      windowIndexes: [0],
      conditions: [{ kind: "characterRelationship", characterId, key: "acquainted", operator: "equals", value: true }],
    },
    {
      source,
      windowIndexes: [1],
      conditions: [{ kind: "characterRelationship", characterId, key: "acquainted", operator: "notEquals", value: true }],
    },
  ];
}

function trainingRoomVariants(source: string, characterId: string): ConditionedVariant[] {
  return [
    {
      source,
      windowIndexes: [0],
      conditions: [{ kind: "characterActivity", characterId, key: "inTrainingRoom", operator: "equals", value: true }],
    },
    {
      source,
      windowIndexes: [1],
      conditions: [{ kind: "characterActivity", characterId, key: "inTrainingRoom", operator: "notEquals", value: true }],
    },
  ];
}

function existenceVariants(source: string, characterId: string): ConditionedVariant[] {
  return [
    {
      source,
      windowIndexes: [0],
      conditions: [{ kind: "characterExistence", characterId, operator: "equals", value: "eliminated" }],
    },
    {
      source,
      windowIndexes: [1],
      conditions: [{ kind: "characterExistence", characterId, operator: "notEquals", value: "eliminated" }],
    },
  ];
}

const privateConditionedVariants: ConditionedVariant[] = [
  ...acquaintanceAndTrainingVariants("map102-event9-page1", "03"),
  ...acquaintanceAndTrainingVariants("map102-event10-page1", "03"),
  {
    source: "map105-event9-page1",
    windowIndexes: [0],
    conditions: [{ kind: "characterRelationship", characterId: "04", key: "acquainted", operator: "equals", value: true }],
  },
  {
    source: "map105-event9-page1",
    windowIndexes: [1],
    conditions: [
      { kind: "characterRelationship", characterId: "04", key: "acquainted", operator: "notEquals", value: true },
      { kind: "characterRelationship", characterId: "16", key: "acquainted", operator: "equals", value: true },
    ],
  },
  {
    source: "map105-event9-page1",
    windowIndexes: [2],
    conditions: [
      { kind: "characterRelationship", characterId: "04", key: "acquainted", operator: "notEquals", value: true },
      { kind: "characterRelationship", characterId: "16", key: "acquainted", operator: "notEquals", value: true },
    ],
  },
  ...(["06-09", "09-12", "18-21"] as TimeBand[]).flatMap((timeBand, index): ConditionedVariant[] => [
    {
      source: "map105-event10-page1",
      windowIndexes: [index],
      timeBands: [timeBand],
      conditions: [{ kind: "characterRelationship", characterId: "04", key: "acquainted", operator: "equals", value: true }],
    },
    {
      source: "map105-event10-page1",
      windowIndexes: [index + 3],
      timeBands: [timeBand],
      conditions: [
        { kind: "characterRelationship", characterId: "04", key: "acquainted", operator: "notEquals", value: true },
        { kind: "characterRelationship", characterId: "16", key: "acquainted", operator: "equals", value: true },
      ],
    },
    {
      source: "map105-event10-page1",
      windowIndexes: [index + 6],
      timeBands: [timeBand],
      conditions: [
        { kind: "characterRelationship", characterId: "04", key: "acquainted", operator: "notEquals", value: true },
        { kind: "characterRelationship", characterId: "16", key: "acquainted", operator: "notEquals", value: true },
      ],
    },
  ]),
  {
    source: "map108-event14-page1",
    windowIndexes: [0],
    conditions: [{ kind: "characterRelationship", characterId: "10", key: "acquainted", operator: "equals", value: true }],
  },
  {
    source: "map108-event14-page1",
    windowIndexes: [1],
    conditions: [{ kind: "characterRelationship", characterId: "10", key: "acquainted", operator: "notEquals", value: true }],
  },
  {
    source: "map108-event14-page1",
    windowIndexes: [2],
    conditions: [{ kind: "characterRelationship", characterId: "09", key: "acquainted", operator: "equals", value: true }],
  },
  {
    source: "map108-event14-page1",
    windowIndexes: [3],
    conditions: [{ kind: "characterRelationship", characterId: "09", key: "acquainted", operator: "notEquals", value: true }],
  },
  {
    source: "map108-event14-page1",
    windowIndexes: [4],
    conditions: [],
  },
  {
    source: "map110-event10-page1",
    windowIndexes: [0],
    conditions: [{ kind: "characterRelationship", characterId: "41", key: "acquainted", operator: "equals", value: true }],
  },
  {
    source: "map110-event10-page1",
    windowIndexes: [1],
    conditions: [
      { kind: "characterRelationship", characterId: "41", key: "acquainted", operator: "notEquals", value: true },
      { kind: "worldEventProgress", key: "metMarkAtCabaret", operator: "equals", value: true },
    ],
  },
  {
    source: "map110-event10-page1",
    windowIndexes: [2],
    conditions: [
      { kind: "characterRelationship", characterId: "41", key: "acquainted", operator: "notEquals", value: true },
      { kind: "worldEventProgress", key: "metMarkAtCabaret", operator: "notEquals", value: true },
    ],
  },
  ...acquaintanceVariants("map114-event5-page1", "42"),
  ...acquaintanceAndTrainingVariants("map150-event9-page1", "35"),
  ...acquaintanceAndTrainingVariants("map151-event10-page1", "31"),
  ...acquaintanceAndTrainingVariants("map151-event11-page1", "31"),
  ...acquaintanceAndTrainingVariants("map152-event10-page1", "38"),
  ...acquaintanceAndTrainingVariants("map152-event11-page1", "38"),
  ...acquaintanceAndTrainingVariants("map156-event9-page1", "20"),
  ...acquaintanceAndTrainingVariants("map156-event10-page1", "20"),
  ...acquaintanceAndTrainingVariants("map159-event10-page1", "24"),
  ...acquaintanceAndTrainingVariants("map159-event11-page1", "24"),
  ...(["06-09", "18-21"] as TimeBand[]).flatMap((timeBand): ConditionedVariant[] =>
    trainingRoomVariants("map161-event9-page1", "23").map((variant) => ({
      ...variant,
      timeBands: [timeBand],
      conditions: [
        { kind: "weekday", operator: "equals", weekdays: [timeBand === "06-09" ? "mon" : "sun"] },
        ...variant.conditions,
      ],
    })),
  ),
  ...trainingRoomVariants("map161-event10-page1", "23").map((variant) => ({
    ...variant,
    timeBands: ["21-24"],
    conditions: [{ kind: "weekday", operator: "equals", weekdays: ["sun"] }, ...variant.conditions],
  })),
  { source: "map179-event19-page1", windowIndexes: [0], conditions: [] },
  { source: "map179-event20-page1", windowIndexes: [0], conditions: [] },
  ...existenceVariants("map186-event10-page2", "40"),
  ...existenceVariants("map187-event1-page1", "44"),
  ...existenceVariants("map187-event15-page1", "44"),
];

// Message windows excluded here belong to date-companion reactions. They are
// not ordinary exploration dialogue and will be reconnected with the date
// system instead of being silently discarded by the bystander generator.
const intentionallyExcludedWindowIndexesBySource = new Map<string, number[]>([
  ["map011-event15-page1", [0]],
  ["map016-event15-page1", [0]],
  ["map016-event16-page1", [0]],
  ["map019-event15-page1", [0, 1]],
  ["map019-event16-page1", [0, 1]],
  ["map019-event17-page1", [0, 1]],
  ["map038-event7-page1", [0, 1]],
  ["map038-event8-page1", [0, 1]],
  ["map038-event9-page1", [0, 1]],
  ["map038-event10-page1", [0, 1]],
  ["map096-event15-page1", [1, 2]],
  ["map173-event8-page1", [0]],
  ["map173-event28-page1", [0]],
]);

const leisurelandWeekdays: WeekdayId[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const conditionedGroupVariants: ConditionedGroupVariant[] = [
  ...leisurelandWeekdays.map((weekday, index) => ({
  // E13 starts the movie conversation; E12 is the response.
  sources: ["map082-event13-page1", "map082-event12-page1"],
  windowIndexes: [[index], [index]],
  conditions: [{ kind: "weekday", operator: "equals", weekdays: [weekday] }],
  } satisfies ConditionedGroupVariant)),
  {
    // E9 starts the first lake conversation; E8 is the response.
    sources: ["map048-event9-page1", "map048-event8-page1"],
    windowIndexes: [[0], [0]],
    timeBands: ["09-12", "12-15", "15-18"],
    conditions: [{ kind: "dailyRandomModulo", modulus: 5, remainders: [0, 2] }],
  },
  {
    // E10 starts the second lake conversation; E11 is the response.
    sources: ["map048-event10-page1", "map048-event11-page1"],
    windowIndexes: [[0], [0]],
    timeBands: ["09-12", "12-15", "15-18"],
    conditions: [{ kind: "dailyRandomModulo", modulus: 5, remainders: [1, 2] }],
  },
];

// Keep the historical variant definitions as reference, but only activate
// entries whose source map is in the current public-exploration scope.
const activeConditionedSourceIds = new Set(
  [...conditionedSourceIds].filter((source) => mapIds.includes(parseLegacyId(source).mapId)),
);
const activeConditionedVariants = conditionedVariants.filter((variant) =>
  mapIds.includes(parseLegacyId(variant.source).mapId),
);

// Map016 E16 is the shorter duplicate of Map011 E15's gatekeeper-A dialogue
// after both maps were merged into quingTownGate. Keep its generated ID reserved
// so unrelated bystander translation keys remain stable.
const suppressedMergedBystanderSources = new Set(["map016-event16-page1"]);
// Map108 E14 repeats the maid introduction in adjacent legacy branches with
// only 「この」 added. Keep the natural window 4 version and reserve the
// omitted window 3 ID so every later bystander translation key stays stable.
const suppressedConditionedVariantKeys = new Set(["map108-event14-page1:3"]);
const speakerOverridesBySourceWindow = new Map<string, string>([
  ["map011-event15-page1:4", "門番の女A"],
  ["map016-event15-page1:1", "門番の女B"],
]);
const activeConditionedGroupVariants = conditionedGroupVariants.filter((variant) =>
  variant.sources.every((source) => mapIds.includes(parseLegacyId(source).mapId)),
);
const privateVariantSourceIds = new Set(privateConditionedVariants.map((variant) => variant.source));
const missingPrivateVariants = privateBystanderSourceIds.filter((source) => !privateVariantSourceIds.has(source));
if (missingPrivateVariants.length > 0) {
  throw new Error(`Private bystander sources lack conditioned variants: ${missingPrivateVariants.join(", ")}`);
}
const sourceMapIds = [...new Set([
  ...mapIds,
  ...privateBystanderSourceIds.map((source) => parseLegacyId(source).mapId),
])];
const maps = new Map<number, LegacyMap>();
for (const mapId of sourceMapIds) maps.set(mapId, readJson<LegacyMap>(path.resolve(process.cwd(), `../data/Map${String(mapId).padStart(3, "0")}.json`)));

const conversations = new Map<string, LegacyConversation>();
for (const legacyId of [...whitelist, ...privateBystanderSourceIds]) {
  const { mapId, eventId, pageIndex } = parseLegacyId(legacyId);
  const map = maps.get(mapId);
  const event = map?.events.find((item) => item?.id === eventId);
  const page = event?.pages[pageIndex];
  if (!map || !page) throw new Error(`Missing source for ${legacyId}`);
  const turns = extractTurns(page);
  if (turns.length === 0) throw new Error(`No dialogue turns found for ${legacyId}`);
  conversations.set(legacyId, {
    legacyId,
    mapId,
    eventId,
    pageIndex,
    page,
    turns,
    timeBands: resolveTimeBands(map, mapId, page),
    conditions: resolveRuntimeConditions(map, mapId, page),
  });
}

const resolvedDialogueBranchSources = new Set([
  ...activeConditionedSourceIds,
  ...inPlaceConditionedVariants.keys(),
  ...activeConditionedGroupVariants.flatMap((variant) => variant.sources),
  ...privateVariantSourceIds,
]);
const unresolvedDialogueBranchSources = [...conversations.values()]
  .filter((source) => source.page.list.some((command) => command.code === 111))
  .filter((source) => !resolvedDialogueBranchSources.has(source.legacyId))
  .map((source) => source.legacyId);
if (unresolvedDialogueBranchSources.length > 0) {
  throw new Error(
    `Bystander pages contain unresolved internal dialogue branches: ${unresolvedDialogueBranchSources.join(", ")}`,
  );
}

for (const source of conversations.values()) {
  if (!source.page.list.some((command) => command.code === 111)) continue;
  const coveredIndexes = new Set<number>();
  for (const variant of inPlaceConditionedVariants.get(source.legacyId) ?? []) {
    variant.windowIndexes.forEach((index) => coveredIndexes.add(index));
  }
  for (const variant of [...activeConditionedVariants, ...privateConditionedVariants]) {
    if (variant.source !== source.legacyId) continue;
    variant.windowIndexes.forEach((index) => coveredIndexes.add(index));
  }
  for (const variant of activeConditionedGroupVariants) {
    const sourceIndex = variant.sources.indexOf(source.legacyId);
    if (sourceIndex < 0) continue;
    variant.windowIndexes[sourceIndex].forEach((index) => coveredIndexes.add(index));
  }
  const excludedIndexes = new Set(intentionallyExcludedWindowIndexesBySource.get(source.legacyId) ?? []);
  const overlappingIndexes = [...coveredIndexes].filter((index) => excludedIndexes.has(index));
  const windowCount = turnsFromMessageWindows(source.page).length;
  const missingIndexes = Array.from({ length: windowCount }, (_unused, index) => index)
    .filter((index) => !coveredIndexes.has(index) && !excludedIndexes.has(index));
  const invalidIndexes = [...coveredIndexes, ...excludedIndexes]
    .filter((index) => index < 0 || index >= windowCount);
  if (overlappingIndexes.length > 0 || missingIndexes.length > 0 || invalidIndexes.length > 0) {
    throw new Error(
      `Bystander branch window coverage is invalid for ${source.legacyId}: `
      + `missing=${missingIndexes.join(",")} overlap=${overlappingIndexes.join(",")} invalid=${invalidIndexes.join(",")}`,
    );
  }
}

type PageDescriptor = {
  pageIndex: number;
  timeBands: TimeBand[];
  conditions: RuntimeCondition[];
};

const pageDescriptorsByEvent = new Map<string, PageDescriptor[]>();
for (const source of conversations.values()) {
  const eventKey = `${source.mapId}:${source.eventId}`;
  const map = maps.get(source.mapId);
  const event = map?.events.find((item) => item?.id === source.eventId);
  if (!map || !event) throw new Error(`Missing event for ${source.legacyId}`);
  if (!pageDescriptorsByEvent.has(eventKey)) {
    pageDescriptorsByEvent.set(eventKey, event.pages.map((page, pageIndex) => ({
      pageIndex,
      timeBands: resolveTimeBands(map, source.mapId, page),
      conditions: resolveRuntimeConditions(map, source.mapId, page),
    })));
  }
}

function invertRuntimeCondition(condition: RuntimeCondition): RuntimeCondition {
  return { ...condition, operator: condition.operator === "equals" ? "notEquals" : "equals" };
}

function effectiveSource(source: LegacyConversation) {
  const descriptors = pageDescriptorsByEvent.get(`${source.mapId}:${source.eventId}`) ?? [];
  const sourceDescriptor = descriptors.find((descriptor) => descriptor.pageIndex === source.pageIndex);
  if (!sourceDescriptor) throw new Error(`Missing page descriptor for ${source.legacyId}`);
  const effectiveConditionsByBand = new Map<TimeBand, RuntimeCondition[] | null>();
  for (const band of source.timeBands) {
    const higherPages = descriptors.filter((descriptor) => descriptor.pageIndex > source.pageIndex && descriptor.timeBands.includes(band));
    let conditions: RuntimeCondition[] | null = [...sourceDescriptor.conditions];
    for (const higherPage of higherPages) {
      if (higherPage.conditions.length === 0) {
        conditions = null;
        break;
      }
      if (higherPage.conditions.length !== 1) {
        throw new Error(`Unsupported overlapping bystander page conditions: ${source.legacyId}`);
      }
      conditions = [...(conditions ?? []), invertRuntimeCondition(higherPage.conditions[0])];
    }
    effectiveConditionsByBand.set(band, conditions);
  }
  const visibleBands = [...effectiveConditionsByBand.entries()]
    .filter(([, conditions]) => conditions !== null)
    .map(([band]) => band);
  const conditionKeys = new Set(
    [...effectiveConditionsByBand.values()]
      .filter((conditions): conditions is RuntimeCondition[] => conditions !== null)
      .map((conditions) => JSON.stringify(conditions)),
  );
  if (conditionKeys.size > 1) throw new Error(`Bystander page condition changes by time band: ${source.legacyId}`);
  const conditions = conditionKeys.size === 0 ? [] : JSON.parse([...conditionKeys][0]) as RuntimeCondition[];
  return { timeBands: visibleBands, conditions };
}

const groupedLegacyIds = new Set(groupDefinitions.flat());
const generated: {
  mapId: number;
  timeBands: TimeBand[];
  id: string;
  turns: Turn[];
  conditions: RuntimeCondition[];
  effects?: RuntimeEffect[];
}[] = [];
let generatedId = 1;
for (const group of groupDefinitions) {
  const sources = group.map((legacyId) => conversations.get(legacyId));
  if (sources.some((source) => !source)) throw new Error(`Missing conversation group source: ${group.join(", ")}`);
  const validSources = sources as LegacyConversation[];
  const effectiveSources = validSources.map(effectiveSource);
  const timeSet = new Set(effectiveSources[0].timeBands);
  for (const source of validSources.slice(1)) {
    const sourceBands = effectiveSource(source).timeBands;
    for (const band of [...timeSet]) if (!sourceBands.includes(band)) timeSet.delete(band);
  }
  const conditionKeys = new Set(effectiveSources.map(({ conditions }) => JSON.stringify(conditions)));
  if (conditionKeys.size > 1) throw new Error(`Grouped bystander conditions differ: ${group.join(", ")}`);
  generated.push({
    mapId: validSources[0].mapId,
    timeBands: timeBands.map(({ id }) => id).filter((id) => timeSet.has(id)),
    id: `bystander-${String(generatedId++).padStart(3, "0")}`,
    turns: validSources.flatMap((source) => source.turns),
    conditions: effectiveSources[0].conditions,
  });
}
for (const legacyId of whitelist) {
  if (groupedLegacyIds.has(legacyId)) continue;
  if (activeConditionedSourceIds.has(legacyId)) continue;
  const source = conversations.get(legacyId);
  if (!source) throw new Error(`Missing conversation source: ${legacyId}`);
  const effective = effectiveSource(source);
  const id = `bystander-${String(generatedId++).padStart(3, "0")}`;
  if (inPlaceConversationGroupFollowers.has(legacyId)) continue;
  const inPlaceGroups = inPlaceConversationGroups.get(legacyId);
  if (inPlaceGroups) {
    for (const group of inPlaceGroups) {
      const sources = group.map((sourceId) => conversations.get(sourceId));
      if (sources.some((entry) => !entry)) throw new Error(`Missing in-place conversation group source: ${group.join(", ")}`);
      const validSources = sources as LegacyConversation[];
      const effectiveSources = validSources.map(effectiveSource);
      const timeKeys = new Set(effectiveSources.map(({ timeBands: bands }) => JSON.stringify(bands)));
      const conditionKeys = new Set(effectiveSources.map(({ conditions }) => JSON.stringify(conditions)));
      if (timeKeys.size > 1 || conditionKeys.size > 1) {
        throw new Error(`In-place conversation group conditions differ: ${group.join(", ")}`);
      }
      generated.push({
        mapId: source.mapId,
        timeBands: effective.timeBands,
        id,
        turns: validSources.flatMap((entry) => entry.turns),
        conditions: effective.conditions,
      });
    }
    continue;
  }
  const inPlaceVariants = inPlaceConditionedVariants.get(legacyId);
  if (inPlaceVariants) {
    const windows = turnsFromMessageWindows(source.page);
    inPlaceVariants.forEach((variant, variantIndex) => {
      const sourceBands = new Set(effective.timeBands);
      const selectedTimeBands = (variant.timeBands ?? effective.timeBands)
        .filter((band) => sourceBands.has(band));
      const selectedWindows = variant.windowIndexes
        .map((index) => windows[index])
        .filter((window): window is string[] => Boolean(window));
      const turns = extractTurnsFromWindows(selectedWindows);
      if (turns.length === 0 || selectedTimeBands.length === 0) {
        throw new Error(`Invalid in-place bystander variant: ${legacyId}`);
      }
      generated.push({
        mapId: source.mapId,
        timeBands: selectedTimeBands,
        id: variantIndex === 0 ? id : `${id}-${variantIndex + 1}`,
        turns,
        conditions: [...effective.conditions, ...variant.conditions],
        ...(variant.effects ? { effects: variant.effects } : {}),
      });
    });
    continue;
  }
  generated.push({
    mapId: source.mapId,
    timeBands: effective.timeBands,
    id,
    turns: source.turns,
    conditions: effective.conditions,
  });
}
function appendConditionedVariants(variants: readonly ConditionedVariant[]) {
  for (const variant of variants) {
    const source = conversations.get(variant.source);
    if (!source) throw new Error(`Missing conditioned conversation source: ${variant.source}`);
    const effective = effectiveSource(source);
    const sourceBands = new Set(effective.timeBands);
    const selectedTimeBands = (variant.timeBands ?? effective.timeBands).filter((band) => sourceBands.has(band));
    const windows = turnsFromMessageWindows(source.page);
    const selectedWindows = variant.windowIndexes.map((index) => windows[index]).filter((window): window is string[] => Boolean(window));
    const rawTurns = extractTurnsFromWindows(selectedWindows);
    const speakerOverride = speakerOverridesBySourceWindow.get(`${variant.source}:${variant.windowIndexes.join(",")}`);
    const turns = speakerOverride ? rawTurns.map((turn) => ({ ...turn, speaker: speakerOverride })) : rawTurns;
    if (turns.length === 0 || selectedTimeBands.length === 0) {
      throw new Error(`Invalid conditioned bystander variant: ${variant.source}`);
    }
    const id = `bystander-${String(generatedId++).padStart(3, "0")}`;
    const variantKey = `${variant.source}:${variant.windowIndexes.join(",")}`;
    if (suppressedMergedBystanderSources.has(variant.source) || suppressedConditionedVariantKeys.has(variantKey)) continue;
    generated.push({
      mapId: source.mapId,
      timeBands: selectedTimeBands,
      id,
      turns,
      conditions: [...effective.conditions, ...variant.conditions],
    });
  }
}
appendConditionedVariants(activeConditionedVariants);
for (const variant of activeConditionedGroupVariants) {
  const sources = variant.sources.map((legacyId) => conversations.get(legacyId));
  if (sources.some((source) => !source)) throw new Error(`Missing conditioned conversation group source: ${variant.sources.join(", ")}`);
  const validSources = sources as LegacyConversation[];
  if (variant.windowIndexes.length !== validSources.length) {
    throw new Error(`Conditioned conversation group window mismatch: ${variant.sources.join(", ")}`);
  }
  const effectiveSources = validSources.map(effectiveSource);
  const conditionKeys = new Set(effectiveSources.map(({ conditions }) => JSON.stringify(conditions)));
  if (conditionKeys.size > 1) throw new Error(`Conditioned group conditions differ: ${variant.sources.join(", ")}`);
  const selectedTimeBands = (variant.timeBands ?? allTimeBands).filter((band) =>
    effectiveSources.every((source) => source.timeBands.includes(band)),
  );
  const turns = validSources.flatMap((source, sourceIndex) => {
    const windows = turnsFromMessageWindows(source.page);
    const selectedWindows = variant.windowIndexes[sourceIndex]
      .map((index) => windows[index])
      .filter((window): window is string[] => Boolean(window));
    return extractTurnsFromWindows(selectedWindows);
  });
  if (turns.length === 0 || selectedTimeBands.length === 0) {
    throw new Error(`Invalid conditioned bystander group: ${variant.sources.join(", ")}`);
  }
  generated.push({
    mapId: validSources[0].mapId,
    timeBands: selectedTimeBands,
    id: `bystander-${String(generatedId++).padStart(3, "0")}`,
    turns,
    conditions: [...effectiveSources[0].conditions, ...variant.conditions],
  });
}

if (generatedId !== 544) {
  throw new Error(`Existing bystander ID sequence changed; expected the next private ID to be 544, received ${generatedId}`);
}
appendConditionedVariants(privateConditionedVariants);

// These lines were revised through the developer text editor after their
// initial legacy import. Regeneration must preserve the published source text
// instead of silently reverting it to the raw RPG Maker message windows.
const publishedTurnOverridesById = new Map<string, Turn[]>([
  ["bystander-010", [{ speaker: "町民の婆さん", text: "大昔のクイング地方の人は魔族と敵対していて、何度も戦いが繰り広げられたそうだ。今は和解して、すごく平和だけどね。" }]],
  ["bystander-011", [{ speaker: "観光客の女", text: "ここがクイング町かぁ。宿屋が結構大きいな。" }]],
  ["bystander-012", [{ speaker: "町民の男", text: "この池ってなんで柵とかが無いんだろうね。絶対今まで落ちた人が何人もいるでしょ。酔っぱらいとか。" }]],
  ["bystander-013", [{ speaker: "町民の女", text: "この町は優秀な騎士団に守られているから、魔物に襲われる心配もなく、観光に最適だよ。俺のおすすめスポットは……桃パラって店かな。女なら一度は行かないと。" }]],
  ["bystander-014", [{ speaker: "町民の男", text: "馬車はよく利用しますが、満員馬車は本当に最悪なんです。特に男性にとって。はぁ……チアンがよくても、チカンはいなくならないんですね。" }]],
  ["bystander-061", [{ speaker: "門番", text: "魔王城に門番は本当にひつようなのかな？\n 魔王より強い魔族なんかいないし……。" }]],
  ["bystander-095", [
    { speaker: "騎士の女Ａ", text: "俺はどっちかっつーと団長派だ。普段あんな感じの男団長がベッドで可愛く鳴くところを想像したら、めっちゃ興奮しねぇか？" },
    { speaker: "騎士の女Ｂ", text: "お前、相変わらずのゲテモノずきだな（笑）" },
  ]],
  ["bystander-096-2", [
    { speaker: "騎士の女Ａ", text: "キースさんはもう騎士団のアイドルと化してるから、抜け駆けするなら、相当な覚悟がないと。" },
    { speaker: "騎士の女Ｂ", text: "過激なファンに刺されたりすんの？　こえぇな。" },
  ]],
  ["bystander-097", [
    { speaker: "兵士の女Ａ", text: "気が強い男ほど本当は女に守って欲しいという欲求を抱えているらしいぜ。" },
    { speaker: "兵士の女Ｂ", text: "気ぃ強い男って、征服欲そそるよな。" },
  ]],
  ["bystander-098-2", [
    { speaker: "騎士の女Ａ", text: "キースちゃんを自分の男にしてえな～。あいつ、なかなかガード硬えわ。" },
    { speaker: "騎士の女Ｂ", text: "はいはい。お前、いつもそれ言ってるな。" },
  ]],
  ["bystander-099", [{ speaker: "騎士の女", text: "ここはいつも騒がしいな。でも料理がうまいから我慢できる。" }]],
  ["bystander-100", [{ speaker: "兵士の女", text: "食堂のおじちゃんは兵士達にとってお父さんみたいな存在だ。" }]],
  ["bystander-103", [{ speaker: "兵士の女", text: "もぐもぐ、むしゃむしゃ……。" }]],
  ["bystander-104", [
    { speaker: "兵士長", text: "この前、生理痛が３日連続ですげぇ来たんだよ。もう、冷や汗だっらだら、手も震えっぱなしでよ。それでも耐え抜いて、その３日の間は賊を３人も捕らえたんだぜ？" },
    { speaker: "兵士の女", text: "おおっ、さすが隊長！　よっ！　女の中の女！" },
  ]],
  ["bystander-007", [{ speaker: "町民の女", text: "桃パラでスッキリしてぇな、だが金がねぇんだわこれが……。" }]],
  ["bystander-563", [{ speaker: "メイドの男", text: "旦那様はお仕事の都合でしばらく不在です。旦那様に何かご用があればまた別日にお願いします。" }]],
  ["bystander-566", [{ speaker: "メイドの男", text: "はい、わたくしはこのお屋敷のメイドです。まあ、このカッコを見ればわかりますよね。" }]],
  ["bystander-494-2", [{ speaker: "温泉宿のおじさん", text: "お客様。こちらへの立ち入りはご連慮ください。" }]],
  ["bystander-137", [{ speaker: "女", text: "\\color[red]{病気}になりたくなかったらあそこの毒の洞窟には近づくなよ。明らかに人体に悪そうな気体が漂っている。" }]],
  ["bystander-522", [{ speaker: "兵士の女", text: "騎士団執務室はあちらです。" }]],
  ["bystander-524", [{ speaker: "城務めの男", text: "食堂はあちらです。城に勤める人たちがあそこの食堂を利用しています。" }]],
  ["bystander-527", [{ speaker: "騎士の女", text: "ここは音が響く。あまり大声で話さないように。" }]],
]);
for (const entry of generated) {
  const override = publishedTurnOverridesById.get(entry.id);
  if (override) entry.turns = override;
}

const locations = new Map<string, Array<{
  id: string;
  when: { kind: "all"; conditions: unknown[] };
  effects?: RuntimeEffect[];
  turns: Array<Turn & { speakerKey: string; textKey: string }>;
}>>();
for (const entry of generated.filter((candidate) => candidate.timeBands.length > 0)) {
  const locationId = locationIdBySourceMap[entry.mapId];
  if (!locationId) throw new Error(`Missing locationId for bystander source Map${String(entry.mapId).padStart(3, "0")}.`);
  const items = locations.get(locationId) ?? [];
  items.push({
    id: entry.id,
    when: {
      kind: "all",
      conditions: [
        { kind: "timeBand", operator: "in", timeBands: entry.timeBands },
        ...entry.conditions,
      ],
    },
    ...(entry.effects ? { effects: entry.effects } : {}),
    turns: entry.turns.map((turn, turnIndex) => ({
      speaker: turn.speaker,
      text: turn.text,
      speakerKey: `bystander.${entry.id}.turn.${turnIndex}.speaker`,
      textKey: `bystander.${entry.id}.turn.${turnIndex}.text`,
    })),
  });
  locations.set(locationId, items);
}

const catalog = {
  version: 1,
  locations: Object.fromEntries(locations),
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function validateCanonicalCondition(value: unknown, source: string): void {
  if (!isRecord(value) || typeof value.kind !== "string") {
    throw new Error(`Invalid canonical bystander condition: ${source}`);
  }
  if (value.kind === "all" || value.kind === "any") {
    if (!Array.isArray(value.conditions)) throw new Error(`Invalid composite condition: ${source}`);
    value.conditions.forEach((condition, index) => validateCanonicalCondition(condition, `${source}.conditions[${index}]`));
    return;
  }
  if (value.kind === "not") {
    validateCanonicalCondition(value.condition, `${source}.condition`);
    return;
  }
  const supportedLeafKinds = new Set([
    "always",
    "never",
    "timeBand",
    "weekday",
    "dailyRandomModulo",
    "locationVisitRandomModulo",
    "worldEventProgress",
    "characterEventProgress",
    "characterRelationship",
    "characterActivity",
    "characterExistence",
    "characterLocation",
    "characterLocationSlot",
    "stateValue",
  ]);
  if (!supportedLeafKinds.has(value.kind)) throw new Error(`Unsupported canonical condition kind: ${source}.${value.kind}`);
}

function validateCanonicalCatalog(catalogFile: string): number {
  if (!fs.existsSync(catalogFile)) throw new Error(`Missing canonical bystander catalog: ${catalogFile}`);
  const parsed: unknown = JSON.parse(fs.readFileSync(catalogFile, "utf8"));
  if (!isRecord(parsed) || parsed.version !== 1 || !isRecord(parsed.locations)) {
    throw new Error("Invalid canonical bystander catalog root.");
  }
  const knownLocationIds = new Set(Object.values(locationIdBySourceMap));
  const ids = new Set<string>();
  const textKeys = new Set<string>();
  let itemCount = 0;
  for (const [locationId, rawItems] of Object.entries(parsed.locations)) {
    if (!knownLocationIds.has(locationId)) throw new Error(`Unknown locationId in canonical bystander catalog: ${locationId}`);
    if (!Array.isArray(rawItems)) throw new Error(`Invalid canonical bystander location list: ${locationId}`);
    rawItems.forEach((rawItem, itemIndex) => {
      const source = `${locationId}[${itemIndex}]`;
      if (!isRecord(rawItem) || typeof rawItem.id !== "string" || rawItem.id.length === 0) {
        throw new Error(`Invalid canonical bystander item: ${source}`);
      }
      if (ids.has(rawItem.id)) throw new Error(`Duplicate canonical bystander id: ${rawItem.id}`);
      ids.add(rawItem.id);
      validateCanonicalCondition(rawItem.when, `${source}.when`);
      if (!Array.isArray(rawItem.turns) || rawItem.turns.length === 0) {
        throw new Error(`Canonical bystander item has no turns: ${source}`);
      }
      rawItem.turns.forEach((rawTurn, turnIndex) => {
        if (!isRecord(rawTurn)
          || typeof rawTurn.speaker !== "string"
          || typeof rawTurn.text !== "string"
          || typeof rawTurn.speakerKey !== "string"
          || typeof rawTurn.textKey !== "string") {
          throw new Error(`Invalid canonical bystander turn: ${source}.turns[${turnIndex}]`);
        }
        for (const key of [rawTurn.speakerKey, rawTurn.textKey]) {
          if (textKeys.has(key)) throw new Error(`Duplicate canonical bystander text key: ${key}`);
          textKeys.add(key);
        }
      });
      itemCount += 1;
    });
  }
  const tavernItems = parsed.locations.quingTownTavern;
  if (!Array.isArray(tavernItems)) throw new Error("Missing quingTownTavern canonical bystander list.");
  const oddThoughts = tavernItems.find((item) => isRecord(item) && item.id === "bystander-289");
  if (!isRecord(oddThoughts) || !Array.isArray(oddThoughts.turns) || oddThoughts.turns.length !== 2) {
    throw new Error("Map095 E11/E12 must remain one two-turn bystander-289 item.");
  }
  if (ids.has("bystander-290")) throw new Error("bystander-290 must remain reserved after the Map095 E11/E12 merge.");
  return itemCount;
}

const catalogPath = path.resolve(process.cwd(), "src/content/bystanders/catalog.json");
const checkOnly = process.argv.includes("--check-conditions");
const forceImport = process.argv.includes("--force-import");
if (!checkOnly && (!fs.existsSync(catalogPath) || forceImport)) {
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`, "utf8");
}
const canonicalItemCount = validateCanonicalCatalog(catalogPath);
console.log(`Validated ${generated.length} conversation groups from ${whitelist.length} legacy pages.`);
console.log(`Canonical catalog: ${catalogPath} (${canonicalItemCount} items${fs.existsSync(catalogPath) && !forceImport ? ", preserved" : ""})`);
