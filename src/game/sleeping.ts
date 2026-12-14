import { characterScheduleDefinitions } from "../content/characters/scheduleRegistry";
import { getCharacterDialogue } from "../content/characters/interactionRegistry";
import { sleepContactChoices } from "../content/contactApproaches";
import { charmContactChoice, characterMagicPage } from "./characterMagicEvents";
import { DEFAULT_PROTAGONIST_NAME } from "../config/gameDefaults";
import { resolveCharacterPlacement, resolveEffectiveAllegiance } from "./schedule";
import { getWorldClockFromState } from "./time";
import type { GameState } from "./state";
import type { EventDefinition, EventEffect, EventPage } from "./eventEngine";
import type { Atmosphere } from "./locations";
import { avoidanceStartNodeId, createAvoidanceFlowNodes } from "./avoidance";

/** State31 follows explicit schedule data; a wake refusal does not clear it.
 * The activity flag remains available to non-location systems (e.g. harem).
 */
export function isCharacterSleeping(state: GameState, characterId: string) {
  const character = state.characters[characterId];
  if (!character || character.activity.awakeUntilScheduleRefresh) return false;
  const placement = resolveCharacterPlacement(characterId, characterScheduleDefinitions[characterId], state, getWorldClockFromState(state));
  return (placement?.kind === "location" && placement.sleeping) || character.activity.sleeping;
}

export function sleepContactEventId(characterId: string) {
  return `character-${characterId}-sleep-contact`;
}

/** CE2 9–22 / 93, CE66, then CE2 186–208. No ordinary CE9 greeting here. */
export function createSleepContactEvent(
  characterId: string,
  state: GameState,
  firstContact: EventDefinition,
  resolveCurrentAtmosphere: (state: GameState, sleeping: boolean) => Atmosphere,
): EventDefinition {
  const dialogue = getCharacterDialogue(characterId, "ContactDialogue")!;
  const sleep = dialogue.sleep;
  const greeting = getCharacterDialogue(characterId, "GreetingDialogue");
  if (!sleep || !greeting?.createPage) throw new Error(`Missing verified sleep dialogue: ${characterId}`);
  const character = state.characters[characterId];
  const acceptedPage: EventPage = {
    ...greeting.createPage(sleep.accepted.map((line) => line.replaceAll("{{protagonist}}", state.protagonist.name || DEFAULT_PROTAGONIST_NAME)), 5),
    portraitExpression: 5,
    developerTextSources: [{ kind: "characterDialogue", characterId, exportName: "ContactDialogue", path: ["sleep", "accepted"], lines: sleep.accepted }],
  };
  const talkedEffects: EventEffect[] = [
    { type: "setCharacterDailyFlag", characterId, flag: "talked", value: true },
    { type: "setCharacterDailyFlag", characterId, flag: "talkedInCurrentTimeBand", value: true },
  ];
  const avoidanceNodes = dialogue.avoiding
    ? createAvoidanceFlowNodes(characterId, state, resolveCurrentAtmosphere)
    : {};
  return {
    ...firstContact,
    id: sleepContactEventId(characterId),
    priority: 700,
    startNodeId: "sleeping",
    nodes: {
      ...firstContact.nodes,
      ...avoidanceNodes,
      sleeping: {
        id: "sleeping", pages: [character.relationship.acquainted ? sleep.sleeping : sleep.unknown],
        choices: [
          {
            ...sleepContactChoices.wake, markWokenDuringContact: true,
            effects: character.relationship.acquainted ? [
              { type: "adjustProtagonistAxis", axis: "activityAxis", delta: 2 },
              { type: "advanceTurns", turns: 1 },
              { type: "cancelPendingHaremDeparture", characterId },
            ] : [],
            nextNodeId: "prompt",
            resolveNextNodeId: (afterCost) => {
              const target = afterCost.characters[characterId];
              if (!target.relationship.acquainted) return "prompt";
              if (target.relationship.avoidsProtagonist) {
                if (!dialogue.avoiding) throw new Error(`Missing verified CE115/116 avoidance flow: ${characterId}`);
                return avoidanceStartNodeId(afterCost, characterId, true);
              }
              if (resolveEffectiveAllegiance(afterCost, characterId) === "player") return "wake-servant";
              return target.relationship.charmed ? "wake-accepted" : "wake-refused";
            },
          },
          sleepContactChoices.force,
          { ...sleepContactChoices.leave, endReason: "declined" },
        ],
      },
      "wake-refused": {
        id: "wake-refused", pages: [sleep.refused],
        onEnterEffects: [{ type: "adjustRelationship", characterId, stat: "affection", delta: -4 }],
        choices: [
          { ...sleepContactChoices.apologize, nextNodeId: "apologized" },
          charmContactChoice(state, characterId, "sleep", "wake-charmed"),
          sleepContactChoices.force,
        ],
      },
      apologized: { id: "apologized", pages: [sleep.apologized], endReason: "declined" },
      "wake-charmed": { id: "wake-charmed", pages: [characterMagicPage(state, characterId, "charm", 5)], onEnterEffects: talkedEffects, startConversation: true },
      "wake-accepted": { id: "wake-accepted", pages: [acceptedPage], onEnterEffects: talkedEffects, startConversation: true },
      "wake-servant": {
        id: "wake-servant", pages: [acceptedPage], startConversation: true,
        onEnterEffects: [...talkedEffects, { type: "wakeServantUntilScheduleRefresh", characterId }],
      },
    },
  };
}
