import rawBystanderCatalog from "../content/bystanders/catalog.json";
import { residenceHomeId } from "./residenceRooms";
import type { BystanderCondition, BystanderConversation, LocationDefinition } from "./locations";
import type { GameState } from "./state";
import { getWorldClock } from "./time";
import { WorldPresence } from "./worldPresence";
import type { GameSession } from "./runtime";

export interface BystanderFlowContext {
  companionId?: string;
  latchedSourceId?: string;
}

export function bystanderFlowContext(state: GameState, session: GameSession): BystanderFlowContext {
  const latch = session.date?.companionBystanderLatch;
  return { companionId: session.date?.companion.primaryCharacterId,
    latchedSourceId: latch?.locationId === state.world.locationId && latch.turn === state.world.totalTurns ? latch.sourceId : undefined };
}

export function applyBystanderFlowEffects(state: GameState, session: GameSession, conversation: BystanderConversation): GameSession {
  if (!session.date) return session;
  const effect = conversation.effects?.find((entry) => entry.kind === "setBystanderLatch");
  if (!effect || effect.kind !== "setBystanderLatch") return session;
  return { ...session, date: { ...session.date, companionBystanderLatch: {
    locationId: state.world.locationId, sourceId: effect.sourceId, turn: state.world.totalTurns,
  } } };
}

export type { BystanderCondition, BystanderConversation } from "./locations";

interface BystanderCatalog {
  version: 1;
  locations: Readonly<Record<string, readonly BystanderConversation[]>>;
}

const bystanderCatalog = rawBystanderCatalog as unknown as BystanderCatalog;

function assertBystanderCatalog(catalog: BystanderCatalog) {
  if (catalog.version !== 1 || !catalog.locations || typeof catalog.locations !== "object") {
    throw new Error("路人對話目錄的格式不正確。");
  }
  const itemIds = new Set<string>();
  const textKeys = new Set<string>();
  for (const [locationId, items] of Object.entries(catalog.locations)) {
    if (!locationId || !Array.isArray(items)) throw new Error("路人對話地點資料不正確。");
    for (const item of items) {
      if (!item.id || itemIds.has(item.id)) throw new Error(`路人對話項目識別碼重複：${item.id}`);
      itemIds.add(item.id);
      if (!item.when || typeof item.when !== "object") throw new Error(`路人對話缺少條件：${item.id}`);
      if (!Array.isArray(item.turns) || item.turns.length === 0) throw new Error(`路人對話沒有回合：${item.id}`);
      for (const turn of item.turns) {
        if (typeof turn.speaker !== "string" || typeof turn.text !== "string") {
          throw new Error(`路人對話文字格式不正確：${item.id}`);
        }
        for (const key of [turn.speakerKey, turn.textKey]) {
          if (!key || textKeys.has(key)) throw new Error(`路人文字鍵重複：${key}`);
          textKeys.add(key);
        }
      }
    }
  }
}

assertBystanderCatalog(bystanderCatalog);

function stateValueAtPath(gameState: GameState, path: readonly (string | number)[]) {
  let value: unknown = gameState;
  for (const part of path) {
    if (value === null || typeof value !== "object") return undefined;
    if (part === "__proto__" || part === "prototype" || part === "constructor") return undefined;
    value = (value as Record<string | number, unknown>)[part];
  }
  return value;
}

function compareStateValue(actual: unknown, condition: Extract<BystanderCondition, { kind: "stateValue" }>) {
  if (condition.operator === "equals") return actual === condition.value;
  if (condition.operator === "notEquals") return actual !== condition.value;
  if (condition.operator === "in" || condition.operator === "notIn") {
    const matches = Array.isArray(condition.value) && condition.value.includes(actual as never);
    return condition.operator === "in" ? matches : !matches;
  }
  if (typeof actual !== "number" || typeof condition.value !== "number") return false;
  if (condition.operator === "greaterThan") return actual > condition.value;
  if (condition.operator === "greaterThanOrEqual") return actual >= condition.value;
  if (condition.operator === "lessThan") return actual < condition.value;
  return actual <= condition.value;
}

export function meetsBystanderCondition(
  condition: BystanderCondition,
  gameState: GameState,
  clock: ReturnType<typeof getWorldClock>,
  presence: WorldPresence,
  visitRandomValues?: Readonly<Record<string, number>>,
  flow: BystanderFlowContext = {},
): boolean {
  if (condition.kind === "companion") return !!flow.companionId && condition.characterIds.includes(flow.companionId);
  if (condition.kind === "bystanderLatch") return (flow.latchedSourceId === condition.sourceId) === condition.active;
  if (condition.kind === "always") return true;
  if (condition.kind === "never") return false;
  if (condition.kind === "all") {
    return condition.conditions.every((child) => meetsBystanderCondition(child, gameState, clock, presence, visitRandomValues, flow));
  }
  if (condition.kind === "any") {
    return condition.conditions.some((child) => meetsBystanderCondition(child, gameState, clock, presence, visitRandomValues, flow));
  }
  if (condition.kind === "not") {
    return !meetsBystanderCondition(condition.condition, gameState, clock, presence, visitRandomValues, flow);
  }
  if (condition.kind === "timeBand") {
    const matches = condition.timeBands.includes(clock.timeBand);
    return condition.operator === "in" ? matches : !matches;
  }
  if (condition.kind === "weekday") {
    const matches = condition.weekdays.includes(clock.weekdayId);
    return condition.operator === "equals" ? matches : !matches;
  }
  if (condition.kind === "dailyRandomModulo") {
    return condition.remainders.includes(gameState.world.dailyRandom % condition.modulus);
  }
  if (condition.kind === "locationVisitRandomModulo") {
    const selected = visitRandomValues?.[condition.selectorKey];
    return selected === undefined || condition.remainders.includes(selected % condition.modulus);
  }
  if (condition.kind === "worldEventProgress") {
    const actual = gameState.storyProgress.worldEvents[condition.key];
    return condition.operator === "equals" ? actual === condition.value : actual !== condition.value;
  }
  if (condition.kind === "stateValue") {
    return compareStateValue(stateValueAtPath(gameState, condition.path), condition);
  }
  if (condition.kind === "characterLocation") {
    const placement = presence.getCharacterPlacement(condition.characterId);
    const atLocation = placement?.kind === "location"
      && (placement.locationId === condition.locationId || residenceHomeId(placement.locationId) === condition.locationId);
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

function visitConditions(condition: BystanderCondition, visitor: (condition: BystanderCondition) => void) {
  visitor(condition);
  if (condition.kind === "all" || condition.kind === "any") {
    condition.conditions.forEach((child) => visitConditions(child, visitor));
  } else if (condition.kind === "not") {
    visitConditions(condition.condition, visitor);
  }
}

export function getBystanderConversationsForLocation(locationId: string) {
  return bystanderCatalog.locations[locationId] ?? [];
}

/** CE22 S116 equivalent: at least one currently eligible general bystander is present. */
export function hasBystanderPresenceAtLocation(
  locationId: string,
  gameState: GameState,
  presence: WorldPresence = WorldPresence.refreshAll(gameState),
  visitRandomValues?: Readonly<Record<string, number>>,
) {
  const clock = getWorldClock(gameState.world.totalTurns);
  return getBystanderConversationsForLocation(locationId).some((conversation) =>
    meetsBystanderCondition(conversation.when, gameState, clock, presence, visitRandomValues),
  );
}

export function getBystanderConversationCandidates(
  location: LocationDefinition,
  gameState: GameState,
  visitRandomValues?: Readonly<Record<string, number>>,
  flow: BystanderFlowContext = {},
) {
  const clock = getWorldClock(gameState.world.totalTurns);
  const presence = WorldPresence.refreshAll(gameState);
  return getBystanderConversationsForLocation(location.id).map((conversation) => ({
    conversation,
    eligible: meetsBystanderCondition(conversation.when, gameState, clock, presence, visitRandomValues, flow),
  }));
}

export interface BystanderRotationState {
  bags: Record<string, string[]>;
  lastByKey: Record<string, string | undefined>;
  visitRandomValues: Record<string, number>;
}

export function createBystanderRotation(): BystanderRotationState {
  return { bags: {}, lastByKey: {}, visitRandomValues: {} };
}

export function clearBystanderRotation(rotation: BystanderRotationState) {
  rotation.bags = {};
  rotation.lastByKey = {};
  rotation.visitRandomValues = {};
}

export function resolveBystanderConversations(
  location: LocationDefinition,
  gameState: GameState,
  visitRandomValues?: Readonly<Record<string, number>>,
  flow: BystanderFlowContext = {},
) {
  return getBystanderConversationCandidates(location, gameState, visitRandomValues, flow)
    .filter((candidate) => candidate.eligible)
    .map((candidate) => candidate.conversation);
}

export function drawBystanderConversation(
  location: LocationDefinition,
  gameState: GameState,
  rotation: BystanderRotationState,
  random: () => number = Math.random,
  flow: BystanderFlowContext = {},
): BystanderConversation | null {
  const conversations = getBystanderConversationsForLocation(location.id);
  for (const conversation of conversations) {
    visitConditions(conversation.when, (condition) => {
      if (condition.kind !== "locationVisitRandomModulo") return;
      if (rotation.visitRandomValues[condition.selectorKey] === undefined) {
        rotation.visitRandomValues[condition.selectorKey] = Math.floor(random() * condition.modulus);
      }
    });
  }
  const available = resolveBystanderConversations(location, gameState, rotation.visitRandomValues, flow);
  if (available.length === 0) return null;
  const key = location.id + "|" + available.map((entry) => entry.id).join(",");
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

export function applyBystanderConversationEffects(
  gameState: GameState,
  conversation: BystanderConversation,
): GameState {
  if (!conversation.effects || conversation.effects.length === 0) return gameState;
  const worldEvents = { ...gameState.storyProgress.worldEvents };
  for (const effect of conversation.effects) {
    if (effect.kind === "setWorldEventProgress") worldEvents[effect.key] = effect.value;
  }
  return {
    ...gameState,
    storyProgress: {
      ...gameState.storyProgress,
      worldEvents,
    },
  };
}
