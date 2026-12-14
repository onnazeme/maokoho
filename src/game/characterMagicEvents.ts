import { CommonContactDialogue } from "../content/commonDialogue";
import { barrierContactChoices, busyContactChoices } from "../content/contactApproaches";
import { characterCatalog } from "./characterCatalog";
import { commonDialogueSource, withDeveloperTextSources } from "./dialogue";
import { characterMagicUnavailableReason, type CharmEntry } from "./characterMagic";
import type { EventChoice, EventDefinition, EventPage } from "./eventEngine";
import type { GameState } from "./state";
import { DEFAULT_PROTAGONIST_NAME } from "../config/gameDefaults";

export function characterMagicPage(state: GameState, characterId: string, key: keyof typeof CommonContactDialogue.magic, expression?: number): EventPage {
  const lines = CommonContactDialogue.magic[key];
  const name = characterCatalog[characterId].name;
  const narration = expression === undefined;
  return withDeveloperTextSources({
    speaker: narration ? "" : name,
    lines: lines.map((line) => [{
      text: line.replaceAll("{{target}}", name).replaceAll("{{protagonist}}", state.protagonist.name || DEFAULT_PROTAGONIST_NAME),
      ...(narration ? { emphasis: "narration" as const } : {}),
    }]),
    ...(narration ? {} : {
      portraitExpression: expression,
      portrait: { kind: "characterExpression" as const, characterId, expression, alt: name },
    }),
  }, [commonDialogueSource(CommonContactDialogue.developerTextOwner, CommonContactDialogue, lines, `魔法：${key}`)]);
}

export function charmContactChoice(state: GameState | undefined, characterId: string, charmEntry: CharmEntry, nextNodeId: string): EventChoice {
  const request = { magicId: "charm" as const, characterId, charmEntry };
  return { ...busyContactChoices.charm, disabled: !state || characterMagicUnavailableReason(state, request) !== null,
    effects: [{ type: "castCharacterMagic", ...request }], nextNodeId };
}

export const rivalBarrierEventId = (characterId: string) => `character-${characterId}-rival-barrier`;

/** CE23 cmd56 / CE59 cmd174: only the current interaction target announces expiry. */
export function charmExpiryPages(before: GameState, after: GameState, characterId: string | null, previousPage?: EventPage): EventPage[] {
  if (!characterId || !before.characters[characterId]?.relationship.charmed || after.characters[characterId]?.relationship.charmed !== false) return [];
  return [{ ...characterMagicPage(after, characterId, "charmExpired"),
    portraitExpression: previousPage?.portraitExpression, portrait: previousPage?.portrait }];
}

/** CE57's first branch applies to every character, before any character-specific entry. */
export function createRivalBarrierEvent(characterId: string, state: GameState): EventDefinition {
  const request = { magicId: "breakRivalBarrier" as const, characterId };
  return {
    id: rivalBarrierEventId(characterId), priority: 1000, presentation: "interaction",
    developerTextSource: { kind: "characterDialogue", characterId, choiceSource: "contactApproaches" },
    resumeCharacterEncounterOnComplete: true, startNodeId: "blocked",
    nodes: { blocked: { id: "blocked",
      pages: [{ ...characterMagicPage(state, characterId, state.characters[characterId].relationship.acquainted ? "barrierKnown" : "barrierUnknown"),
        portrait: { kind: "characterExpression", characterId, expression: 0, alt: characterCatalog[characterId].name } }],
      choices: [
        { ...barrierContactChoices.breakBarrier, disabled: characterMagicUnavailableReason(state, request) !== null,
          effects: [{ type: "castCharacterMagic", ...request }], endReason: "completed" },
        { ...barrierContactChoices.leave, endReason: "declined" },
      ],
    } },
  };
}
