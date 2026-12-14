import type { EventDefinition, EventLine } from "../game/eventEngine";
import { DateSceneBindings } from "./dateScenes/registry";

function line(speaker: string, text: string): EventLine {
  return { speaker, text };
}

/** Source-identical spots share one formal, writable choice definition. */
export const DateSpotEvents: readonly EventDefinition[] = [
  {
    id: "date-spot-001",
    priority: 0,
    presentation: "specialEvent",
    startNodeId: "prompt",
    nodes: {
      prompt: {
        id: "prompt",
        lines: [line("", "伝説の勇者マリーの像")],
        choices: [
          { id: "compliment", label: "\\var[targetName]を勇者の像に\n喩えて褒める" },
          { id: "lore", label: "勇者の像に関するうんちくを言う" },
          { id: "positive", label: "肯定的な感想を言う" },
          { id: "neutral", label: "当たり障りのない感想を言う" },
          { id: "negative", label: "否定的な感想を言う" },
          { id: "silence", label: "黙って像を見つめる" },
        ],
      },
    },
  },
  {
    id: "date-spot-002",
    priority: 0,
    presentation: "specialEvent",
    startNodeId: "prompt",
    nodes: {
      prompt: {
        id: "prompt",
        lines: [line("", "小さな池")],
        choices: [
          { id: "court", label: "\\var[targetName]をこの池に\n喩えて口説く" },
          { id: "feed", label: "鯉への餌やりを勧める" },
          { id: "push", label: "冗談で突き落とそうとする" },
          { id: "cool", label: "涼しげでいい、などと言う" },
          { id: "danger", label: "柵が無くて危険だ、などと言う" },
          { id: "silence", label: "黙って鯉を眺める" },
        ],
      },
    },
  },
  {
    id: "date-spot-003",
    priority: 0,
    presentation: "specialEvent",
    startNodeId: "prompt",
    nodes: {
      prompt: {
        id: "prompt",
        lines: [line("", "魔族と魔物の像")],
        choices: [
          { id: "compare", label: "２人の関係をこの像に喩える" },
          { id: "lore", label: "この像に関するうんちくを言う" },
          { id: "question", label: "この像に関する疑問を言う" },
          { id: "neutral", label: "当たり障りのない感想を言う" },
          { id: "complaint", label: "この像に関する文句を言う" },
          { id: "silence", label: "黙って像を見つめる" },
        ],
      },
    },
  },
];

export interface DateInteractionDefinition {
  id: string;
  eventId: string;
  locationId: string;
  objectId: string;
  usedInteractionIds: readonly string[];
}

/** Map005 E22–24 / Map021 E16–17 cross-lock both entrances in the same date. */
export const DateInteractionDefinitions: readonly DateInteractionDefinition[] = [
  { id: "date-spot-001", eventId: "date-spot-001", locationId: "quingTown", objectId: "hero-statue", usedInteractionIds: ["date-spot-001"] },
  { id: "date-spot-002", eventId: "date-spot-002", locationId: "quingTown", objectId: "small-pond", usedInteractionIds: ["date-spot-002"] },
  { id: "date-spot-003", eventId: "date-spot-003", locationId: "castleEntrance", objectId: "demonfolk-monster-statue", usedInteractionIds: ["date-spot-003", "date-spot-012"] },
  { id: "date-spot-012", eventId: "date-spot-003", locationId: "castleFront", objectId: "demonfolk-monster-statue", usedInteractionIds: ["date-spot-003", "date-spot-012"] },
];

export function getDateSpotEvent(eventId: string): EventDefinition | null {
  return DateSpotEvents.find((event) => event.id === eventId) ?? DateSceneBindings.find((binding) => binding.id === eventId)?.event ?? null;
}

export function dateSpotEventId(locationId: string, objectId: string): string | null {
  return DateInteractionDefinitions.find((entry) => entry.locationId === locationId && entry.objectId === objectId)?.eventId
    ?? DateSceneBindings.find((entry) => entry.locationId === locationId && entry.objectIds.includes(objectId))?.id ?? null;
}
