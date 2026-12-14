import type { GameState } from "./state";
import { migrateGameState } from "./stateMigration";
import { assertGameState } from "./stateValidation";
import type { AppMode } from "./runtime";
import { locations, TRAINING_ROOM_LOCATION_ID } from "./locations";

export const SAVE_SLOT_COUNT = 10;
export const SAVE_ARCHIVE_SCHEMA_VERSION = 2;
export const SAVE_ARCHIVE_STORAGE_KEY = "onnanushiseme.saveArchive.v1";

export interface SaveEligibilityContext {
  mode: AppMode;
  returnMode: "exploration" | null;
  datePartnerId: string | null;
  escortedCharacterId: string | null;
  activeEventId: string | null;
}

export interface SaveEligibility {
  allowed: boolean;
  reasonKey: string | null;
}

export interface SaveSummary {
  day: number;
  time: string;
  locationId: string;
  locationName: string;
}

export interface SaveSlot {
  slotNumber: number;
  savedAt: string;
  summary: SaveSummary;
  gameState: GameState;
}

export interface SaveArchive {
  format: "onnanushiseme-save-archive";
  schemaVersion: typeof SAVE_ARCHIVE_SCHEMA_VERSION;
  exportedAt: string;
  slots: Array<SaveSlot | null>;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function validDate(value: unknown) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

export function createEmptySaveArchive(): SaveArchive {
  return {
    format: "onnanushiseme-save-archive",
    schemaVersion: SAVE_ARCHIVE_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    slots: Array.from({ length: SAVE_SLOT_COUNT }, () => null),
  };
}

export function canSave(context: SaveEligibilityContext): SaveEligibility {
  const effectiveMode =
    context.mode === "saveLoad" ? context.returnMode : context.mode;
  if (effectiveMode !== "exploration") {
    return { allowed: false, reasonKey: "save.reason.explorationOnly" };
  }
  if (context.datePartnerId !== null || context.escortedCharacterId !== null) {
    return { allowed: false, reasonKey: "save.reason.aloneOnly" };
  }
  if (context.activeEventId !== null) {
    return { allowed: false, reasonKey: "save.reason.eventActive" };
  }
  return { allowed: true, reasonKey: null };
}

function migrateSummary(value: unknown): SaveSummary {
  if (!isRecord(value)) throw new Error("セーブ概要が壊れています。");
  if (
    typeof value.day !== "number" ||
    !Number.isFinite(value.day) ||
    typeof value.time !== "string" ||
    typeof value.locationId !== "string" ||
    typeof value.locationName !== "string"
  ) {
    throw new Error("セーブ概要の形式に対応していません。");
  }
  return {
    day: value.day,
    time: value.time,
    locationId: value.locationId,
    locationName: value.locationId === TRAINING_ROOM_LOCATION_ID
      ? locations[TRAINING_ROOM_LOCATION_ID].name : value.locationName,
  };
}

function migrateSlot(value: unknown, slotIndex: number): SaveSlot | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new Error(`スロット${slotIndex + 1}が壊れています。`);
  if (value.slotNumber !== slotIndex + 1 || !validDate(value.savedAt)) {
    throw new Error(`スロット${slotIndex + 1}の形式に対応していません。`);
  }
  return {
    slotNumber: slotIndex + 1,
    savedAt: value.savedAt as string,
    summary: migrateSummary(value.summary),
    gameState: migrateGameState(value.gameState),
  };
}

function migrateSlotOrEmpty(value: unknown, slotIndex: number): SaveSlot | null {
  try {
    return migrateSlot(value, slotIndex);
  } catch {
    // A single legacy/corrupt slot must not hide every other readable slot.
    return null;
  }
}

export function migrateSaveArchive(value: unknown): SaveArchive {
  if (!isRecord(value) || value.format !== "onnanushiseme-save-archive") {
    throw new Error("対応していないセーブデータです：形式が違います。");
  }
  if (value.schemaVersion !== 1 && value.schemaVersion !== SAVE_ARCHIVE_SCHEMA_VERSION) {
    throw new Error(
      `対応していないセーブデータです：archive schemaVersion ${String(value.schemaVersion)} は読み込めません。`,
    );
  }
  if (!Array.isArray(value.slots) || value.slots.length !== SAVE_SLOT_COUNT) {
    throw new Error(`セーブスロットは${SAVE_SLOT_COUNT}個である必要があります。`);
  }
  return {
    format: "onnanushiseme-save-archive",
    schemaVersion: SAVE_ARCHIVE_SCHEMA_VERSION,
    exportedAt: validDate(value.exportedAt)
      ? (value.exportedAt as string)
      : new Date().toISOString(),
    slots: value.slots.map(migrateSlotOrEmpty),
  };
}

export function isSaveArchive(value: unknown): value is SaveArchive {
  if (!isRecord(value) || value.schemaVersion !== SAVE_ARCHIVE_SCHEMA_VERSION) {
    return false;
  }
  try {
    const migrated = migrateSaveArchive(value);
    return migrated.schemaVersion === SAVE_ARCHIVE_SCHEMA_VERSION;
  } catch {
    return false;
  }
}

export function readSaveArchive(): SaveArchive {
  const stored = window.localStorage.getItem(SAVE_ARCHIVE_STORAGE_KEY);
  if (!stored) return createEmptySaveArchive();
  try {
    return migrateSaveArchive(JSON.parse(stored) as unknown);
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? error.message
        : "保存されているセーブデータを読み込めません。",
    );
  }
}

function writeSaveArchive(archive: SaveArchive) {
  const validated = migrateSaveArchive(archive);
  window.localStorage.setItem(SAVE_ARCHIVE_STORAGE_KEY, JSON.stringify(validated));
}

export function saveGameToSlot(
  slotIndex: number,
  gameState: GameState,
  summary: SaveSummary,
  context: SaveEligibilityContext,
) {
  const eligibility = canSave(context);
  if (!eligibility.allowed) {
    throw new Error(eligibility.reasonKey ?? "save.reason.explorationOnly");
  }
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= SAVE_SLOT_COUNT) {
    throw new Error("セーブスロット番号が不正です。");
  }
  assertGameState(gameState);
  const archive = readSaveArchive();
  archive.slots[slotIndex] = {
    slotNumber: slotIndex + 1,
    savedAt: new Date().toISOString(),
    summary: migrateSummary(summary),
    gameState: structuredClone(gameState),
  };
  archive.exportedAt = new Date().toISOString();
  writeSaveArchive(archive);
  return archive;
}

export function exportSaveArchive() {
  const archive = readSaveArchive();
  archive.exportedAt = new Date().toISOString();
  return JSON.stringify(archive, null, 2);
}

export function importSaveArchive(serialized: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized) as unknown;
  } catch {
    throw new Error("JSONとして読み込めないセーブデータです。");
  }
  const archive = migrateSaveArchive(parsed);
  archive.exportedAt = new Date().toISOString();
  writeSaveArchive(archive);
  return archive;
}
