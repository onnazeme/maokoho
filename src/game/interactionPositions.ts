import data from "../content/interactionPositions.json";
import { characterCatalog } from "./characterCatalog";
import { resolveLocationDisplayName } from "./locations";
import { WorldPresence } from "./worldPresence";
import { getWorldClockFromState, type TimeBandId } from "./time";
import { resolveEffectiveAllegiance, type CharacterPresenceContext } from "./schedule";
import type { GameState } from "./state";
import { CommonConversationDialogue } from "../content/commonDialogue";
import { substituteRuntimeVariables } from "../developer-text/live";
import { residenceHomeId, residenceLocationAt, residenceRoom } from "./residenceRooms";

type Value = string | number | boolean | null | undefined;
type Condition =
  | string
  | { kind: "all" | "any"; conditions: readonly Condition[] }
  | { kind: "not"; condition: Condition }
  | { kind: "timeBand"; bands: readonly TimeBandId[] }
  | { kind: "compare"; field: string; operator: "eq" | "ne" | "ge" | "le" | "gt" | "lt"; value: Value };
type Output =
  | { kind: "slot"; slot: string; characterId: string | null }
  | { kind: "flag"; flagId: string; value: boolean }
  | { kind: "sleeping"; characterId: string; value: boolean }
  | { kind: "ignoreWitnesses" | "ambientBystanders"; value: boolean };
interface Anchor {
  id: string;
  appearanceGroupId: string;
  priority: number;
  characterId: string;
  when: Condition;
  contactOperations: readonly {when:Condition;kind:"privateSpace" | "atHome";value:boolean}[];
  position: { x: number; y: number };
  source: { map: number; event: number; page: number };
  roomOwnerCharacterId?: string;
}
interface Scene {
  id: string;
  locationId: string;
  witnessAtOperation: number | null;
  operations: readonly { when: Condition; output: Output }[];
  anchors: readonly Anchor[];
}
const scenes = data.scenes as unknown as readonly Scene[];
const conditions = data.conditions as unknown as Readonly<Record<string, Exclude<Condition, string>>>;
const slotNames = ["first", "second", "third"] as const;

/** Ephemeral source geometry; no coordinates or RPG Maker flags enter saves. */
export interface InteractionPosition {
  id: string;
  locationId: string;
  position: { x: number; y: number };
  roomOwnerCharacterId?: string;
  isolation?: "secluded" | "room";
  privateSpace: boolean;
  atHome: boolean;
}
interface SceneInputs {
  slots: Record<string, string | null>;
  flags: Record<string, boolean>;
  sleeping: Record<string, boolean>;
  ignoreWitnesses: boolean;
  ambientBystanders?: boolean;
}
function compare(left: Value, right: Value, operator: Extract<Condition, {kind:"compare"}>["operator"]) {
  if (operator === "eq") return left === right;
  if (operator === "ne") return left !== right;
  if (left === undefined || right === undefined) return false;
  // The source's empty slot is zero, below every stable character ID.
  const a = left ?? "00";
  const b = right ?? "00";
  if (operator === "ge") return a >= b;
  if (operator === "le") return a <= b;
  if (operator === "gt") return a > b;
  return a < b;
}
function readField(path: string, state: GameState, inputs: SceneInputs, context: CharacterPresenceContext, position?: InteractionPosition["position"]): Value {
  const [group, id, key] = path.split(".");
  if (group === "clock") return getWorldClockFromState(state).weekdayId;
  if (group === "flag") return inputs.flags[id] ?? false;
  if (group === "slot") return inputs.slots[id];
  if (group === "position") return position?.[id as "x" | "y"];
  if (group !== "character") throw new Error(`Unknown interaction condition field ${path}`);
  const character = state.characters[id];
  if (!character) return false;
  switch (key) {
    case "eliminated": return character.existence === "eliminated";
    case "playerServant": return resolveEffectiveAllegiance(state, id) === "player";
    case "rivalServant": return resolveEffectiveAllegiance(state, id) === "rival";
    case "acquainted": return character.relationship.acquainted;
    case "knowsTrial": return character.knowledge.knowsTrial;
    case "avoidsProtagonist": return character.relationship.avoidsProtagonist;
    case "inTrainingRoom": return character.activity.inTrainingRoom;
    case "dating": return context.dateCompanionCharacterId === id;
    case "privateInteraction": return context.privateInteractionCharacterId === id;
    case "inParty": return context.dateCompanionCharacterId === id || context.privateInteractionCharacterId === id;
    case "sleeping": return character.activity.awakeUntilScheduleRefresh ? false : (inputs.sleeping[id] ?? character.activity.sleeping);
    case "idolDebut": return character.eventProgress.idolDebut === true;
    case "transferredToMuofaChurch": return character.eventProgress.transferredToMuofaChurch === true;
    default: throw new Error(`Unknown interaction character field ${path}`);
  }
}
function matches(when: Condition, state: GameState, inputs: SceneInputs, context: CharacterPresenceContext, position?: InteractionPosition["position"]): boolean {
  if (typeof when === "string") {
    const predicate = conditions[when];
    if (!predicate) throw new Error(`Missing interaction predicate ${when}`);
    return matches(predicate, state, inputs, context, position);
  }
  switch (when.kind) {
    case "all": return when.conditions.every(c => matches(c, state, inputs, context, position));
    case "any": return when.conditions.some(c => matches(c, state, inputs, context, position));
    case "not": return !matches(when.condition, state, inputs, context, position);
    case "timeBand": return when.bands.includes(getWorldClockFromState(state).timeBand);
    case "compare": return compare(readField(when.field, state, inputs, context, position), when.value, when.operator);
  }
}
function resolveScene(scene: Scene, state: GameState, presence: WorldPresence, context: CharacterPresenceContext, position?: InteractionPosition["position"], mapWitness = false): SceneInputs {
  // CE59 cmd15–20 resets map-local appearance flags; CE151 clears all slots
  // on a map/time refresh. Recompute from the same source order, never UI order.
  const inputs: SceneInputs = { slots: {first:null, second:null, third:null}, flags:{}, sleeping:{}, ignoreWitnesses:false };
  const operations = mapWitness ? scene.operations.slice(0, scene.witnessAtOperation ?? 0) : scene.operations;
  for (const rule of operations) {
    if (!matches(rule.when, state, inputs, context, position)) continue;
    const output = rule.output;
    switch (output.kind) {
      case "slot": {
        const placement = output.characterId ? presence.getCharacterPlacement(output.characterId) : null;
        if (!output.characterId || (placement?.kind === "location" && residenceHomeId(placement.locationId) === scene.locationId)) inputs.slots[output.slot] = output.characterId;
        break;
      }
      case "flag": inputs.flags[output.flagId] = output.value; break;
      case "sleeping": inputs.sleeping[output.characterId] = output.value; break;
      case "ignoreWitnesses": inputs.ignoreWitnesses = output.value; break;
      case "ambientBystanders": inputs.ambientBystanders = output.value; break;
    }
  }
  return inputs;
}

export function captureInteractionPosition(state: GameState, characterId: string, locationId: string, context: CharacterPresenceContext = {}): InteractionPosition | undefined {
  const presence = WorldPresence.refreshAll(state, context);
  const candidates: Anchor[] = [];
  const locationScenes = scenes.filter(s => s.locationId === residenceHomeId(locationId));
  const anchorsHere = (anchor: Anchor) => residenceLocationAt(locationId, anchor.position) === locationId;
  for (const scene of locationScenes) {
    const inputs = resolveScene(scene, state, presence, context);
    const selectedPages = new Map<string, Anchor>();
    for (const anchor of scene.anchors) {
      if (!anchorsHere(anchor) || !matches(anchor.when, state, inputs, context)) continue;
      const previous = selectedPages.get(anchor.appearanceGroupId);
      if (!previous || anchor.priority > previous.priority) selectedPages.set(anchor.appearanceGroupId, anchor);
    }
    candidates.push(...[...selectedPages.values()].filter(a => a.characterId === characterId));
  }
  if (candidates.length > 1) throw new Error(`Conflicting interaction positions ${locationId}/${characterId}`);
  const anchor = candidates[0];
  const placement = presence.getCharacterPlacement(characterId);
  if (!anchor && locationScenes.some(s => s.anchors.some(a => a.characterId === characterId))
      && placement?.kind === "location" && placement.locationId === locationId) {
    throw new Error(`No verified interaction position ${locationId}/${characterId}`);
  }
  const room = residenceRoom(locationId);
  if (!anchor) return room ? {
    id: room.roomId, locationId, position: room.inside, privateSpace: true, atHome: true, roomOwnerCharacterId: room.ownerId,
  } : undefined;
  const scene = locationScenes.find(s=>s.anchors.some(a=>a.id===anchor.id))!;
  const inputs = resolveScene(scene, state, presence, context);
  let privateSpace = state.world.locationPrivacy === "secluded";
  let atHome = false;
  for (const rule of anchor.contactOperations) if (matches(rule.when, state, inputs, context, anchor.position)) {
    if (rule.kind === "privateSpace") privateSpace = rule.value;
    else atHome = rule.value;
  }
  return {id:anchor.id, locationId, position:{...anchor.position}, privateSpace, atHome,
    ...(room || anchor.roomOwnerCharacterId ? {roomOwnerCharacterId:room?.ownerId ?? anchor.roomOwnerCharacterId} : {})};
}

export function resolveInteractionScene(state: GameState, locationId: string, context: CharacterPresenceContext = {}, position?: InteractionPosition, phase: "contact" | "mapWitness" = "contact") {
  if (phase === "contact" && position?.locationId === locationId && position.isolation) {
    return { slots: [null, null, null] as (string | null)[], sleeping: {}, ignoreWitnesses: true, ambientBystanders: false, isolated: true };
  }
  const presence = WorldPresence.refreshAll(state, context);
  const slots: (string | null)[] = [null,null,null];
  const sleeping: Record<string, boolean> = {};
  let ignoreWitnesses = false;
  let ambientBystanders: boolean | undefined;
  const homeId = residenceHomeId(locationId);
  const room = residenceRoom(locationId);
  for (const scene of scenes.filter(s => s.locationId === homeId)) {
    if (phase === "mapWitness" && scene.witnessAtOperation === null) continue;
    const inputs = resolveScene(scene, state, presence, context, position?.locationId === locationId ? position.position : room?.inside, phase === "mapWitness");
    for (const [i, name] of slotNames.entries()) {
      const value = inputs.slots[name];
      if (!value) continue;
      const placement = presence.getCharacterPlacement(value);
      if (placement?.kind === "location" && placement.locationId !== locationId) continue;
      if (slots[i] && slots[i] !== value) throw new Error(`Unconfirmed merged witness slot ${locationId}/${name}`);
      slots[i] = value;
    }
    Object.assign(sleeping, inputs.sleeping);
    ignoreWitnesses ||= inputs.ignoreWitnesses;
    if (inputs.ambientBystanders !== undefined) ambientBystanders = inputs.ambientBystanders;
  }
  // CE152 calls CE138 before an ordinary contact; all CE138 exit branches
  // clear S117. Map CE124 instead uses the actual earlier call boundary.
  return {slots, sleeping, ignoreWitnesses: phase === "contact" ? false : ignoreWitnesses, ambientBystanders};
}

/** Shared named setup flags for source-defined private transfer branches. */
export function resolveInteractionAppearanceFlags(state: GameState, locationId: string, context: CharacterPresenceContext = {}): Readonly<Record<string, boolean>> {
  const presence = WorldPresence.refreshAll(state, context);
  const flags: Record<string, boolean> = {};
  for (const scene of scenes.filter(s => s.locationId === residenceHomeId(locationId))) {
    for (const rule of scene.operations) if (rule.output.kind === "flag") flags[rule.output.flagId] ??= false;
    Object.assign(flags, resolveScene(scene, state, presence, context).flags);
  }
  return flags;
}

export function interactionLocationName(state: GameState, locationId: string, position?: InteractionPosition, template?: string) {
  const owner = position?.locationId === locationId ? position.roomOwnerCharacterId : undefined;
  const locationName = resolveLocationDisplayName(locationId, state);
  if (owner && state.characters[owner]?.relationship.acquainted) {
    return substituteRuntimeVariables(template ?? CommonConversationDialogue.interactionLocation.roomName[0],
      state.protagonist.name, { targetName: characterCatalog[owner].name, locationName });
  }
  return position?.locationId === locationId && position.isolation === "secluded"
    ? substituteRuntimeVariables(template ?? CommonConversationDialogue.interactionLocation.secludedName[0],
      state.protagonist.name, { locationName })
    : locationName;
}
