import fs from "node:fs";
import path from "node:path";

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
  | { kind: "characterEventProgress"; characterId: string; key: string; operator: "equals" | "notEquals"; value: boolean | number | string }
  | { kind: "characterRelationship"; characterId: string; key: "acquainted" | "hasBeenPlayerServant" | "avoidsProtagonist"; operator: "equals" | "notEquals"; value: boolean }
  | { kind: "characterActivity"; characterId: string; key: "inTrainingRoom"; operator: "equals" | "notEquals"; value: boolean }
  | { kind: "characterExistence"; characterId: string; operator: "equals" | "notEquals"; value: "present" | "eliminated" }
  | { kind: "characterLocation"; characterId: string; locationId: string; operator: "equals" | "notEquals" }
  | { kind: "characterLocationSlot"; characterId: string; locationId: string; slot: 1 | 2 | 3; operator: "equals" | "notEquals" };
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
  "map102-event9-page1", "map102-event10-page1",
  "map105-event9-page1", "map105-event10-page1",
  "map135-event20-page1",
  "map011-event15-page1",
  "map016-event15-page1", "map016-event16-page1",
  "map019-event15-page1", "map019-event16-page1", "map019-event17-page1",
  "map104-event10-page1", "map104-event11-page1",
  "map108-event14-page1",
  "map114-event5-page1",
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
    source: "map102-event9-page1",
    windowIndexes: [0],
    conditions: [
      { kind: "characterRelationship", characterId: "03", key: "acquainted", operator: "equals", value: true },
      { kind: "characterActivity", characterId: "03", key: "inTrainingRoom", operator: "equals", value: true },
    ],
  },
  {
    source: "map102-event9-page1",
    windowIndexes: [1],
    conditions: [
      { kind: "characterRelationship", characterId: "03", key: "acquainted", operator: "equals", value: true },
      { kind: "characterActivity", characterId: "03", key: "inTrainingRoom", operator: "notEquals", value: true },
    ],
  },
  {
    source: "map102-event9-page1",
    windowIndexes: [2],
    conditions: [{ kind: "characterRelationship", characterId: "03", key: "acquainted", operator: "notEquals", value: true }],
  },
  {
    source: "map102-event10-page1",
    windowIndexes: [0],
    conditions: [
      { kind: "characterRelationship", characterId: "03", key: "acquainted", operator: "equals", value: true },
      { kind: "characterActivity", characterId: "03", key: "inTrainingRoom", operator: "equals", value: true },
    ],
  },
  {
    source: "map102-event10-page1",
    windowIndexes: [1],
    conditions: [
      { kind: "characterRelationship", characterId: "03", key: "acquainted", operator: "equals", value: true },
      { kind: "characterActivity", characterId: "03", key: "inTrainingRoom", operator: "notEquals", value: true },
    ],
  },
  {
    source: "map102-event10-page1",
    windowIndexes: [2],
    conditions: [{ kind: "characterRelationship", characterId: "03", key: "acquainted", operator: "notEquals", value: true }],
  },
  {
    source: "map105-event9-page1",
    windowIndexes: [0],
    conditions: [{ kind: "characterRelationship", characterId: "04", key: "acquainted", operator: "equals", value: true }],
  },
  {
    source: "map105-event9-page1",
    windowIndexes: [1],
    conditions: [{ kind: "characterRelationship", characterId: "16", key: "acquainted", operator: "equals", value: true }],
  },
  {
    source: "map105-event9-page1",
    windowIndexes: [2],
    conditions: [
      { kind: "characterRelationship", characterId: "04", key: "acquainted", operator: "notEquals", value: true },
      { kind: "characterRelationship", characterId: "16", key: "acquainted", operator: "notEquals", value: true },
    ],
  },
  ...(["06-09", "09-12", "18-21"] as TimeBand[]).flatMap((timeBand, index) => [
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
      conditions: [{ kind: "characterRelationship", characterId: "16", key: "acquainted", operator: "equals", value: true }],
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
    source: "map114-event5-page1",
    windowIndexes: [0],
    conditions: [{ kind: "characterRelationship", characterId: "42", key: "acquainted", operator: "equals", value: true }],
  },
  {
    source: "map114-event5-page1",
    windowIndexes: [1],
    conditions: [{ kind: "characterRelationship", characterId: "42", key: "acquainted", operator: "notEquals", value: true }],
  },
];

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
const speakerOverridesBySourceWindow = new Map<string, string>([
  ["map011-event15-page1:4", "門番の女A"],
  ["map016-event15-page1:1", "門番の女B"],
]);
const activeConditionedGroupVariants = conditionedGroupVariants.filter((variant) =>
  variant.sources.every((source) => mapIds.includes(parseLegacyId(source).mapId)),
);
const maps = new Map<number, LegacyMap>();
for (const mapId of mapIds) maps.set(mapId, readJson<LegacyMap>(path.resolve(process.cwd(), `../data/Map${String(mapId).padStart(3, "0")}.json`)));

const conversations = new Map<string, LegacyConversation>();
for (const legacyId of whitelist) {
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
const generated: { mapId: number; timeBands: TimeBand[]; id: string; turns: Turn[]; conditions: RuntimeCondition[] }[] = [];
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
  generated.push({
    mapId: source.mapId,
    timeBands: effective.timeBands,
    id: `bystander-${String(generatedId++).padStart(3, "0")}`,
    turns: source.turns,
    conditions: effective.conditions,
  });
}
for (const variant of activeConditionedVariants) {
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
  if (suppressedMergedBystanderSources.has(variant.source)) continue;
  generated.push({
    mapId: source.mapId,
    timeBands: selectedTimeBands,
    id,
    turns,
    conditions: [...effective.conditions, ...variant.conditions],
  });
}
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

const byMap = new Map<number, typeof generated>();
for (const entry of generated.filter((candidate) => candidate.timeBands.length > 0)) {
  const entries = byMap.get(entry.mapId) ?? [];
  entries.push(entry);
  byMap.set(entry.mapId, entries);
}

const pools = [...byMap.entries()].map(([mapId, entries]) => {
  const byTime = new Map<string, typeof entries>();
  for (const entry of entries) {
    const key = entry.timeBands.join(",");
    const bucket = byTime.get(key) ?? [];
    bucket.push(entry);
    byTime.set(key, bucket);
  }
  return [mapId, [...byTime.values()].map((bucket) => ({
    timeBands: bucket[0].timeBands,
    conversations: bucket.map((entry) => ({
      id: entry.id,
      ...(entry.conditions.length > 0 ? { conditions: entry.conditions } : {}),
      turns: entry.turns.map((turn, turnIndex) => ({
        speaker: turn.speaker,
        text: turn.text,
        speakerKey: `bystander.${entry.id}.turn.${turnIndex}.speaker`,
        textKey: `bystander.${entry.id}.turn.${turnIndex}.text`,
      })),
    })),
  }))] as const;
});

const output = `import type { BystanderCondition, BystanderConversation, LocationDefinition } from "./locations";
import type { GameState } from "./state";
import { getWorldClock, type TimeBandId } from "./time";
import { WorldPresence } from "./worldPresence";

export type { BystanderConversation } from "./locations";

export interface BystanderTimePool {
  timeBands: readonly TimeBandId[];
  conversations: readonly BystanderConversation[];
}

const bystanderPoolsByMap: Readonly<Record<number, readonly BystanderTimePool[]>> = ${render(Object.fromEntries(pools), 0)};

function meetsBystanderCondition(
  condition: BystanderCondition,
  gameState: GameState,
  clock: ReturnType<typeof getWorldClock>,
  presence: WorldPresence,
) {
  if (condition.kind === "weekday") {
    const matches = condition.weekdays.includes(clock.weekdayId);
    return condition.operator === "equals" ? matches : !matches;
  }
  if (condition.kind === "dailyRandomModulo") {
    const matches = condition.remainders.includes(gameState.world.dailyRandom % condition.modulus);
    return matches;
  }
  if (condition.kind === "characterLocation") {
    const placement = presence.getCharacterPlacement(condition.characterId);
    const atLocation = placement?.kind === "location" && placement.locationId === condition.locationId;
    return condition.operator === "equals" ? atLocation : !atLocation;
  }
  if (condition.kind === "characterLocationSlot") {
    const characterAtSlot = presence.getCharactersAt(condition.locationId)[condition.slot - 1];
    const occupiesSlot = characterAtSlot === condition.characterId;
    return condition.operator === "equals" ? occupiesSlot : !occupiesSlot;
  }
  const character = gameState.characters[condition.characterId];
  if (!character) return false;
  let actual: boolean | string | number | undefined;
  if (condition.kind === "characterEventProgress") actual = character.eventProgress[condition.key];
  if (condition.kind === "characterRelationship") actual = character.relationship[condition.key];
  if (condition.kind === "characterActivity") actual = character.activity[condition.key];
  if (condition.kind === "characterExistence") actual = character.existence;
  return condition.operator === "equals" ? actual === condition.value : actual !== condition.value;
}

export interface BystanderRotationState {
  bags: Record<string, string[]>;
  lastByKey: Record<string, string | undefined>;
}

export function createBystanderRotation(): BystanderRotationState {
  return { bags: {}, lastByKey: {} };
}

export function clearBystanderRotation(rotation: BystanderRotationState) {
  rotation.bags = {};
  rotation.lastByKey = {};
}

export function resolveBystanderConversations(location: LocationDefinition, gameState: GameState) {
  const clock = getWorldClock(gameState.world.totalTurns);
  const presence = WorldPresence.refreshAll(gameState);
  const pools = (location.sourceMapIds ?? []).flatMap((mapId) => bystanderPoolsByMap[mapId] ?? []);
  const seen = new Set<string>();
  return pools
    .filter((pool) => pool.timeBands.includes(clock.timeBand))
    .flatMap((pool) => pool.conversations)
    .filter((conversation) => (conversation.conditions ?? []).every((condition) => meetsBystanderCondition(condition, gameState, clock, presence)))
    .filter((conversation) => {
      if (seen.has(conversation.id)) return false;
      seen.add(conversation.id);
      return true;
    });
}

export function drawBystanderConversation(
  location: LocationDefinition,
  gameState: GameState,
  rotation: BystanderRotationState,
  random: () => number = Math.random,
): BystanderConversation | null {
  const available = resolveBystanderConversations(location, gameState);
  if (available.length === 0) return null;
  const clock = getWorldClock(gameState.world.totalTurns);
  const key = location.id + "|" + clock.timeBand + "|" + available.map((entry) => entry.id).join(",");
  const entryById = new Map(available.map((entry) => [entry.id, entry]));
  let bag = rotation.bags[key]?.filter((id) => entryById.has(id)) ?? [];
  if (bag.length === 0) {
    bag = available.map((entry) => entry.id);
    for (let index = bag.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [bag[index], bag[swapIndex]] = [bag[swapIndex], bag[index]];
    }
    const lastId = rotation.lastByKey[key];
    if (bag.length > 1 && bag[0] === lastId) [bag[0], bag[1]] = [bag[1], bag[0]];
  }
  const selectedId = bag.shift();
  if (!selectedId) return null;
  rotation.bags[key] = bag;
  rotation.lastByKey[key] = selectedId;
  return entryById.get(selectedId) ?? null;
}
`;

fs.writeFileSync(path.resolve(process.cwd(), "src/game/bystanders.ts"), output, "utf8");
console.log(`Generated ${generated.length} conversation groups from ${whitelist.length} legacy pages.`);
