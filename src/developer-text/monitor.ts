import type { EncounterCandidateDiagnostic } from "../game/encounters";
import { getActiveEventRuntime, type GameSession } from "../game/runtime";
import type { GameState } from "../game/state";
import { validateGameState } from "../game/stateValidation";
import { isCharacterSleeping } from "../game/sleeping";

export type DeveloperChangeSource = "gameplay" | "developer";
export type DeveloperMonitorValue = string | number | boolean | null | undefined;
export type DeveloperHistoryMode = "summary" | "detail";

export interface DeveloperChangeEntry {
  id: number;
  path: string;
  previousValue: DeveloperMonitorValue;
  nextValue: DeveloperMonitorValue;
  source: DeveloperChangeSource;
  turn: number;
}

export interface DeveloperStateField {
  path: string;
  group: "protagonist" | "character";
  value: string | number | boolean;
  control: "number" | "boolean" | "select";
  options?: readonly string[];
  minimum?: number;
  maximum?: number;
  integer?: boolean;
}

const protagonistFieldLabels: Record<string, string> = {
  currentMp: "現Mp",
  maxMp: "最大Mp",
  totalMpSpent: "累計Mp消費",
  activityAxis: "動静値",
  coldAxis: "冷値",
  peakCount: "絶頂回数",
  "technique.p": "技巧P",
  "technique.b": "技巧B",
  "technique.a": "技巧A",
};

const characterFieldLabels: Record<string, string> = {
  "parameters.affection": "好感度",
  "parameters.desire": "欲情度",
  "parameters.submission": "服従度",
  "parameters.initiative": "主導度",
  "parameters.development.p": "P開発",
  "parameters.development.b": "B開発",
  "parameters.development.a": "A開発",
  "parameters.development.m": "M開発",
  "relationship.allegiance": "所属",
  existence: "存在状態",
  kinkType: "性癖タイプ",
  preferredProtagonistType: "好みの主人公タイプ",
  mood: "気分",
};

const characterBooleanLabels: Record<string, string> = {
  acquainted: "相識済み",
  charmed: "魅惑状態",
  charmPowerReduced: "魅惑力低下",
  playerBarrier: "主人公バリア",
  rivalBarrier: "ライバルバリア",
  avoidsProtagonist: "主人公回避",
  awkwardWithProtagonist: "主人公との気まずさ",
  refusedApproach: "接触拒否済み",
  ignoredReversePickup: "逆ナン無視済み",
  resentsProtagonist: "主人公への反感",
  hasBeenPlayerServant: "主人公従者経験",
  hasBeenRivalServant: "ライバル従者経験",
  hasKissedProtagonist: "主人公キス経験",
  hasBeenIntimateWithProtagonist: "主人公親密経験",
  hasBeenAnallyIntimateWithProtagonist: "主人公特殊親密経験",
  sleeping: "日程外の睡眠指定",
  awakeUntilScheduleRefresh: "シモベ喚醒（日程再判定まで）",
  inTrainingRoom: "訓練室滞在",
  trained: "訓練済み",
  talked: "会話済み",
  talkedInCurrentTimeBand: "現在時間帯会話済み",
  busyRefusedSinceMapEntry: "現在マップ勤務拒否済み",
  dated: "デート済み",
  discussedServantStatus: "従者状態会話済み",
  ignoredApproach: "接触無視済み",
  knowsTrial: "試練認知",
  knowsProtagonistMagic: "主人公魔法認知",
  knowsFavoritePlace: "好みの場所認知",
  initiallyExperienced: "初期経験済み",
  hasReachedPeakWithProtagonist: "主人公絶頂経験",
  privateItemAvailable: "個人道具使用可能",
};

export function formatDeveloperStateFieldLabel(field: DeveloperStateField): string {
  const pathParts = field.path.split(".");
  const label = field.group === "protagonist"
    ? protagonistFieldLabels[pathParts.slice(1).join(".")]
    : characterFieldLabels[pathParts.slice(2).join(".")] ?? characterBooleanLabels[pathParts[pathParts.length - 1]];
  return `${label ?? field.path} (${field.path})`;
}

export interface DeveloperStateEditResult {
  gameState: GameState | null;
  errors: string[];
}

export const DEVELOPER_CHANGE_LIMIT = 200;

const protagonistNumberFields: readonly Omit<DeveloperStateField, "group" | "value">[] = [
  { path: "protagonist.currentMp", control: "number", minimum: 0 },
  { path: "protagonist.maxMp", control: "number", minimum: 0 },
  { path: "protagonist.totalMpSpent", control: "number", minimum: 0 },
  { path: "protagonist.activityAxis", control: "number" },
  { path: "protagonist.coldAxis", control: "number" },
  { path: "protagonist.peakCount", control: "number", minimum: 0, integer: true },
  { path: "protagonist.technique.p", control: "number", minimum: 0 },
  { path: "protagonist.technique.b", control: "number", minimum: 0 },
  { path: "protagonist.technique.a", control: "number", minimum: 0 },
];

const characterNumberSuffixes: readonly Omit<DeveloperStateField, "group" | "path" | "value">[] = [
  { control: "number", minimum: -100, maximum: 100 },
  { control: "number", minimum: -100, maximum: 100 },
  { control: "number", minimum: -100, maximum: 100 },
  { control: "number" },
  { control: "number", minimum: 0 },
  { control: "number", minimum: 0 },
  { control: "number", minimum: 0 },
  { control: "number", minimum: 0 },
];

const characterNumberPaths = [
  "parameters.affection",
  "parameters.desire",
  "parameters.submission",
  "parameters.initiative",
  "parameters.development.p",
  "parameters.development.b",
  "parameters.development.a",
  "parameters.development.m",
] as const;

const characterBooleanGroups = {
  relationship: [
    "acquainted",
    "charmed",
    "charmPowerReduced",
    "playerBarrier",
    "rivalBarrier",
    "avoidsProtagonist",
    "awkwardWithProtagonist",
    "refusedApproach",
    "ignoredReversePickup",
    "resentsProtagonist",
    "hasBeenPlayerServant",
    "hasBeenRivalServant",
    "hasKissedProtagonist",
    "hasBeenIntimateWithProtagonist",
    "hasBeenAnallyIntimateWithProtagonist",
  ],
  activity: [
    "sleeping",
    "awakeUntilScheduleRefresh",
    "inTrainingRoom",
  ],
  daily: [
    "trained",
    "talked",
    "talkedInCurrentTimeBand",
    "busyRefusedSinceMapEntry",
    "dated",
    "discussedServantStatus",
    "ignoredApproach",
  ],
  knowledge: ["knowsTrial", "knowsProtagonistMagic", "knowsFavoritePlace"],
  history: ["initiallyExperienced", "hasReachedPeakWithProtagonist", "privateItemAvailable"],
} as const;

const characterSelectFields = [
  { suffix: "relationship.allegiance", options: ["independent", "player", "rival"] },
  { suffix: "existence", options: ["present", "eliminated"] },
  { suffix: "kinkType", options: ["N", "B", "A", "M", "S"] },
  { suffix: "preferredProtagonistType", options: ["dom", "bright", "cool", "gentle"] },
  {
    suffix: "mood",
    options: ["normal", "happy", "sad", "fear", "displeased", "fluttered", "erotic"],
  },
] as const;

function readPath(root: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[key];
  }, root);
}

function writePath(root: unknown, path: string, value: unknown) {
  const keys = path.split(".");
  let target = root as Record<string, unknown>;
  for (const key of keys.slice(0, -1)) {
    target = target[key] as Record<string, unknown>;
  }
  target[keys[keys.length - 1]] = value;
}

export function getDeveloperStateFields(
  gameState: GameState,
  characterId: string,
): DeveloperStateField[] {
  const protagonistFields = protagonistNumberFields.map((field) => ({
    ...field,
    group: "protagonist" as const,
    value: readPath(gameState, field.path) as number,
  }));
  const character = gameState.characters[characterId];
  if (!character) return protagonistFields;
  const prefix = `characters.${characterId}`;
  const numberFields = characterNumberPaths.map((suffix, index) => ({
    ...characterNumberSuffixes[index],
    path: `${prefix}.${suffix}`,
    group: "character" as const,
    value: readPath(gameState, `${prefix}.${suffix}`) as number,
  }));
  const selectFields = characterSelectFields.map((field) => ({
    path: `${prefix}.${field.suffix}`,
    group: "character" as const,
    value: readPath(gameState, `${prefix}.${field.suffix}`) as string,
    control: "select" as const,
    options: field.options,
  }));
  const booleanFields = Object.entries(characterBooleanGroups).flatMap(
    ([groupName, fieldNames]) => fieldNames.map((fieldName) => {
      const path = `${prefix}.${groupName}.${fieldName}`;
      return {
        path,
        group: "character" as const,
        value: readPath(gameState, path) as boolean,
        control: "boolean" as const,
      };
    }),
  );
  return [...protagonistFields, ...numberFields, ...selectFields, ...booleanFields];
}

export function applyDeveloperStateEdit(
  gameState: GameState,
  path: string,
  value: string | number | boolean,
): DeveloperStateEditResult {
  const characterId = path.startsWith("characters.") ? path.split(".")[1] : "03";
  const field = getDeveloperStateFields(gameState, characterId).find(
    (candidate) => candidate.path === path,
  );
  if (!field) return { gameState: null, errors: [`${path} is read-only`] };
  if (field.control === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return { gameState: null, errors: [`${path} must be a finite number`] };
    }
    if (field.integer && !Number.isInteger(value)) {
      return { gameState: null, errors: [`${path} must be an integer`] };
    }
    if (field.minimum !== undefined && value < field.minimum) {
      return { gameState: null, errors: [`${path} must be at least ${field.minimum}`] };
    }
    if (field.maximum !== undefined && value > field.maximum) {
      return { gameState: null, errors: [`${path} must be at most ${field.maximum}`] };
    }
  } else if (field.control === "boolean" && typeof value !== "boolean") {
    return { gameState: null, errors: [`${path} must be boolean`] };
  } else if (
    field.control === "select" &&
    (typeof value !== "string" || !field.options?.includes(value))
  ) {
    return { gameState: null, errors: [`${path} has an unsupported value`] };
  }

  const next = structuredClone(gameState);
  writePath(next, path, value);
  const invariantErrors: string[] = [];
  if (next.protagonist.currentMp > next.protagonist.maxMp) {
    invariantErrors.push("protagonist.currentMp must not exceed protagonist.maxMp");
  }
  const errors = [...invariantErrors, ...validateGameState(next)];
  return errors.length > 0
    ? { gameState: null, errors }
    : { gameState: next, errors: [] };
}

function flattenMonitorValues(
  value: unknown,
  path: string,
  target: Record<string, DeveloperMonitorValue>,
) {
  if (value === null || ["string", "number", "boolean"].includes(typeof value)) {
    target[path] = value as DeveloperMonitorValue;
    return;
  }
  if (Array.isArray(value)) {
    target[path] = JSON.stringify(value);
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const key of Object.keys(value as Record<string, unknown>).sort()) {
    flattenMonitorValues(
      (value as Record<string, unknown>)[key],
      path ? `${path}.${key}` : key,
      target,
    );
  }
}

export function createDeveloperMonitorSnapshot(
  gameState: GameState,
  session: GameSession,
  encounterDiagnostics: readonly EncounterCandidateDiagnostic[],
) {
  const values: Record<string, DeveloperMonitorValue> = {};
  flattenMonitorValues(gameState, "", values);
  const activeEvent = getActiveEventRuntime(session);
  const interaction = "interaction" in session ? session.interaction : null;
  values["runtime.mode"] = session.mode;
  values["runtime.primaryCharacterId"] = interaction?.primaryCharacterId ?? null;
  values["runtime.secondaryCharacterIds"] = JSON.stringify(interaction?.secondaryCharacterIds ?? []);
  values["runtime.sourceLocationId"] = interaction?.sourceLocationId ?? null;
  values["runtime.wokenDuringContact"] = interaction?.wokenDuringContact ?? false;
  for (const characterId of Object.keys(gameState.characters)) {
    values[`derived.characters.${characterId}.sleeping`] = isCharacterSleeping(gameState, characterId);
  }
  values["runtime.activeEvent.eventId"] = activeEvent?.eventId ?? null;
  values["runtime.activeEvent.nodeId"] = activeEvent?.nodeId ?? null;
  values["runtime.activeEvent.pageIndex"] = activeEvent?.lineIndex ?? null;
  values["runtime.encounter.selectedCandidateId"] =
    encounterDiagnostics.find((candidate) => candidate.selected)?.id ?? null;
  if (session.mode === "conversation") {
    values["runtime.conversation.pageIndex"] = session.conversation.pageIndex;
    values["runtime.conversation.commandReady"] = session.conversation.commandReady;
    values["runtime.conversation.excitement"] = session.conversation.excitement;
  } else {
    values["runtime.conversation.pageIndex"] = null;
    values["runtime.conversation.commandReady"] = null;
    values["runtime.conversation.excitement"] = null;
  }
  return values;
}

export function diffDeveloperMonitorSnapshots(
  previous: Record<string, DeveloperMonitorValue>,
  next: Record<string, DeveloperMonitorValue>,
  source: DeveloperChangeSource,
  turn: number,
  nextId: () => number,
): DeveloperChangeEntry[] {
  const paths = [...new Set([...Object.keys(previous), ...Object.keys(next)])].sort();
  return paths.flatMap((path) => {
    if (Object.is(previous[path], next[path])) return [];
    return [{
      id: nextId(),
      path,
      previousValue: previous[path],
      nextValue: next[path],
      source,
      turn,
    }];
  });
}

export function prependDeveloperChanges(
  current: readonly DeveloperChangeEntry[],
  incoming: readonly DeveloperChangeEntry[],
  limit = DEVELOPER_CHANGE_LIMIT,
) {
  return [...incoming].reverse().concat(current).slice(0, limit);
}

const protagonistSummaryLabels: Record<string, string> = {
  activityAxis: "主人公の動値",
  coldAxis: "主人公の冷値",
  peakCount: "主人公の絶頂回数",
  "technique.p": "主人公の技巧P",
  "technique.b": "主人公の技巧B",
  "technique.a": "主人公の技巧A",
};

const characterParameterLabels: Record<string, string> = {
  "parameters.affection": "好感度",
  "parameters.desire": "欲情度",
  "parameters.submission": "服従度",
  "parameters.initiative": "主導度",
  "parameters.development.p": "P開発度",
  "parameters.development.b": "B開発度",
  "parameters.development.a": "A開発度",
  "parameters.development.m": "M開発度",
  existence: "存在状態",
  kinkType: "性癖タイプ",
  preferredProtagonistType: "好みの主人公タイプ",
  mood: "気分",
};

const characterStatusLabels: Record<string, string> = {
  allegiance: "所属",
  acquainted: "相識状態",
  charmed: "魅惑状態",
  charmPowerReduced: "魅惑力低下",
  playerBarrier: "主人公バリア",
  rivalBarrier: "ライバルバリア",
  avoidsProtagonist: "主人公回避",
  awkwardWithProtagonist: "主人公との気まずさ",
  refusedApproach: "接触拒否済み",
  ignoredReversePickup: "逆ナンを無視した",
  resentsProtagonist: "主人公への反感",
  hasBeenPlayerServant: "主人公の従者経験",
  hasBeenRivalServant: "ライバルの従者経験",
  hasKissedProtagonist: "主人公とのキス経験",
  hasBeenIntimateWithProtagonist: "主人公との親密経験",
  hasBeenAnallyIntimateWithProtagonist: "主人公との特殊親密経験",
  sleeping: "日程外の睡眠指定",
  awakeUntilScheduleRefresh: "シモベ喚醒（日程再判定まで）",
  inTrainingRoom: "訓練室内",
  trained: "訓練済み",
  talked: "会話済み",
  talkedInCurrentTimeBand: "現在時間帯の会話済み",
  busyRefusedSinceMapEntry: "現在マップ進入後の勤務拒否済み",
  dated: "デート済み",
  discussedServantStatus: "従者 status 会話済み",
  ignoredApproach: "接触無視済み",
  knowsTrial: "試練認知",
  knowsProtagonistMagic: "主人公の魔法認知",
  knowsFavoritePlace: "好みの場所認知",
  initiallyExperienced: "初期経験済み",
  hasReachedPeakWithProtagonist: "主人公との絶頂経験",
  privateItemAvailable: "個人道具使用可能",
};

function summaryLabel(path: string, characterNames: Readonly<Record<string, string>>) {
  if (path.startsWith("protagonist.")) return protagonistSummaryLabels[path.slice("protagonist.".length)] ?? null;
  if (path === "runtime.conversation.excitement") return "盛り上がり度";
  const match = /^characters\.([^\.]+)\.(.+)$/u.exec(path);
  if (!match) return null;
  const [, characterId, suffix] = match;
  const characterName = characterNames[characterId] ?? `角色${characterId}`;
  if (characterParameterLabels[suffix]) return `${characterName}の${characterParameterLabels[suffix]}`;
  const statusMatch = /^(relationship|activity|daily|knowledge|history)\.(.+)$/u.exec(suffix);
  if (statusMatch) {
    const label = characterStatusLabels[statusMatch[2]];
    if (label) return `${characterName}の${label}`;
  }
  if (suffix.startsWith("eventProgress.")) {
    return `${characterName}の事件進行（${suffix.slice("eventProgress.".length)}）`;
  }
  return null;
}

function formatSummaryValue(value: DeveloperMonitorValue, path: string) {
  if (path.endsWith(".mood")) {
    return ({
      normal: "普通",
      happy: "喜び",
      sad: "悲しみ",
      fear: "恐怖",
      displeased: "不機嫌",
      fluttered: "動揺",
      erotic: "欲情",
    } as Record<string, string>)[String(value)] ?? formatDeveloperValue(value);
  }
  if (typeof value === "boolean") return value ? "ON" : "OFF";
  if (path.endsWith(".allegiance")) {
    return ({ independent: "独立", player: "主人公側", rival: "ライバル側" } as Record<string, string>)[String(value)] ?? formatDeveloperValue(value);
  }
  return formatDeveloperValue(value);
}

export function formatDeveloperChangeSummary(
  change: DeveloperChangeEntry,
  characterNames: Readonly<Record<string, string>>,
) {
  if (change.path === "runtime.conversation.excitement" && change.nextValue === null) return null;
  const label = summaryLabel(change.path, characterNames);
  if (!label) return null;
  return `${label}：${formatSummaryValue(change.previousValue, change.path)} → ${formatSummaryValue(change.nextValue, change.path)}`;
}

export function formatDeveloperValue(value: DeveloperMonitorValue) {
  if (value === undefined) return "∅";
  if (value === null) return "null";
  if (typeof value === "string") return value;
  return String(value);
}
