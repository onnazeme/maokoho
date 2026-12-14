import { DEFAULT_PROTAGONIST_NAME } from "../config/gameDefaults";
import { CommonContactDialogue } from "../content/commonDialogue";
import { getCharacterDialogue } from "../content/characters/interactionRegistry";
import { narrationPage } from "../content/characters/page";
import {
  avoidanceContactChoices,
  contactApproachAxisEffects,
  type ContactApproachId,
} from "../content/contactApproaches";
import { characterCatalog } from "./characterCatalog";
import {
  characterDialogueSource,
  commonDialogueSource,
  resolveCharacterTimeGreeting,
  resolveGreetingRelationshipType,
  withDeveloperTextSources,
} from "./dialogue";
import type { EventDefinition, EventEffect, EventNode, EventPage } from "./eventEngine";
import type { Atmosphere } from "./locations";
import { resolveProtagonistPersonalityType } from "./protagonistPersonality";
import type { GameState, PreferredProtagonistType } from "./state";
import { characterMagicUnavailableReason } from "./characterMagic";
import { characterMagicPage } from "./characterMagicEvents";

export type AvoidanceReason = "harassment" | "awkward" | "resentment";

const dislikedType: Record<PreferredProtagonistType, PreferredProtagonistType> = {
  dom: "gentle",
  bright: "cool",
  cool: "bright",
  gentle: "dom",
};

const awkwardStyleType: Record<"gentle" | "cheerful" | "cool" | "assertive", PreferredProtagonistType> = {
  gentle: "gentle",
  cheerful: "bright",
  cool: "cool",
  assertive: "dom",
};

const awkwardRelationshipType = {
  gentle: "love",
  cheerful: "love",
  cool: "submission",
  assertive: "desire",
} as const;

function hasFlexibleSpeechProfile(characterId: string) {
  const profile = characterCatalog[characterId]?.speechProfileId ?? "";
  return ["timid-", "energetic-", "sensual-"].some((prefix) => profile.startsWith(prefix));
}

export function resolveAvoidanceReason(state: GameState, characterId: string): AvoidanceReason {
  const relationship = state.characters[characterId]?.relationship;
  if (relationship?.awkwardWithProtagonist) return "awkward";
  if (relationship?.resentsProtagonist) return "resentment";
  return "harassment";
}

function renderCharacterLines(lines: readonly string[], state: GameState, characterId: string) {
  const protagonist = state.protagonist.name || DEFAULT_PROTAGONIST_NAME;
  const timeGreeting = resolveCharacterTimeGreeting(state, characterId);
  return lines.map((line) => line
    .replaceAll("{{protagonist}}", protagonist)
    .replaceAll("{{timeGreeting}}", timeGreeting));
}

function characterAvoidancePage(
  state: GameState,
  characterId: string,
  reason: AvoidanceReason,
  sleeping: boolean,
): EventPage {
  const contact = getCharacterDialogue(characterId, "ContactDialogue");
  const greeting = getCharacterDialogue(characterId, "GreetingDialogue");
  const sourceLines = contact?.avoiding?.[reason]?.[sleeping ? "sleeping" : "awake"];
  if (!contact || !greeting?.createPage || !sourceLines) {
    throw new Error(`Missing verified CE116 avoidance dialogue: ${characterId}/${reason}`);
  }
  const expression = reason === "resentment" ? 3 : 2;
  const page = greeting.createPage(renderCharacterLines(sourceLines, state, characterId), expression);
  return withDeveloperTextSources(page, [
    characterDialogueSource(
      { characterId, exportName: "ContactDialogue" },
      contact,
      sourceLines,
      `CE116・${reason}・${sleeping ? "睡眠中" : "通常"}`,
    ),
  ]);
}

function commonAvoidancePage(
  state: GameState,
  characterId: string,
  sourceLines: readonly string[],
  label: string,
): EventPage {
  const target = characterCatalog[characterId]?.name ?? characterId;
  const protagonist = state.protagonist.name || DEFAULT_PROTAGONIST_NAME;
  const rendered = sourceLines.map((line) => line
    .replaceAll("{{target}}", target)
    .replaceAll("{{protagonist}}", protagonist));
  return withDeveloperTextSources(narrationPage(rendered), [
    commonDialogueSource(
      CommonContactDialogue.developerTextOwner,
      CommonContactDialogue,
      sourceLines,
      label,
    ),
  ]);
}

function preparationEffects(characterId: string, reason: AvoidanceReason, sleeping: boolean): EventEffect[] {
  return [
    ...["conversationWitnessMemory", "dateWitnessMemory", "intimacyWitnessMemory", "specialDateWitnessMemory", "specialIntimacyWitnessMemory"]
      .map((key): EventEffect => ({ type: "setCharacterEventProgress", characterId, key, value: false })),
    {
      type: "normalizeCharacterMood",
      characterId,
      preserve: reason === "awkward" ? ["sad"] : [],
      fallback: reason === "awkward" ? "normal" : "displeased",
    },
    ...(sleeping
      ? [{ type: "adjustRelationship" as const, characterId, stat: "affection" as const, delta: -3 }]
      : []),
  ];
}

function harassmentScore(
  state: GameState,
  characterId: string,
  style: "prostrate" | "sincere" | "casual",
  sleeping: boolean,
) {
  const character = state.characters[characterId];
  let score = style === "prostrate" ? 50 : style === "sincere" ? 40 : 20;
  if (style === "prostrate") {
    if (character.kinkType === "S") score += 10;
    if (character.kinkType === "M") score -= 15;
  }
  if (style === "casual" && character.kinkType === "S") score -= 15;
  if (sleeping) score -= 30;
  score += character.parameters.affection / 2;
  const currentType = resolveProtagonistPersonalityType(state);
  if (currentType === character.preferredProtagonistType) score += 15;
  else if (currentType === dislikedType[character.preferredProtagonistType]) score -= 10;
  if (hasFlexibleSpeechProfile(characterId)) score += 10;
  return score;
}

function harassmentOutcomeNodeId(
  state: GameState,
  characterId: string,
  style: "prostrate" | "sincere" | "casual",
  sleeping: boolean,
) {
  const score = harassmentScore(state, characterId, style, sleeping);
  if (score >= 1 + Math.floor(Math.random() * 100)) return "avoidance-harassment-success";
  const affectionDelta = score <= 30 ? -4 : score <= 50 ? -2 : 0;
  return `avoidance-harassment-failure-${Math.abs(affectionDelta)}`;
}

function atmosphereBonus(atmosphere: Atmosphere) {
  if (atmosphere === "happy") return 5;
  if (["fear", "sad", "awkward"].includes(atmosphere)) return -10;
  if (["desire", "romantic"].includes(atmosphere)) return 10;
  return 0;
}

function moodPenalty(state: GameState, characterId: string) {
  const mood = state.characters[characterId].mood;
  if (mood === "sad") return -20;
  if (mood === "fear") return -10;
  if (mood === "displeased") return -30;
  return 0;
}

function awkwardOutcomeNodeId(
  state: GameState,
  characterId: string,
  style: "gentle" | "cheerful" | "cool" | "assertive",
  sleeping: boolean,
  resolveCurrentAtmosphere: (state: GameState, sleeping: boolean) => Atmosphere,
) {
  const character = state.characters[characterId];
  const styleType = awkwardStyleType[style];
  let score = 30;
  if (sleeping) score -= 20;
  if (hasFlexibleSpeechProfile(characterId)) score += 10;
  if (character.preferredProtagonistType === styleType) score += 10;
  if (resolveProtagonistPersonalityType(state) === styleType) score += 10;
  if (resolveGreetingRelationshipType(character) === awkwardRelationshipType[style]) score += 10;
  score += atmosphereBonus(resolveCurrentAtmosphere(state, sleeping));
  score += moodPenalty(state, characterId);
  return score >= 1 + Math.floor(Math.random() * 100)
    ? "avoidance-awkward-success"
    : "avoidance-awkward-failure";
}

function harassmentChoice(
  characterId: string,
  style: "prostrate" | "sincere" | "casual",
  sleeping: boolean,
) {
  const choice = avoidanceContactChoices.harassment[style];
  const effects: EventEffect[] = style === "prostrate"
    ? [
        { type: "adjustProtagonistAxis", axis: "activityAxis", delta: 3 },
        { type: "adjustProtagonistAxis", axis: "coldAxis", delta: -5 },
      ]
    : style === "sincere"
      ? [{ type: "adjustProtagonistAxis", axis: "coldAxis", delta: -3 }]
      : [{ type: "adjustProtagonistAxis", axis: "coldAxis", delta: -1 }];
  return {
    ...choice,
    effects,
    resolveNextNodeId: (nextState: GameState) => harassmentOutcomeNodeId(nextState, characterId, style, sleeping),
  };
}

function awkwardChoice(
  characterId: string,
  style: "gentle" | "cheerful" | "cool" | "assertive",
  sleeping: boolean,
  resolveCurrentAtmosphere: (state: GameState, sleeping: boolean) => Atmosphere,
) {
  const approachId: ContactApproachId = style;
  return {
    ...avoidanceContactChoices.awkward[style],
    effects: contactApproachAxisEffects(approachId),
    resolveNextNodeId: (nextState: GameState) =>
      awkwardOutcomeNodeId(nextState, characterId, style, sleeping, resolveCurrentAtmosphere),
  };
}

export function avoidanceStartNodeId(state: GameState, characterId: string, sleeping: boolean) {
  return `avoidance-${resolveAvoidanceReason(state, characterId)}-${sleeping ? "sleeping" : "awake"}`;
}

export function createAvoidanceFlowNodes(
  characterId: string,
  state: GameState,
  resolveCurrentAtmosphere: (state: GameState, sleeping: boolean) => Atmosphere,
): Record<string, EventNode> {
  const nodes: Record<string, EventNode> = {};
  const promptLines = {
    harassment: CommonContactDialogue.avoidance.harassmentPrompt,
    awkward: CommonContactDialogue.avoidance.awkwardPrompt,
    resentment: CommonContactDialogue.avoidance.resentmentPrompt,
  } as const;

  for (const reason of ["harassment", "awkward", "resentment"] as const) {
    for (const sleeping of [false, true]) {
      const suffix = sleeping ? "sleeping" : "awake";
      const characterNodeId = `avoidance-${reason}-${suffix}`;
      const promptNodeId = `avoidance-${reason}-prompt-${suffix}`;
      nodes[characterNodeId] = {
        id: characterNodeId,
        pages: [characterAvoidancePage(state, characterId, reason, sleeping)],
        onEnterEffects: preparationEffects(characterId, reason, sleeping),
        nextNodeId: promptNodeId,
      };
      const commonPage = commonAvoidancePage(state, characterId, promptLines[reason], `CE115・${reason}・説明`);
      if (reason === "harassment") {
        nodes[promptNodeId] = {
          id: promptNodeId,
          pages: [commonPage],
          choices: [
            harassmentChoice(characterId, "prostrate", sleeping),
            harassmentChoice(characterId, "sincere", sleeping),
            harassmentChoice(characterId, "casual", sleeping),
            avoidanceContactChoices.harassment.force,
            { ...avoidanceContactChoices.harassment.eraseMemory,
              disabled: characterMagicUnavailableReason(state, { magicId: "eraseMemory", characterId, memoryReason: "harassment" }) !== null,
              effects: [{ type: "castCharacterMagic", magicId: "eraseMemory", characterId, memoryReason: "harassment" }],
              nextNodeId: "memory-harassment" },
            { ...avoidanceContactChoices.harassment.leave, endReason: "declined" },
          ],
        };
      } else if (reason === "awkward") {
        nodes[promptNodeId] = {
          id: promptNodeId,
          pages: [commonPage],
          choices: [
            awkwardChoice(characterId, "gentle", sleeping, resolveCurrentAtmosphere),
            awkwardChoice(characterId, "cheerful", sleeping, resolveCurrentAtmosphere),
            awkwardChoice(characterId, "cool", sleeping, resolveCurrentAtmosphere),
            awkwardChoice(characterId, "assertive", sleeping, resolveCurrentAtmosphere),
            { ...avoidanceContactChoices.awkward.leave, endReason: "declined" },
          ],
        };
      } else {
        nodes[promptNodeId] = {
          id: promptNodeId,
          pages: [commonPage],
          onEnterEffects: [{ type: "adjustRelationship", characterId, stat: "affection", delta: -1 }],
          choices: [
            avoidanceContactChoices.resentment.force,
            { ...avoidanceContactChoices.resentment.eraseMemory,
              disabled: characterMagicUnavailableReason(state, { magicId: "eraseMemory", characterId, memoryReason: "resentment" }) !== null,
              effects: [{ type: "castCharacterMagic", magicId: "eraseMemory", characterId, memoryReason: "resentment" }],
              nextNodeId: "memory-resentment" },
            { ...avoidanceContactChoices.resentment.leave, endReason: "declined" },
          ],
        };
      }
    }
  }

  const waitPage = commonAvoidancePage(state, characterId, CommonContactDialogue.avoidance.wait, "CE115・待機表示");
  for (const reason of ["harassment", "resentment"] as const) {
    const id = `memory-${reason}`;
    nodes[id] = { id, atmosphereOverride: "normal", pages: [
      characterMagicPage(state, characterId, `${reason}MemoryReaction`, 0),
      characterMagicPage(state, characterId, `${reason}MemoryResult`),
    ], endReason: "completed" };
  }
  const resultNode = (
    id: string,
    lines: readonly string[],
    effects: EventEffect[],
    endReason: "completed" | "declined",
  ): EventNode => ({
    id,
    pages: [waitPage, commonAvoidancePage(state, characterId, lines, `CE115・${id}・結果`)],
    onEnterEffects: effects,
    endReason,
  });
  const harassmentSuccessEffects: EventEffect[] = [
    { type: "advanceTurns", turns: 1 },
    { type: "setCharacterRelationshipFlag", characterId, flag: "avoidsProtagonist", value: false },
    { type: "setCharacterMood", characterId, mood: "normal" },
  ];
  nodes["avoidance-harassment-success"] = resultNode(
    "avoidance-harassment-success",
    CommonContactDialogue.avoidance.harassmentSuccess,
    harassmentSuccessEffects,
    "completed",
  );
  for (const penalty of [4, 2, 0] as const) {
    nodes[`avoidance-harassment-failure-${penalty}`] = resultNode(
      `avoidance-harassment-failure-${penalty}`,
      CommonContactDialogue.avoidance.harassmentFailure,
      [
        ...(penalty > 0
          ? [{ type: "adjustRelationship" as const, characterId, stat: "affection" as const, delta: -penalty }]
          : []),
        { type: "advanceTurns", turns: 1 },
      ],
      "declined",
    );
  }
  nodes["avoidance-awkward-success"] = resultNode(
    "avoidance-awkward-success",
    CommonContactDialogue.avoidance.awkwardSuccess,
    [
      { type: "advanceTurns", turns: 2 },
      { type: "setCharacterRelationshipFlag", characterId, flag: "avoidsProtagonist", value: false },
      { type: "setCharacterRelationshipFlag", characterId, flag: "awkwardWithProtagonist", value: false },
    ],
    "completed",
  );
  nodes["avoidance-awkward-failure"] = resultNode(
    "avoidance-awkward-failure",
    CommonContactDialogue.avoidance.awkwardFailure,
    [{ type: "advanceTurns", turns: 2 }],
    "declined",
  );
  return nodes;
}

export function createAvoidingContactEvent(
  id: string,
  characterId: string,
  state: GameState,
  resolveCurrentAtmosphere: (state: GameState, sleeping: boolean) => Atmosphere,
): EventDefinition {
  return {
    id,
    priority: 600,
    presentation: "interaction",
    startNodeId: avoidanceStartNodeId(state, characterId, false),
    developerTextSource: { kind: "characterDialogue", characterId, choiceSource: "contactApproaches" },
    nodes: createAvoidanceFlowNodes(characterId, state, resolveCurrentAtmosphere),
  };
}
