import { getCharacterDialogue } from "../content/characters/interactionRegistry";
import { CommonContactDialogue } from "../content/commonDialogue";
import { dateThirdPersonChoices } from "../content/contactApproaches";
import { characterPage, narrationPage } from "../content/characters/page";
import { characterCatalog, resolveCharacterFirstPerson } from "./characterCatalog";
import { characterDialogueSource, commonDialogueSource, resolveCharacterDialogueVariables, resolveGreetingRelationshipType, withDeveloperTextSources } from "./dialogue";
import type { EventDefinition, EventEffect, EventEngineResult, EventPage } from "./eventEngine";
import { endDateSession, type GameSession } from "./runtime";
import { isCharacterSleeping } from "./sleeping";
import type { GameState } from "./state";

const prefix = "date-third-person:";

/** Shared formal character route: character folders provide original text only. */
export function dateFlowPages(state: GameState, characterId: string, key: string): EventPage[] {
  const dialogue = getCharacterDialogue(characterId, "ConversationDialogue");
  const entries = dialogue?.dateFlow?.[key];
  if (!dialogue || !entries) throw new Error(`Unmigrated date-flow dialogue ${characterId}:${key}; Phase 11 source required.`);
  return entries.map((entry) => {
    const page: EventPage = { ...characterPage(characterCatalog[characterId], entry.lines.map((line) =>
      resolveCharacterDialogueVariables(line, state, characterId).replaceAll("{{firstPerson}}", resolveCharacterFirstPerson(characterId))), entry.expression),
      portraitExpression: entry.expression };
    return withDeveloperTextSources(page, [characterDialogueSource(dialogue.developerTextOwner, dialogue, entry.lines, `約会共通分流 ${key}`)]);
  });
}

function commonPage(state: GameState, characterId: string, key: keyof typeof CommonContactDialogue.dateThirdPerson, expression?: number): EventPage {
  const lines = CommonContactDialogue.dateThirdPerson[key], name = characterCatalog[characterId].name;
  const resolved = lines.map((line) => line.replaceAll("{{protagonist}}",state.protagonist.name).replaceAll("{{target}}",name));
  const page = expression === undefined ? {...narrationPage(resolved),speaker:""} : {...characterPage(characterCatalog[characterId],resolved,expression),portraitExpression:expression};
  return withDeveloperTextSources(page, [commonDialogueSource(CommonContactDialogue.developerTextOwner, CommonContactDialogue, lines)]);
}

/** CE126 cmd22, 31 and 36 start fresh messages without a face graphic. */
function repeatPickupNarration(state: GameState, companionId: string, key: "leaving" | "pause" | "retained"): EventPage {
  return { ...commonPage(state, companionId, key), hidePortrait: true };
}
export function dateThirdPersonCharmPage(state: GameState, characterId: string): EventPage {
  return commonPage(state, characterId, "charmed", 5);
}

export function dateThirdPersonEventId(state: GameState, session: GameSession, targetId: string): string | null {
  const date = session.date;
  if (!date || date.companion.primaryCharacterId === targetId || isCharacterSleeping(state,targetId)) return null;
  const companion = state.characters[date.companion.primaryCharacterId];
  const reaction = companion.relationship.allegiance !== "player" && !companion.relationship.charmed && date.reactedToThirdPersonContact ? "repeat" : date.reactedToThirdPersonContact ? "already" : "first";
  return `${prefix}${companion.characterId}:${targetId}:${reaction}:${date.usedThirdPersonRetention ? "used" : "available"}`;
}

/** CE57 Barrier → CE126. No CE12 acquaintance, CE2 commands or CE59 charge. */
export function getDateThirdPersonEvent(id: string, state: GameState): EventDefinition | null {
  if (!id.startsWith(prefix)) return null;
  const [companionId,targetId,reaction,retention] = id.slice(prefix.length).split(":");
  const target = state.characters[targetId], companion = state.characters[companionId];
  if (!target || !companion || !["repeat","first","already"].includes(reaction)) throw new Error("Invalid third-person event identity.");
  const playerServant = companion.relationship.allegiance === "player";
  const reactionEffects: EventEffect[] = [
    ...(reaction === "first" && !companion.relationship.charmed ? [{type:"adjustRelationship" as const,characterId:companionId,stat:"affection" as const,delta:-4}]:[]),
    {type:"normalizeCharacterMood",characterId:companionId,preserve:["sad","fear","displeased"],fallback:"normal"},
  ];
  let knownKey = "80081";
  if (target.relationship.allegiance === "player") knownKey = {love:"80083",desire:"80084",submission:"80085"}[resolveGreetingRelationshipType(target)];
  else if (target.parameters.affection >= 40) knownKey = "80082";
  // CE126 cmd8–10 sets the target's face and ？？？, with no spoken text.
  const unknown = commonPage(state,targetId,"blank",0);
  unknown.speaker = CommonContactDialogue.dateThirdPerson.unknownSpeaker[0];
  unknown.developerSpeakerSource = commonDialogueSource(CommonContactDialogue.developerTextOwner,CommonContactDialogue,CommonContactDialogue.dateThirdPerson.unknownSpeaker)!;
  const silence = commonPage(state,targetId,"silence",2);
  // Only the selected role requires its original character dialogue. Other roles
  // remain unavailable until their Phase 11 source is supplied.
  const acquainted = target.relationship.acquainted;
  const avoiding = target.relationship.avoidsProtagonist;
  const needsReaction = !acquainted && reaction !== "repeat";
  const event: EventDefinition = {
    id, priority:900, presentation:"interaction", allowCancel:false,
    developerTextSource:{kind:"characterDialogue",characterId:targetId,choiceSource:"contactApproaches"},
    startNodeId: acquainted ? (avoiding ? "silent" : "known") : "unknown",
    nodes:{
      unknown:{id:"unknown",pages:[unknown],choices:[
        {...dateThirdPersonChoices.pickup,effects:[{type:"adjustProtagonistAxis",axis:"activityAxis",delta:2}],nextNodeId:reaction==="repeat"?"leaving":"react"},
        {...dateThirdPersonChoices.cancel,endReason:"cancelled"},
      ]},
      react:{id:"react",pages:needsReaction?dateFlowPages(state,companionId,playerServant?"80071":"8007"):[silence],
        onEnterEffects:reactionEffects,endReason:"completed"},
      leaving:{id:"leaving",pages:[repeatPickupNarration(state,companionId,"leaving")],
        onEnterEffects:[{type:"adjustRelationship",characterId:companionId,stat:"affection",delta:-2}],choices:[
          {...dateThirdPersonChoices.retain,disabled:retention==="used",effects:[
            {type:"adjustProtagonistAxis",axis:"coldAxis",delta:-3},{type:"adjustProtagonistAxis",axis:"activityAxis",delta:1},
            {type:"adjustRelationship",characterId:companionId,stat:"submission",delta:-4},
          ],nextNodeId:"retained"},
          {...dateThirdPersonChoices.leave,effects:[
            {type:"adjustProtagonistAxis",axis:"coldAxis",delta:1},{type:"adjustProtagonistAxis",axis:"activityAxis",delta:-2},
            {type:"adjustRelationship",characterId:companionId,stat:"affection",delta:-4},
            {type:"setCharacterRelationshipFlag",characterId:companionId,flag:"avoidsProtagonist",value:true},
          ],endReason:"completed"},
          {...dateThirdPersonChoices.charm,disabled:state.protagonist.currentMp<50,
            effects:[{type:"castCharacterMagic",magicId:"charm",characterId:companionId,charmEntry:"deferred"}],nextNodeId:"charmed"},
        ]},
      retained:{id:"retained",pages:[repeatPickupNarration(state,companionId,"pause"),repeatPickupNarration(state,companionId,"retained")],endReason:"completed"},
      charmed:{id:"charmed",pages:[dateThirdPersonCharmPage(state,companionId)],endReason:"completed"},
      silent:{id:"silent",pages:[silence],endReason:"completed"},
      known:{id:"known",pages:acquainted&&!avoiding?dateFlowPages(state,targetId,knownKey):[silence],endReason:"completed"},
    },
  };
  return event;
}

/** Only first reaction sets S80; repeat retention sets S82. Leaving skips CE123. */
export function syncDateThirdPersonResult(session: GameSession, eventId: string, previousNodeId: string, result: EventEngineResult): GameSession {
  if (!eventId.startsWith(prefix) || !session.date || result.error) return session;
  if (!result.runtime && previousNodeId === "leaving" && result.endReason === "completed") return endDateSession(session);
  if (result.runtime?.nodeId === "react" && previousNodeId !== "react") return {...session,date:{...session.date,reactedToThirdPersonContact:true}};
  if (result.runtime?.nodeId === "retained") return {...session,date:{...session.date,usedThirdPersonRetention:true}};
  return session;
}
