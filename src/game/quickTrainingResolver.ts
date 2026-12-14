import type { CharacterParameters, ExpressionId, KinkType, RandomSource } from "./state";

export type QuickTrainingPolicy = "standardIntro" | "strictIntro" | "standardFull" | "strictFull";
export type QuickTrainingIntensity = 1 | 2 | 3;
export type QuickTrainingLength = "short" | "long";
export interface QuickTrainingOptions {
  policy: QuickTrainingPolicy;
  intensity: QuickTrainingIntensity;
  length: QuickTrainingLength;
}

type Focus = "p" | "b" | "a";
type Command = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
type DevelopmentCommand = 1 | 2 | 3 | 4 | 5;
type Weight = readonly [Command, number];
type StrengthValues = readonly [number, number, number, number];

interface DevelopmentRule {
  target: Focus;
  full: boolean;
  threshold: StrengthValues;
  base: StrengthValues;
  resistance: StrengthValues;
  progress: StrengthValues;
}

// CE169 commands 23–43. The table order is significant for a given random roll.
const developmentRules: Record<DevelopmentCommand, DevelopmentRule> = {
  1: { target: "b", full: false, threshold: [0, 0, 60, 93], base: [0, 60, 70, 70], resistance: [0, 0, 0, 2], progress: [0, 0, 1, 2] },
  2: { target: "p", full: false, threshold: [0, 0, 73, 95], base: [0, 73, 88, 88], resistance: [0, 0, 0, 2], progress: [0, 0, 1, 2] },
  3: { target: "p", full: true, threshold: [0, 0, 70, 70], base: [0, 80, 80, 80], resistance: [0, 0, 0, 0], progress: [0, 2, 2, 2] },
  4: { target: "a", full: false, threshold: [0, 20, 60, 80], base: [0, 60, 80, 80], resistance: [0, 0, 0, 0], progress: [0, 1, 1, 1] },
  5: { target: "a", full: true, threshold: [0, 70, 85, 85], base: [0, 90, 90, 90], resistance: [0, 0, 0, 0], progress: [0, 2, 2, 2] },
};

const weights: Record<QuickTrainingPolicy, readonly [normal: readonly Weight[], high: readonly Weight[]]> = {
  standardIntro: [[[1, 45], [2, 45], [6, 10]], [[1, 35], [2, 35], [6, 15], [8, 10], [9, 5]]],
  strictIntro: [[[1, 25], [2, 25], [4, 20], [6, 20], [8, 7], [9, 3]], [[1, 20], [2, 20], [4, 20], [6, 20], [8, 15], [9, 5]]],
  standardFull: [[[2, 30], [1, 30], [3, 30], [6, 5], [7, 5]], [[2, 20], [1, 30], [3, 20], [6, 10], [7, 5], [8, 10], [9, 5]]],
  strictFull: [[[1, 10], [2, 15], [3, 20], [4, 15], [5, 20], [6, 5], [7, 10], [8, 5]], [[1, 5], [2, 5], [3, 10], [4, 15], [5, 20], [6, 5], [7, 5], [8, 20], [9, 15]]],
};

function chooseWeightedCommand(table: readonly Weight[], random: RandomSource): Command {
  let roll = random.nextIntInclusive(1, table.reduce((sum, [, weight]) => sum + weight, 0));
  for (const [command, weight] of table) {
    roll -= weight;
    if (roll <= 0) return command;
  }
  throw new RangeError("Quick training roll is outside its weight table.");
}

export interface QuickTrainingStatistics {
  successes: number;
  failures: number;
  peaks: number;
  refusals: number;
}

export interface QuickTrainingResolverInput {
  options: QuickTrainingOptions;
  characterId: string;
  forced: boolean;
  inTrainingRoom: boolean;
  charmed: boolean;
  kinkType: KinkType;
  parameters: CharacterParameters;
  /** CE169 uses the current, one-based RPG Maker gauges for these reads. */
  currentA: number;
  currentM: number;
  technique: Record<Focus, number>;
  initiallyExperienced: boolean;
  hasBeenIntimateWithProtagonist: boolean;
  hasBeenAnallyIntimateWithProtagonist: boolean;
  hasReachedPeakWithProtagonist: boolean;
}

const sensitiveType: Record<Focus, KinkType> = { p: "N", b: "B", a: "A" };

/** Standalone CE169 calculation. CE166 opening and CE167/168 cleanup run at the call sites. */
export function resolveQuickTraining(input: QuickTrainingResolverInput, random: RandomSource) {
  const { options, forced, charmed, initiallyExperienced } = input;
  const stats: QuickTrainingStatistics = { successes: 0, failures: 0, peaks: 0, refusals: 0 };
  const parameters = { ...input.parameters, development: { ...input.parameters.development } };
  const technique = { ...input.technique };
  const accumulated: Record<Focus, number> = { p: 0, b: 0, a: 0 };
  let { hasBeenIntimateWithProtagonist, hasBeenAnallyIntimateWithProtagonist, hasReachedPeakWithProtagonist } = input;
  let energy = 100;
  let momentum = 0;
  let fear = 0;
  let resistance = 0;
  let lastPeak: Focus | undefined;
  let timeUnits = options.length === "long" ? 5 : 0;

  if (forced && !input.inTrainingRoom) parameters.affection -= 20;

  function relationship(stat: "affection" | "desire" | "submission") {
    return Math.max(-100, parameters[stat]);
  }

  function peak(target: Focus) {
    stats.peaks++;
    energy -= 2;
    accumulated[target] = -50;
    parameters.affection++;
    if (lastPeak && lastPeak !== target) {
      if (target === "p" || lastPeak === "p") parameters.development.p += 3;
      if (target === "b" || lastPeak === "b") parameters.development.b += 3;
      parameters.desire += 3;
      parameters.submission += 3;
      energy -= 3;
    } else {
      parameters.development[target] += 2;
      parameters.desire += 2;
      parameters.submission += 2;
    }
    lastPeak = target;
  }

  function practice(rule: DevelopmentRule, strength: QuickTrainingIntensity) {
    const { target, full } = rule;
    const current = target === "a" ? input.currentA : parameters.development[target];
    const reduction = strength >= 2 && !full ? Math.floor(input.currentM / 4) : 0;
    const threshold = Math.max(0, rule.threshold[strength] - reduction);
    const progress = rule.progress[strength];
    const score = current + Math.floor((technique[target] - 100) / 5)
      + Math.min(momentum, 30) - resistance - fear + Math.min(20, Math.floor(relationship("desire") / 5))
      + (charmed ? 10 : 0) + (input.kinkType === sensitiveType[target] && current >= 100 ? 20 : 0);
    energy -= 6 + progress * 2;
    technique[target]++;
    if (score >= threshold || accumulated[target] >= 198) {
      stats.successes++;
      parameters.submission += 1 + rule.resistance[strength];
      parameters.desire += Math.max(1, Math.floor((progress + strength) / 2));
      parameters.development[target] += Math.max(1, Math.floor((progress + 1) / 2)) + Number(current >= rule.base[strength]);
      if (full) {
        hasReachedPeakWithProtagonist = true;
        if (target === "p") {
          hasBeenIntimateWithProtagonist = true;
          parameters.affection++;
        } else {
          hasBeenAnallyIntimateWithProtagonist = true;
        }
      }
      if (resistance > 0) resistance = Math.max(0, resistance - strength);
      else momentum += strength;
      accumulated[target] += Math.floor(score * 3 / 5);
      if (accumulated[target] >= 199) peak(target);
    } else {
      stats.failures++;
      parameters.development[target] += strength === 3 ? 2 : 1;
      momentum = Math.max(0, momentum - 2);
      const difference = threshold - score;
      const rank = difference <= 15 ? 1 : difference <= 30 ? 2 : difference <= 50 ? 3 : 4;
      resistance += rank;
      fear += rule.resistance[strength] + progress;
      parameters.affection -= rank;
      parameters.desire -= rank - 1;
      parameters.submission -= Math.min(2, rank);
      energy -= (strength - 1) * 3;
    }
    timeUnits += full ? 2 : 1;
  }

  function respond(advanced: boolean) {
    const experienced = hasBeenIntimateWithProtagonist || initiallyExperienced;
    const threshold = advanced ? 160 : 100;
    let score = relationship("submission") + Math.min(30, Math.floor(momentum / 2))
      + relationship("affection") + fear - resistance * 2;
    // CE169 cmd76 subtracts 101 from raw initiative, whose normalized zero is raw 1.
    if (advanced) score += (experienced ? 0 : -30) + Math.floor(parameters.development.p / 2)
      + Math.floor((Math.max(0, parameters.initiative) - 100) / 2);
    if (charmed || input.characterId === "13") score = Math.max(score, threshold);
    if (forced) score = Math.min(score, advanced ? 209 : 119);

    if (score < threshold) {
      stats.failures++;
      stats.refusals++;
      parameters.affection -= 2;
      parameters.submission -= 2;
      parameters.initiative -= 2;
      momentum = Math.max(0, momentum - 2);
      resistance += 2;
      return;
    }
    stats.successes++;
    parameters.affection++;
    timeUnits++;
    if (!advanced) {
      const high = score >= 120;
      const veryHigh = score >= 150;
      energy -= high ? 6 : 10;
      parameters.submission += high ? 2 : 1;
      parameters.initiative += high ? 2 : 1;
      parameters.desire += Number(veryHigh);
      momentum += veryHigh ? 2 : 1;
      if (high) resistance = Math.max(0, resistance - (veryHigh ? 2 : 1));
      return;
    }
    if (!experienced) {
      energy -= 20;
      parameters.submission += 2;
      parameters.affection += 2;
      parameters.development.p += 2;
      parameters.initiative += 5;
      hasBeenIntimateWithProtagonist = true;
    } else {
      const high = score >= 210;
      energy -= high ? 10 : 12;
      parameters.submission += high ? 3 : 2;
      parameters.development.p++;
      parameters.initiative += high ? 2 : 1;
      parameters.desire += Number(high);
    }
    momentum += 2;
    resistance = Math.max(0, resistance - 2);
    accumulated.p += Math.max(10, Math.floor(parameters.development.p / 6));
    if (accumulated.p >= 199) peak("p");
    timeUnits++;
  }

  function pressure(high: boolean, strength: QuickTrainingIntensity) {
    const threshold = (high ? [0, 55, 90, 110] : [0, 40, 70, 95])[strength];
    const score = input.currentM - 1 + momentum + Math.floor(relationship("submission") / 4) - resistance;
    energy -= high ? 5 + strength * 2 : 1;
    if (score >= threshold) {
      stats.successes++;
      parameters.development.m += (high ? [0, 2, 3, 6] : [0, 1, 3, 6])[strength];
      parameters.submission += strength - 1;
      parameters.initiative -= [0, 1, 2, 4][strength];
      momentum += strength === 3 ? 4 : 3;
    } else {
      stats.failures++;
      energy -= high ? (strength === 1 ? 3 : 6) : 1;
      if (!charmed) {
        resistance += (high ? [0, 2, 5, 8] : [0, 1, 3, 6])[strength];
        parameters.affection -= (high ? [0, 2, 4, 7] : [0, 1, 2, 4])[strength];
        parameters.desire -= high ? strength : 1;
        momentum = Math.max(0, momentum - (high ? strength * 2 - 1 : strength));
      }
    }
    timeUnits++;
  }

  const long = options.length === "long";
  const table = weights[options.policy][options.intensity === 3 ? 1 : 0];
  const full = options.policy === "standardFull" || options.policy === "strictFull";
  for (let step = 0; step < (long ? 12 : 7) && energy > (long ? 8 : 35); step++) {
    const command = step === 0 && full ? 3 : chooseWeightedCommand(table, random);
    if (command <= 5) {
      const rule = developmentRules[command as DevelopmentCommand];
      practice(rule, rule.full && options.intensity === 3 ? 2 : options.intensity);
    } else if (command === 6 || command === 7) respond(command === 7);
    else pressure(command === 9, options.intensity);
  }

  let expressionId: ExpressionId;
  if (stats.peaks > 0) expressionId = 7;
  else if (stats.failures + stats.refusals >= stats.successes) expressionId = forced ? 3 : 2;
  else expressionId = forced ? 4 : 6;
  return {
    parameters: {
      ...parameters,
      affection: relationship("affection"),
      desire: relationship("desire"),
      submission: relationship("submission"),
      initiative: Math.max(0, parameters.initiative),
    },
    technique, stats, timeUnits, expressionId,
    hasBeenIntimateWithProtagonist, hasBeenAnallyIntimateWithProtagonist, hasReachedPeakWithProtagonist,
  };
}
