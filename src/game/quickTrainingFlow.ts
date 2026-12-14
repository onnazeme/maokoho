import { CommonContactDialogue, QuickTrainingDialogue } from "../content/commonDialogue";
import { getCharacterDialogue } from "../content/characters/interactionRegistry";
import { withCharacterPortrait, type CharacterPortraitSource } from "./dialoguePortrait";
import { substituteRuntimeVariables } from "../developer-text/live";
import { canBeginTraining, prepareForcedTraining, settleQuickTraining, trainingGauges, trainingRoomTier, type QuickTrainingSettlement } from "./quickTraining";
import { quickTrainingChangeLevel, rankQuickTrainingChanges, type QuickTrainingChanges } from "./quickTrainingChanges";
import { commonSourceChoice } from "./choice";
import { commonDialogueSource, pageFromPlainText, parseDialogueSource, type DialoguePageContent } from "./dialogue";
import { resolvePrivateApproach } from "./privateInvitations";
import { type GameSession, type RuntimeInteractionState } from "./runtime";
import type { CharacterPresence } from "./locations";
import type { QuickTrainingIntensity, QuickTrainingPolicy, QuickTrainingStatistics } from "./quickTrainingResolver";
import { systemRandom, type CharacterRuntimeState, type GameState, type RandomSource } from "./state";

type PageKey = keyof typeof QuickTrainingDialogue.pages;
type ChoiceKey = keyof typeof QuickTrainingDialogue.choices;
type Opening = ReturnType<typeof prepareForcedTraining>;
type TrainingSession = Extract<GameSession, { mode: "quickTraining" }>;
export type QuickTrainingRuntime = {
  force: Opening | null;
  source: "conversation" | "privateTransfer" | "room" | "bed" | "dateAdmission" | "contact";
  charmAffectionBaseline?: number;
  stage: "confirmBed" | "opening" | "openingFollowup" | "refusal" | "policy" | "intensity" | "length" | "result" | "summary" | "ending" | "confinement";
  policy?: QuickTrainingPolicy;
  intensity?: QuickTrainingIntensity;
  settlement?: QuickTrainingSettlement;
  confinementAvailable?: boolean;
  approachScore?: number;
};

export function trainingText(page: PageKey, state: GameState, variables: Record<string, string> = {}): DialoguePageContent {
  const lines = QuickTrainingDialogue.pages[page];
  return {
    ...pageFromPlainText(substituteRuntimeVariables(lines.join("\n"), state.protagonist.name, variables)),
    speaker: "",
    systemMessageAlign: page === "result" || page === "resultRefusals" ? "left" : "center",
    developerTextSources: [{ kind: "commonDialogue" as const, exportName: "QuickTrainingDialogue", path: ["pages", page], lines }],
  };
}

/** CE165 cmd4–5 calls CE68 only outside the singing venue. */
export function normalTrainingOpeningStage(state: GameState) {
  return state.world.singingVenueTurnsRemaining === 0 ? "opening" : "policy";
}

const roomExpressions = { roomResistant: 3, roomResigned: 2, roomAccepting: 4 } as const;

export function trainingRoomPortrait(occupant: CharacterRuntimeState) {
  const characterId = occupant.characterId;
  const key = trainingRoomTier(occupant);
  const stored = getCharacterDialogue(characterId, "ContactDialogue")?.trainingOpeningExpressions?.[key];
  const source: CharacterPortraitSource = {
    characterId, exportName: "ContactDialogue", field: "trainingOpeningExpressions", path: ["trainingOpening", key],
  };
  return { key, expression: stored ?? roomExpressions[key], variant: occupant.outfitId, source };
}

export function nextTrainingOpeningStage(session: TrainingSession, state: GameState) {
  return session.training.stage === "opening" && trainingOpening(session, state, true)
    ? "openingFollowup" : "policy";
}

function trainingOpening(session: TrainingSession, state: GameState, followup = false): DialoguePageContent | undefined {
  const id = session.interaction.primaryCharacterId;
  const target = state.characters[id];
  const dialogue = getCharacterDialogue(id, "ContactDialogue");
  const source = dialogue?.trainingOpening;
  if (!source) return undefined;
  const force = session.training.force;
  const room = force && target.activity.inTrainingRoom ? trainingRoomPortrait(target) : null;
  if (followup && !room) return undefined;
  let key: string;
  let portraitExpression: number;
  let unknown = false;
  if (room) {
    key = followup ? room.key + "Followup" : room.key;
    portraitExpression = room.expression;
  } else if (force) {
    const opening = force.opening;
    const asleep = opening === "acceptedAsleep" || opening === "refusedAsleep" || opening === "unknownAsleep";
    if (target.relationship.avoidsProtagonist && !target.activity.inTrainingRoom) return undefined;
    const woken = session.interaction.wokenDuringContact;
    key = asleep ? (woken && opening !== "unknownAsleep" ? `${opening}Woken` : "wake") : opening;
    if (opening === "unknownAsleep" && woken) return undefined;
    unknown = opening === "unknown" || opening === "unknownAsleep";
    portraitExpression = asleep ? (!woken ? 0 : opening === "acceptedAsleep" ? 4 : 3)
      : opening === "acceptedServant" ? 0 : 3;
  } else {
    const { a, m } = trainingGauges(target);
    const { b, p } = target.parameters.development;
    const practiced = a + m + b + p >= 200;
    key = practiced ? (target.parameters.affection >= 100 ? "devoted" : "practiced")
      : target.relationship.charmed ? "charmed"
      : (session.training.source === "bed" || session.interaction.position?.atHome) ? "atHome" : "away";
    portraitExpression = practiced || key === "charmed" ? 5 : 2;
  }
  const lines = source[key];
  if (!lines) return undefined;
  const unknownSpeaker = CommonContactDialogue.dateThirdPerson.unknownSpeaker;
  const sourceEntry = {
    kind: "characterDialogue" as const, characterId: id, exportName: "ContactDialogue", path: ["trainingOpening", key], lines,
  };
  return withCharacterPortrait({
    ...pageFromPlainText(substituteRuntimeVariables(lines.join("\n"), state.protagonist.name, {
      protagonistAddress: target.protagonistAddress,
    })),
    portraitExpression,
    ...(unknown ? { speaker: unknownSpeaker[0], developerSpeakerSource: commonDialogueSource(
      CommonContactDialogue.developerTextOwner, CommonContactDialogue, unknownSpeaker,
    ) ?? undefined } : {}),
    developerTextSources: [sourceEntry],
  }, sourceEntry, "ContactDialogue", "trainingOpeningExpressions", dialogue?.trainingOpeningExpressions?.[key]);
}

export function trainingChoice(key: ChoiceKey, disabled?: boolean) {
  return commonSourceChoice({ ...QuickTrainingDialogue.choices[key], disabled }, "QuickTrainingDialogue", ["choices", key, "label"]);
}

export function trainingResultVariables(stats?: QuickTrainingStatistics): Record<string, string> {
  if (!stats) return {};
  return {
    trainingSuccesses: String(stats.successes), trainingFailures: String(stats.failures),
    trainingPeaks: String(stats.peaks), trainingRefusals: String(stats.refusals),
  };
}

export function quickTrainingSummaryPage(changes: QuickTrainingChanges): DialoguePageContent {
  const sources = rankQuickTrainingChanges(changes).map(key => {
    const level = quickTrainingChangeLevel(key, changes[key]);
    const direction = key === "development" || changes[key] > 0 ? "up" : "down";
    const group = QuickTrainingDialogue.summary[key];
    const text = direction === "down" && "down" in group ? group.down[level] : group.up[level];
    return { kind: "commonDialogue" as const, exportName: "QuickTrainingDialogue", path: ["summary", key, direction, level], lines: [text] };
  });
  return {
    lines: sources.map(source => parseDialogueSource(source.lines[0])),
    speaker: "",
    systemMessageAlign: "left",
    developerTextSources: sources,
  };
}

export function nextTrainingResultStage(training: QuickTrainingRuntime) {
  return training.stage === "result" && training.settlement
    && Object.values(training.settlement.changes).some(change => change !== 0) ? "summary" : "ending";
}

export function beginQuickTraining(
  state: GameState, parent: GameSession, interaction: RuntimeInteractionState, character: CharacterPresence,
  source: QuickTrainingRuntime["source"], forced: boolean, random: RandomSource = systemRandom,
): TrainingSession | null {
  const id = character.id;
  if (!canBeginTraining(state, id) || id !== interaction.primaryCharacterId) return null;
  const atHome = interaction.position?.atHome ?? false;
  const force = forced ? prepareForcedTraining(state, id, atHome, random) : null;
  const approach = !forced && source === "conversation"
    ? resolvePrivateApproach(state, id, { atHome, atmosphere: state.world.atmosphere }, random) : null;
  const charmAffectionBaseline = parent.date?.conversationAffectionBaseline
    ?? (state.characters[id].relationship.charmed ? state.characters[id].parameters.affection : undefined);
  return {
    mode: "quickTraining", interaction, character, date: parent.date, privateInteraction: parent.privateInteraction,
    training: {
      force, source, charmAffectionBaseline,
      stage: source === "bed" && !forced ? "confirmBed" : approach && !approach.accepted ? "refusal"
        : forced ? (state.characters[id].relationship.avoidsProtagonist && !state.characters[id].activity.inTrainingRoom ? "policy" : "opening")
        : normalTrainingOpeningStage(state),
      ...(approach ? { approachScore: approach.score } : {}),
    },
  };
}

const policies = ["standardIntro", "strictIntro", "standardFull", "strictFull"] as const;
const intensities = { mild: 1, strong: 2, intense: 3 } as const;

export function quickTrainingStage(session: TrainingSession, state: GameState) {
  const training = session.training;
  const followup = training.stage !== "opening" && trainingOpening(session, state, true);
  const opening = followup || trainingOpening(session, state);
  const variables = trainingResultVariables(training.settlement?.result.stats);
  let page: PageKey | "summary";
  let choices: ReturnType<typeof trainingChoice>[] = [];
  switch (training.stage) {
    case "confirmBed": page = "bed"; choices = [trainingChoice("train"), trainingChoice("back")]; break;
    case "opening": page = training.force?.opening ?? "standard"; break;
    case "openingFollowup": page = training.force?.opening ?? "standard"; break;
    case "refusal":
      page = "standardRefused";
      choices = training.source === "bed"
        ? [trainingChoice("back"), trainingChoice("charm", state.protagonist.currentMp < 50), trainingChoice("bedForce")]
        : [trainingChoice("insist"), trainingChoice("charm", state.protagonist.currentMp < 50), trainingChoice("back")];
      break;
    case "policy": page = "policy"; choices = policies.map(key => trainingChoice(key)); break;
    case "intensity": page = "intensity"; choices = [trainingChoice("mild"), trainingChoice("strong"), trainingChoice("intense")]; break;
    case "length": page = "length"; choices = [trainingChoice("short"), trainingChoice("long")]; break;
    case "result": page = "result"; break;
    case "summary": page = "summary"; break;
    case "ending": page = "ending"; break;
    case "confinement": page = "confinement"; choices = [trainingChoice("confine", !training.confinementAvailable || state.protagonist.currentMp < 2), trainingChoice("decline")]; break;
  }
  const display = page === "summary" ? quickTrainingSummaryPage(training.settlement!.changes)
    : (training.stage === "opening" || training.stage === "openingFollowup") && opening ? opening : trainingText(page, state, variables);
  const refusalCount = training.stage === "result" && training.settlement?.result.stats.refusals
    ? trainingText("resultRefusals", state, variables) : null;
  return {
    page: { ...display,
      ...(refusalCount ? {
        lines: [...display.lines, ...refusalCount.lines],
        developerTextSources: [...(display.developerTextSources ?? []), ...(refusalCount.developerTextSources ?? [])],
      } : {}),
      portraitExpression: training.settlement?.result.expressionId ?? opening?.portraitExpression },
    choices, variables,
  };
}

export function chooseTrainingSetup(state: GameState, session: TrainingSession, choice: string, random: RandomSource = systemRandom): TrainingSession {
  const training = session.training;
  if (training.stage === "policy" && policies.some(policy => policy === choice)) {
    return { ...session, training: { ...training, stage: "intensity", policy: choice as QuickTrainingPolicy } };
  }
  if (training.stage === "intensity" && Object.hasOwn(intensities, choice)) {
    return { ...session, training: { ...training, stage: "length", intensity: intensities[choice as keyof typeof intensities] } };
  }
  if (training.stage === "length" && training.policy && training.intensity && (choice === "short" || choice === "long")) {
    return { ...session, training: { ...training, stage: "result",
      settlement: settleQuickTraining(state, session.character.id, {
        policy: training.policy, intensity: training.intensity, length: choice,
      }, training.force, training.charmAffectionBaseline, random),
    } };
  }
  return session;
}
