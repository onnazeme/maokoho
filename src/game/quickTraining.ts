import { resolveGreetingRelationshipType } from "./dialogue";
import { resolvePrivateApproach } from "./privateInvitations";
import { recordSearchCandidate } from "./searching";
import { isCharacterSleeping } from "./sleeping";
import {
  advanceWorldTurns, clampRelationshipValue, normalizeDevelopmentParameters, systemRandom,
  type CharacterParameters, type CharacterRuntimeState, type GameState, type KinkType, type RandomSource,
} from "./state";
import { resolveQuickTraining, type QuickTrainingOptions } from "./quickTrainingResolver";
import { quickTrainingChanges, type QuickTrainingChanges } from "./quickTrainingChanges";

type TrainingGauges = NonNullable<CharacterRuntimeState["parameters"]["trainingGauges"]>;
type ForceOpening = "acceptedServant" | "acceptedAsleep" | "refusedAsleep" | "unknownAsleep"
  | "acquainted" | "unknown" | "roomResistant" | "roomResigned" | "roomAccepting";

export function trainingGauges(character: CharacterRuntimeState): TrainingGauges {
  const { development, trainingGauges } = character.parameters;
  return trainingGauges ?? { a: development.a, m: development.m };
}

export function trainingRoomOccupant(state: GameState) {
  const id = state.world.trainingRoomCharacterId;
  const occupant = id ? state.characters[id] : undefined;
  return occupant?.existence === "present" ? occupant : undefined;
}

export function canBeginTraining(state: GameState, characterId: string) {
  const character = state.characters[characterId];
  return character?.existence === "present" && !character.daily.trained;
}

export function trainingRoomTier(character: CharacterRuntimeState) {
  const strongest = Math.max(character.parameters.affection, character.parameters.submission, character.parameters.desire);
  return strongest < 30 ? "roomResistant" : strongest >= 80 ? "roomAccepting" : "roomResigned";
}

/** Map035 E7 applies the room mood once on arrival. */
export function refreshTrainingRoomMood(state: GameState): GameState {
  const occupant = trainingRoomOccupant(state);
  if (!occupant) return state;
  const mood = roomMood(occupant);
  return { ...state, characters: { ...state.characters, [occupant.characterId]: { ...occupant, mood } } };
}

function roomMood(character: CharacterRuntimeState): CharacterRuntimeState["mood"] {
  const tier = trainingRoomTier(character);
  if (tier === "roomResistant") return "fear";
  if (tier === "roomResigned") return "sad";
  return character.mood === "fear" || character.mood === "sad" ? "normal" : character.mood;
}

export function prepareForcedTraining(
  state: GameState,
  characterId: string,
  atHome: boolean,
  random: RandomSource = systemRandom,
): { opening: ForceOpening; accepted: boolean } {
  const character = state.characters[characterId];
  if (character.activity.inTrainingRoom) return { opening: trainingRoomTier(character), accepted: false };
  const acquainted = character.relationship.acquainted;
  if (isCharacterSleeping(state, characterId)) {
    if (!acquainted) return { opening: "unknownAsleep", accepted: false };
    const approach = resolvePrivateApproach(state, characterId, { atHome, atmosphere: state.world.atmosphere }, random);
    const servant = character.relationship.allegiance === "player";
    const accepted = (servant || approach.accepted) && !character.relationship.avoidsProtagonist;
    return { opening: accepted ? (servant ? "acceptedServant" : "acceptedAsleep") : "refusedAsleep", accepted };
  }
  return { opening: acquainted ? "acquainted" : "unknown", accepted: false };
}

/** CE84 uses raw current HP/MP, with distinct ordering for equal values. */
function resolveKinkAfterTraining(character: CharacterRuntimeState, gauges: TrainingGauges): KinkType {
  const { kinkType, parameters } = character;
  const scores = {
    N: parameters.development.p + 1, B: parameters.development.b + 1, A: gauges.a + 1, M: gauges.m + 1,
  };
  const priorities = {
    N: ["M", "A", "B"], B: ["M", "A", "N"], A: ["M", "B", "N"], M: ["A", "B", "N"], S: ["M", "A", "B", "N"],
  } as const;
  const order = priorities[kinkType];
  const strongest = order.reduce((best, type) => scores[type] > scores[best] ? type : best, order[0]);
  if (kinkType === "S") return scores[strongest] > 120 && parameters.submission >= 80 ? strongest : kinkType;
  const tolerance = kinkType === "M" ? 0 : 10;
  return scores[strongest] > 101 && scores[strongest] > scores[kinkType] - tolerance ? strongest : kinkType;
}

/** CE167 cmd5 uses MV comparison operator 4 (less than). */
export function quickTrainingTurnCost(timeUnits: number): number {
  return Number(timeUnits < 10 || timeUnits % 10 >= 5);
}

export interface QuickTrainingSettlement {
  gameState: GameState;
  result: ReturnType<typeof resolveQuickTraining>;
  turns: number;
  changes: QuickTrainingChanges;
}

/** Apply CE166 opening modifiers, CE169 and CE167, then derive CE166/168 relationship cleanup. */
export function settleQuickTraining(
  state: GameState,
  characterId: string,
  options: QuickTrainingOptions,
  force: { opening: ForceOpening; accepted: boolean } | null,
  charmAffectionBaseline: number | undefined,
  random: RandomSource = systemRandom,
): QuickTrainingSettlement {
  const character = state.characters[characterId];
  if (!canBeginTraining(state, characterId)) throw new Error("Quick training target is unavailable.");
  const current = trainingGauges(character);
  const { relationship, history } = character;
  const result = resolveQuickTraining({
    options, characterId, forced: !!force, inTrainingRoom: character.activity.inTrainingRoom,
    charmed: relationship.charmed, kinkType: character.kinkType,
    parameters: force?.accepted && !character.activity.inTrainingRoom
      ? { ...character.parameters, affection: character.parameters.affection - 20 } : character.parameters,
    currentA: current.a + 1, currentM: current.m + 1, technique: state.protagonist.technique,
    initiallyExperienced: history.initiallyExperienced,
    hasBeenIntimateWithProtagonist: relationship.hasBeenIntimateWithProtagonist,
    hasBeenAnallyIntimateWithProtagonist: relationship.hasBeenAnallyIntimateWithProtagonist,
    hasReachedPeakWithProtagonist: history.hasReachedPeakWithProtagonist,
  }, random);
  // CE167 calls CE59 at most once, with either of its source predicates.
  const turns = quickTrainingTurnCost(result.timeUnits);
  let next: GameState = {
    ...state,
    protagonist: { ...state.protagonist, technique: result.technique },
    characters: { ...state.characters, [characterId]: {
      ...character, parameters: result.parameters,
      relationship: { ...relationship,
        hasBeenIntimateWithProtagonist: result.hasBeenIntimateWithProtagonist,
        hasBeenAnallyIntimateWithProtagonist: result.hasBeenAnallyIntimateWithProtagonist,
      },
      daily: force?.accepted ? { ...character.daily, talked: true, talkedInCurrentTimeBand: true } : character.daily,
      history: { ...history, hasReachedPeakWithProtagonist: result.hasReachedPeakWithProtagonist },
    } },
    harem: force?.opening === "acceptedServant" ? { ...state.harem, rooms: state.harem.rooms.map(room =>
      room.characterId === characterId ? { ...room, heartbreak: Math.max(0, room.heartbreak - 3) } : room) } : state.harem,
  };
  next = advanceWorldTurns(next, turns, random, characterId);
  const afterTurn = next.characters[characterId];
  const finalizeParameters = (parameters: CharacterParameters) => normalizeDevelopmentParameters({
    ...parameters,
    affection: clampRelationshipValue(charmAffectionBaseline ?? parameters.affection),
    submission: clampRelationshipValue(parameters.submission),
    desire: clampRelationshipValue(parameters.desire),
    trainingGauges: { a: Math.min(100, current.a), m: Math.min(100, current.m) },
  });
  const parameters = finalizeParameters(afterTurn.parameters);
  const changes = quickTrainingChanges(character.parameters, parameters, afterTurn.parameters === result.parameters
    ? parameters
    : finalizeParameters(result.parameters));
  const isRoomOccupant = character.activity.inTrainingRoom;
  const mood = force
    ? force.accepted
      ? (isRoomOccupant ? afterTurn.mood : "fear")
      : roomMood({ ...afterTurn, parameters })
    : relationship.charmed ? "normal"
    : resolveGreetingRelationshipType({ ...afterTurn, parameters: { ...parameters,
      development: { ...parameters.development, ...parameters.trainingGauges },
    } }) === "love" ? "fluttered" : "erotic";
  next = {
    ...next,
    protagonist: { ...next.protagonist, technique: {
      p: Math.min(200, result.technique.p), b: Math.min(200, result.technique.b), a: Math.min(200, result.technique.a),
    } },
    characters: { ...next.characters, [characterId]: {
      ...afterTurn, parameters, mood, kinkType: resolveKinkAfterTraining(afterTurn, current),
      daily: { ...afterTurn.daily, trained: false },
      relationship: { ...afterTurn.relationship, acquainted: !!force || relationship.acquainted,
        ...(force && !force.accepted ? { avoidsProtagonist: true, resentsProtagonist: true } : {}),
      },
    } },
  };
  // CE167 invokes CE139 before CE166 grants first acquaintance, including unknown targets.
  next = recordSearchCandidate(next, characterId);
  return { gameState: next, result, turns, changes };
}

/** CE168 cmd8 uses command122 operand 3, actor 1, property 3: current MP. */
export function trainingConfinementAvailable(
  state: GameState, characterId: string, accepted: boolean, skipConfinement: boolean,
): boolean | null {
  const character = state.characters[characterId];
  if (accepted || skipConfinement || !character || state.world.trainingRoomCharacterId !== null
    || character.relationship.allegiance === "rival") return null;
  return state.protagonist.currentMp >= 2;
}

export function confineTrainingCharacter(state: GameState, characterId: string): GameState {
  const character = state.characters[characterId];
  if (!character || character.existence !== "present"
    || trainingConfinementAvailable(state, characterId, false, false) !== true) return state;
  return {
    ...state,
    protagonist: { ...state.protagonist, currentMp: state.protagonist.currentMp - 2,
      totalMpSpent: state.protagonist.totalMpSpent + 2 },
    world: { ...state.world, trainingRoomCharacterId: characterId },
    characters: { ...state.characters, [characterId]: { ...character, activity: { ...character.activity, inTrainingRoom: true } } },
  };
}

/** Map035 E8 cmd17–37 releases the occupant and sets resentment and avoidance. */
export function releaseTrainingRoomOccupant(state: GameState): GameState {
  const character = trainingRoomOccupant(state);
  if (!character) return state;
  return {
    ...state,
    world: { ...state.world, trainingRoomCharacterId: null },
    characters: { ...state.characters, [character.characterId]: {
      ...character, outfitId: "0", activity: { ...character.activity, inTrainingRoom: false },
      relationship: { ...character.relationship, avoidsProtagonist: true, resentsProtagonist: true },
    } },
  };
}
