import {
  advanceWorldTurns,
  applyRelationshipDelta,
  cancelPendingHaremDepartureForCharacter,
  type CharacterMood,
  type GameState,
  type ProgressValue,
} from "./state";
import {
  pageFromPlainText,
  validateDialoguePage,
  validateNoUnclosedColorMarkup,
  type DialogueTextRun,
  type DialoguePageContent,
} from "./dialogue";
import { assetUrl } from "./assets";
import type { ChoiceDefinition } from "./choice";
import { isDateSpotChoiceAvailable } from "./dateSpotChoiceAvailability";
import { castCharacterMagic, type CharacterMagicRequest } from "./characterMagic";

export type EventPresentation =
  | "interaction"
  | "functionalNpc"
  | "specialEvent";
export type SpecialEventStyle = "narrative" | "storyDialogue";
export type EventEndReason =
  | "completed"
  | "cancelled"
  | "declined"
  | "ineligible"
  | "noAvailableChoice"
  | "error";
export type ComparisonOperator = "equals" | "notEquals" | "gte" | "lte";

export interface StaticEventPortrait {
  imageUrl: string;
  faceIndex: number;
  alt: string;
  layout?: "spriteSheet" | "single";
}

/** A character page chooses only an expression; the interaction owns the fixed outfit. */
export interface CharacterExpressionPortrait {
  kind: "characterExpression";
  characterId: string;
  expression: number;
  alt: string;
}

export type EventPortrait = StaticEventPortrait | CharacterExpressionPortrait;

export interface EventLine {
  speaker: string;
  text: string;
  /** Structured display lines for migrated legacy emphasis and explicit breaks. */
  runs?: DialogueTextRun[][];
  portrait?: EventPortrait;
}

export type { DialogueTextRun as EventTextRun } from "./dialogue";

export type EventPageDialogueStyle = "specialNarration";

export interface EventPage extends DialoguePageContent {
  speaker?: string;
  portrait?: EventLine["portrait"];
  /** Explicit source exception to portrait inheritance for this page. */
  hidePortrait?: true;
  /** Shared page-level dialogue treatment; character content only opts into it. */
  dialogueStyle?: EventPageDialogueStyle;
}

export type EventCondition =
  | { type: "always" }
  | {
      type: "location";
      locationId: string;
    }
  | {
      type: "storyProgress";
      scope: "main" | "worldEvents";
      key: string;
      operator: ComparisonOperator;
      value?: ProgressValue;
    }
  | {
      type: "characterEventProgress";
      characterId: string;
      key: string;
      operator: ComparisonOperator;
      value?: ProgressValue;
    }
  | {
      type: "relationship";
      characterId: string;
      stat: "affection" | "desire" | "submission";
      operator: ComparisonOperator;
      value: number;
    };

export type EventEffect =
  | ({ type: "castCharacterMagic" } & CharacterMagicRequest)
  | { type: "cancelPendingHaremDeparture"; characterId: string }
  | { type: "wakeServantUntilScheduleRefresh"; characterId: string }
  | {
      type: "setStoryProgress";
      scope: "main" | "worldEvents";
      key: string;
      value: ProgressValue;
    }
  | {
      type: "setCharacterEventProgress";
      characterId: string;
      key: string;
      value: ProgressValue;
    }
  | {
      type: "adjustRelationship";
      characterId: string;
      stat: "affection" | "desire" | "submission";
      delta: number;
    }
  | {
      type: "setCharacterMood";
      characterId: string;
      mood: CharacterMood;
    }
  | {
      type: "normalizeCharacterMood";
      characterId: string;
      preserve: CharacterMood[];
      fallback: CharacterMood;
    }
  | {
      type: "setCharacterRelationshipFlag";
      characterId: string;
      flag:
        | "acquainted"
        | "rivalBarrier"
        | "avoidsProtagonist"
        | "awkwardWithProtagonist"
        | "resentsProtagonist"
        | "refusedApproach"
        | "ignoredReversePickup";
      value: boolean;
    }
  | {
      type: "setCharacterDailyFlag";
      characterId: string;
      flag:
        | "talked"
        | "talkedInCurrentTimeBand"
        | "busyRefusedSinceMapEntry";
      value: boolean;
    }
  | {
      type: "setDailyFlag";
      flag: string;
      value: boolean;
    }
  | {
      type: "advanceTurns";
      turns: number;
    }
  | {
      type: "spendMp";
      amount: number;
    }
  | {
      type: "adjustProtagonistAxis";
      axis: "activityAxis" | "coldAxis";
      delta: number;
    };

export interface EventChoice extends ChoiceDefinition {
  /** CE2/12/115 actions only appear at a position with S24. */
  quickTraining?: "force" | "firstContact";
  conditions?: EventCondition[];
  effects?: EventEffect[];
  nextNodeId?: string;
  /** Branch after costs/time effects, not against the state before the choice. */
  resolveNextNodeId?: (gameState: GameState) => string;
  /** CE2 S74 is contact context, not a persistent/daily character flag. */
  markWokenDuringContact?: boolean;
  endReason?: Exclude<EventEndReason, "error" | "ineligible">;
}

export interface EventNode {
  id: string;
  /** Explicit scene reset while a result is displayed (CE115), cleared at the next node. */
  atmosphereOverride?: import("./locations").Atmosphere;
  sceneId?: string;
  transitionOnEnter?: "loading";
  /** Legacy one-line events. Prefer pages for RPG Maker message-page fidelity. */
  lines?: EventLine[];
  /** One entry per original RPG Maker 101 command; each nested line is a 401 command. */
  pages?: EventPage[];
  onEnterEffects?: EventEffect[];
  /** Use these pages as the opening of the shared conversation command screen. */
  startConversation?: boolean;
  choices?: EventChoice[];
  nextNodeId?: string;
  endReason?: Exclude<EventEndReason, "error" | "ineligible">;
}

export interface EventDefinition {
  /** Declared widths for parameterized formal text, checked without running an event. */
  dialogueVariableWidths?: Record<string, number>;
  id: string;
  priority: number;
  presentation: EventPresentation;
  specialEventStyle?: SpecialEventStyle;
  /** The default uses the shared dialogue layout; only explicit exceptions override it. */
  dialogueLayout?: "fullScreenNarrative";
  defaultSceneId?: string;
  allowCancel?: boolean;
  /** Resume the same character encounter after this event clears its blocking condition. */
  resumeCharacterEncounterOnComplete?: boolean;
  startNodeId: string;
  conditions?: EventCondition[];
  /** Formal text owner for dialogue generated by a shared event factory. */
  developerTextSource?:
    | {
        kind: "characterDialogue";
        characterId: string;
        choiceSource?: "contactApproaches";
        eventRootKind?: "factory" | "variable";
        eventRootName?: string;
      }
    | {
        kind: "characterEvent";
        characterId: string;
        rootKind: "factory" | "variable";
        rootName: string;
      };
  nodes: Record<string, EventNode>;
}

export interface EventContext {
  position?: import("./interactionPositions").InteractionPosition;
  /** Stable exploration entrance; never infer a variant from its translated label. */
  sourceObjectId?: string;
  primaryCharacterId: string | null;
  secondaryCharacterIds: string[];
  sourceLocationId: string;
  /** Fixed from the exploration presence when this character interaction begins. */
  portraitVariant?: string;
  /** Separately captured outfits for a sourced secondary speaker. */
  secondaryPortraitVariants?: Readonly<Record<string, string>>;
  wokenDuringContact?: boolean;
}

export interface ActiveEventRuntime extends EventContext {
  dateScene?: import("./dateSceneContract").DateSceneRuntime;
  eventId: string;
  /** Transient common notices shown before this node, never persisted into GameState. */
  leadingPages?: EventPage[];
  atmosphereOverride?: import("./locations").Atmosphere;
  presentation: EventPresentation;
  nodeId: string;
  lineIndex: number;
  /** Keep the current speaker portrait when a dialogue continues into another node. */
  portrait?: EventLine["portrait"];
}

type EventRuntimeContext = EventContext & {
  portrait?: EventLine["portrait"];
};

export function getEventPages(node: EventNode, runtime?: ActiveEventRuntime): EventPage[] {
  if (runtime?.dateScene?.reactionPages) return runtime.dateScene.reactionPages;
  const pages = node.pages ?? (node.lines ?? []).map((line) => ({
    speaker: line.speaker,
    lines: line.runs ?? pageFromPlainText(line.text).lines,
    portrait: line.portrait,
  }));
  const displayPages = runtime?.dateScene?.companionSpeaker && runtime.primaryCharacterId
    ? pages.map((page) => ({ ...page, speaker: runtime.portrait?.alt ?? "", portrait: runtime.portrait })) : pages;
  return runtime?.leadingPages?.length ? [...runtime.leadingPages, ...displayPages] : displayPages;
}

export interface EventEngineResult {
  gameState: GameState;
  runtime: ActiveEventRuntime | null;
  endReason: EventEndReason | null;
  error: string | null;
}

function compareValues(
  actual: ProgressValue | undefined,
  operator: ComparisonOperator,
  expected: ProgressValue | undefined,
) {
  if (operator === "equals") return actual === expected;
  if (operator === "notEquals") return actual !== expected;
  if (typeof actual !== "number" || typeof expected !== "number") return false;
  return operator === "gte" ? actual >= expected : actual <= expected;
}

export function evaluateEventCondition(
  condition: EventCondition,
  gameState: GameState,
  context: EventContext,
) {
  switch (condition.type) {
    case "always":
      return true;
    case "location":
      return context.sourceLocationId === condition.locationId;
    case "storyProgress":
      return compareValues(
        gameState.storyProgress[condition.scope][condition.key],
        condition.operator,
        condition.value,
      );
    case "characterEventProgress":
      return compareValues(
        gameState.characters[condition.characterId]?.eventProgress[condition.key],
        condition.operator,
        condition.value,
      );
    case "relationship":
      return compareValues(
        gameState.characters[condition.characterId]?.parameters[condition.stat],
        condition.operator,
        condition.value,
      );
  }
}

export function meetsEventConditions(
  conditions: EventCondition[] | undefined,
  gameState: GameState,
  context: EventContext,
) {
  return (conditions ?? []).every((condition) =>
    evaluateEventCondition(condition, gameState, context),
  );
}

function requireCharacter(gameState: GameState, characterId: string) {
  const character = gameState.characters[characterId];
  if (!character) throw new Error(`Unknown characterId: ${characterId}`);
  return character;
}

function applyEventEffect(gameState: GameState, effect: EventEffect): GameState {
  switch (effect.type) {
    case "cancelPendingHaremDeparture":
      return cancelPendingHaremDepartureForCharacter(gameState, effect.characterId);
    case "wakeServantUntilScheduleRefresh": {
      const character = requireCharacter(gameState, effect.characterId);
      return {
        ...gameState,
        characters: {
          ...gameState.characters,
          [effect.characterId]: { ...character, activity: { ...character.activity, awakeUntilScheduleRefresh: true } },
        },
      };
    }
    case "setStoryProgress":
      return {
        ...gameState,
        storyProgress: {
          ...gameState.storyProgress,
          [effect.scope]: {
            ...gameState.storyProgress[effect.scope],
            [effect.key]: effect.value,
          },
        },
      };
    case "setCharacterEventProgress": {
      const character = requireCharacter(gameState, effect.characterId);
      return {
        ...gameState,
        characters: {
          ...gameState.characters,
          [effect.characterId]: {
            ...character,
            eventProgress: {
              ...character.eventProgress,
              [effect.key]: effect.value,
            },
          },
        },
      };
    }
    case "adjustRelationship": {
      const character = requireCharacter(gameState, effect.characterId);
      return {
        ...gameState,
        characters: {
          ...gameState.characters,
          [effect.characterId]: {
            ...character,
            parameters: {
              ...character.parameters,
              [effect.stat]: applyRelationshipDelta(
                character.parameters[effect.stat],
                effect.delta,
              ),
            },
          },
        },
      };
    }
    case "setCharacterMood": {
      const character = requireCharacter(gameState, effect.characterId);
      return {
        ...gameState,
        characters: {
          ...gameState.characters,
          [effect.characterId]: { ...character, mood: effect.mood },
        },
      };
    }
    case "normalizeCharacterMood": {
      const character = requireCharacter(gameState, effect.characterId);
      const mood = effect.preserve.includes(character.mood) ? character.mood : effect.fallback;
      return {
        ...gameState,
        characters: {
          ...gameState.characters,
          [effect.characterId]: { ...character, mood },
        },
      };
    }
    case "setCharacterRelationshipFlag": {
      const character = requireCharacter(gameState, effect.characterId);
      return {
        ...gameState,
        characters: {
          ...gameState.characters,
          [effect.characterId]: {
            ...character,
            relationship: {
              ...character.relationship,
              [effect.flag]: effect.value,
            },
          },
        },
      };
    }
    case "setCharacterDailyFlag": {
      const character = requireCharacter(gameState, effect.characterId);
      return {
        ...gameState,
        characters: {
          ...gameState.characters,
          [effect.characterId]: {
            ...character,
            daily: { ...character.daily, [effect.flag]: effect.value },
          },
        },
      };
    }
    case "setDailyFlag":
      return {
        ...gameState,
        dailyFlags: { ...gameState.dailyFlags, [effect.flag]: effect.value },
      };
    case "advanceTurns":
      return advanceWorldTurns(gameState, effect.turns);
    case "spendMp":
      if (!Number.isFinite(effect.amount) || effect.amount < 0) {
        throw new Error("MP cost must be a non-negative number.");
      }
      if (gameState.protagonist.currentMp < effect.amount) {
        throw new Error("MPが足りません。");
      }
      return {
        ...gameState,
        protagonist: {
          ...gameState.protagonist,
          currentMp: gameState.protagonist.currentMp - effect.amount,
          totalMpSpent: gameState.protagonist.totalMpSpent + effect.amount,
        },
      };
    case "castCharacterMagic":
      return castCharacterMagic(gameState, effect);
    case "adjustProtagonistAxis":
      if (!Number.isInteger(effect.delta)) {
        throw new Error("Protagonist axis delta must be an integer.");
      }
      return {
        ...gameState,
        protagonist: {
          ...gameState.protagonist,
          [effect.axis]: gameState.protagonist[effect.axis] + effect.delta,
        },
      };
  }
}

export function applyEventEffects(
  gameState: GameState,
  effects: EventEffect[] | undefined,
) {
  return (effects ?? []).reduce(applyEventEffect, gameState);
}

export function validateEventDefinition(event: EventDefinition) {
  const startNode = event.nodes[event.startNodeId];
  if (!startNode) return `Event ${event.id} has no start node ${event.startNodeId}.`;
  const errors: string[] = [];
  for (const [nodeId, node] of Object.entries(event.nodes)) {
    if (node.id !== nodeId) return `Event ${event.id} has a mismatched node key ${nodeId}.`;
    const pageCount = getEventPages(node).length;
    if (pageCount === 0 && !(node.choices?.length)) {
      return `Event ${event.id} node ${nodeId} has no message pages or choices.`;
    }
    getEventPages(node).forEach((page, pageIndex) => {
      errors.push(
        ...validateDialoguePage({ ...page, lines: page.lines.map((line) => line.map((run) => ({ ...run,
          text: run.text.replace(/\\var\[([^\]]+)\]/gu, (token, name: string) =>
            event.dialogueVariableWidths?.[name] !== undefined ? "あ".repeat(event.dialogueVariableWidths[name]) : token),
        }))) }, {
          hasPortrait: Boolean(page.portrait),
          maxLines: event.dialogueLayout === "fullScreenNarrative" && !page.portrait
            ? null
            : undefined,
          context: `Event ${event.id} node ${nodeId} page ${pageIndex + 1}`,
        }),
      );
    });
    for (const line of node.lines ?? []) {
      errors.push(
        ...validateNoUnclosedColorMarkup(
          line.text,
          `Event ${event.id} node ${nodeId}`,
        ),
      );
    }
    if (node.nextNodeId && !event.nodes[node.nextNodeId]) {
      return `Event ${event.id} node ${nodeId} points to an unknown node.`;
    }
    for (const choice of node.choices ?? []) {
      if (choice.nextNodeId && !event.nodes[choice.nextNodeId]) {
        return `Event ${event.id} choice ${choice.id} points to an unknown node.`;
      }
    }
  }
  return errors.length > 0 ? errors.join(" ") : null;
}

function failure(gameState: GameState, message: string): EventEngineResult {
  return {
    gameState,
    runtime: null,
    endReason: "error",
    error: message,
  };
}

function enterNode(
  event: EventDefinition,
  nodeId: string,
  gameState: GameState,
  context: EventRuntimeContext,
): EventEngineResult {
  const node = event.nodes[nodeId];
  if (!node) return failure(gameState, `Event node not found: ${nodeId}`);
  try {
    const nextGameState = applyEventEffects(gameState, node.onEnterEffects);
    const nodePortrait = getEventPages(node).find((page) => page.portrait)?.portrait;
    return {
      gameState: nextGameState,
      runtime: {
        ...context,
        eventId: event.id,
        presentation: event.presentation,
        nodeId,
        lineIndex: 0,
        leadingPages: undefined,
        portrait: nodePortrait ?? context.portrait,
        atmosphereOverride: node.atmosphereOverride,
      },
      endReason: null,
      error: null,
    };
  } catch (error) {
    return failure(
      gameState,
      error instanceof Error ? error.message : "Event effect failed.",
    );
  }
}

export function startEvent(
  event: EventDefinition,
  gameState: GameState,
  context: EventContext,
): EventEngineResult {
  const definitionError = validateEventDefinition(event);
  if (definitionError) return failure(gameState, definitionError);
  if (!meetsEventConditions(event.conditions, gameState, context)) {
    return {
      gameState,
      runtime: null,
      endReason: "ineligible",
      error: null,
    };
  }
  return enterNode(event, event.startNodeId, gameState, context);
}

export function getCurrentEventNode(
  event: EventDefinition,
  runtime: ActiveEventRuntime,
) {
  return event.id === runtime.eventId ? event.nodes[runtime.nodeId] ?? null : null;
}

export function getCurrentEventPage(
  event: EventDefinition,
  runtime: ActiveEventRuntime,
) {
  const node = getCurrentEventNode(event, runtime);
  return node ? getEventPages(node, runtime)[runtime.lineIndex] ?? null : null;
}

export function getCurrentEventPortrait(
  event: EventDefinition,
  runtime: ActiveEventRuntime,
) {
  const node = getCurrentEventNode(event, runtime);
  if (!node) return null;
  const pages = getEventPages(node, runtime);
  if (pages[runtime.lineIndex]?.hidePortrait) return null;
  for (let index = Math.min(runtime.lineIndex, pages.length - 1); index >= 0; index -= 1) {
    if (pages[index]?.portrait) return resolveEventPortrait(pages[index].portrait!, runtime);
  }
  return runtime.portrait ? resolveEventPortrait(runtime.portrait, runtime) : null;
}

function resolveEventPortrait(portrait: EventPortrait, runtime: ActiveEventRuntime): StaticEventPortrait {
  if (!("kind" in portrait)) return portrait;
  const portraitNames = ["futuu", "good", "bad", "kowai", "sulk", "shy", "edge", "ecstasy"] as const;
  const expressionName = portraitNames[portrait.expression] ?? "futuu";
  return {
    imageUrl: assetUrl(`assets/characters/${portrait.characterId}/portraits/${portrait.characterId === runtime.primaryCharacterId ? runtime.portraitVariant ?? "0" : runtime.secondaryPortraitVariants?.[portrait.characterId] ?? "0"}/${portrait.expression}_${expressionName}.webp`),
    faceIndex: 0,
    alt: portrait.alt,
    layout: "single",
  };
}

function getChoiceNode(
  event: EventDefinition,
  runtime: ActiveEventRuntime,
  node: EventNode,
) {
  if (node.choices?.length) return node;
  const pages = getEventPages(node, runtime);
  if (pages.length === 0 || runtime.lineIndex !== pages.length - 1 || !node.nextNodeId) {
    return null;
  }
  const nextNode = event.nodes[node.nextNodeId];
  if (!nextNode || getEventPages(nextNode).length > 0 || !nextNode.choices?.length) {
    return null;
  }
  return nextNode;
}

export function getAvailableEventChoices(
  event: EventDefinition,
  runtime: ActiveEventRuntime,
  gameState: GameState,
) {
  const node = getCurrentEventNode(event, runtime);
  if (!node) return [];
  const choiceNode = getChoiceNode(event, runtime, node);
  return (choiceNode?.choices ?? []).filter((choice) =>
    (!runtime.dateScene || runtime.dateScene.allowedChoiceIds.includes(choice.id)) &&
    (!choice.quickTraining || (runtime.position?.privateSpace ?? gameState.world.locationPrivacy === "secluded")) &&
    meetsEventConditions(choice.conditions, gameState, runtime)
      && isDateSpotChoiceAvailable(event.id, choice.id, runtime.primaryCharacterId),
  ).map(choice => choice.quickTraining === "force" && runtime.primaryCharacterId
    && gameState.characters[runtime.primaryCharacterId]?.daily.trained ? { ...choice, disabled: true } : choice);
}

export function advanceEvent(
  event: EventDefinition,
  runtime: ActiveEventRuntime,
  gameState: GameState,
): EventEngineResult {
  const node = getCurrentEventNode(event, runtime);
  if (!node) return failure(gameState, "現在のイベントノードが見つかりません。");
  const pages = getEventPages(node, runtime);
  if (runtime.lineIndex < pages.length - 1) {
    return {
      gameState,
      runtime: { ...runtime, lineIndex: runtime.lineIndex + 1 },
      endReason: null,
      error: null,
    };
  }
  if (getAvailableEventChoices(event, runtime, gameState).length > 0) {
    return { gameState, runtime, endReason: null, error: null };
  }
  if (node.choices?.length && !node.nextNodeId) {
    return {
      gameState,
      runtime: null,
      endReason: "noAvailableChoice",
      error: null,
    };
  }
  if (node.nextNodeId) {
    return enterNode(event, node.nextNodeId, gameState, runtime);
  }
  return {
    gameState,
    runtime: null,
    endReason: node.endReason ?? "completed",
    error: null,
  };
}

export function chooseEventChoice(
  event: EventDefinition,
  runtime: ActiveEventRuntime,
  gameState: GameState,
  choiceId: string,
): EventEngineResult {
  const node = getCurrentEventNode(event, runtime);
  if (!node) return failure(gameState, "現在のイベントノードが見つかりません。");
  const pages = getEventPages(node, runtime);
  if (pages.length > 0 && runtime.lineIndex !== pages.length - 1) {
    return failure(gameState, "台詞が終わる前に選択肢が選ばれました。");
  }
  const choice = getAvailableEventChoices(event, runtime, gameState).find(
    (candidate) => candidate.id === choiceId,
  );
  if (!choice) return failure(gameState, `選択肢が見つかりません：${choiceId}`);
  if (choice.disabled) return failure(gameState, `選択肢はまだ使用できません：${choiceId}`);
  try {
    const nextGameState = applyEventEffects(gameState, choice.effects);
    const nextNodeId = choice.resolveNextNodeId?.(nextGameState) ?? choice.nextNodeId;
    if (nextNodeId) {
      const context = choice.markWokenDuringContact ? { ...runtime, wokenDuringContact: true } : runtime;
      const entered = enterNode(event, nextNodeId, nextGameState, context);
      return entered.error ? failure(gameState, entered.error) : entered;
    }
    return {
      gameState: nextGameState,
      runtime: null,
      endReason: choice.endReason ?? "completed",
      error: null,
    };
  } catch (error) {
    return failure(
      gameState,
      error instanceof Error ? error.message : "Event effect failed.",
    );
  }
}

export function cancelEvent(gameState: GameState): EventEngineResult {
  return {
    gameState,
    runtime: null,
    endReason: "cancelled",
    error: null,
  };
}

export function resolveEventByPriority(
  events: EventDefinition[],
  gameState: GameState,
  context: EventContext,
) {
  return [...events]
    .filter((event) => meetsEventConditions(event.conditions, gameState, context))
    .sort((left, right) => right.priority - left.priority || left.id.localeCompare(right.id))[0] ?? null;
}
