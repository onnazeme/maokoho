import { characterCatalog } from "./characterCatalog";
import { dateFlowPages } from "./dateThirdPersonFlow";
import { applyDateSpotProtagonistChoice, evaluateDateSpotPreference } from "./dateSpotCommonRules";
import { applyRelationshipDelta, type GameState, type RandomSource } from "./state";
import type { DialoguePageContent } from "./dialogue";

/** CE119 cmd12, independently sourced from the character's speech group. */
const lowGuardCharacterIds = new Set(["03","06","10","12","13","14","16","17","35","40","41","42","43","45"]);
export interface PendingPrivateInvitation {
  characterId: string;
  score: number;
}
export interface PrivateInvitationResolution {
  score: number;
  gameState: GameState;
  pages: DialoguePageContent[];
  pending: PendingPrivateInvitation | null;
  accepted: boolean;
  /** CE2 charges the failed/cancelled leaf once; successful transfer sets S5. */
  finishCommand: boolean;
}

/** Complete CE34 call, including the S23 random consumption CE119 ignores.
 * Character initiative's raw zero is 1; A/D/S raw zero is 101. */
export function resolvePrivateApproach(state: GameState, characterId: string, context: {
  atHome: boolean;
  atmosphere: GameState["world"]["atmosphere"];
}, random: RandomSource) {
  const character = state.characters[characterId];
  if (!character) throw new Error(`Unknown private invitation target ${characterId}`);
  const profile = characterCatalog[characterId];
  const {affection,desire,submission,initiative} = character.parameters;
  let score=affection+desire+2*submission-Math.floor((initiative+1)/5);
  if(context.atmosphere==="happy") score+=5;
  if(["sad","awkward","fear"].includes(context.atmosphere)) score-=10;
  if(context.atmosphere==="romantic") score+=10;
  if(context.atmosphere==="desire") score+=15;
  if(character.mood==="happy") score+=5;
  if(character.mood==="sad") score-=20;
  if(character.mood==="fear") score-=10;
  if(character.mood==="displeased") score-=30;
  if(character.mood==="fluttered") score+=5;
  if(character.mood==="erotic") score+=10;
  if(character.kinkType==="S") score-=5;
  if(character.relationship.allegiance==="rival" && !profile.speechProfileId.startsWith("sensual") && character.kinkType!=="S") score-=20;
  if(character.relationship.charmed || characterId==="13") score=200;
  if(character.relationship.allegiance==="player") score+=200;
  // CE119 only reads the score. CE39 and CE166 also use the resulting S23 value.
  const accepted = score >= 200 || (score >= 160
    ? context.atHome || score >= random.nextIntInclusive(140,199)
    : score >= 100 && context.atHome && score >= random.nextIntInclusive(70,159));
  return { score, accepted };
}

export function resolvePrivateApproachScore(
  ...args: Parameters<typeof resolvePrivateApproach>
): number {
  return resolvePrivateApproach(...args).score;
}

/** CE156 and the identical CE119 cmd12 list, independent of speech groups. */
export function privateApproachLowGuardBonus(characterId:string):number {
  return lowGuardCharacterIds.has(characterId)?50:0;
}

/** CE119 adds duty and low-guard modifiers AFTER the full CE34 call. */
export function resolvePrivateInvitationScore(state:GameState,characterId:string,context:Parameters<typeof resolvePrivateApproachScore>[2]&{onDuty:boolean},random:RandomSource):number {
  let score=resolvePrivateApproachScore(state,characterId,context,random);
  const profile=characterCatalog[characterId];
  if(context.onDuty) {
    score-=20;
    if(profile.speechProfileId.startsWith("stern")) score-=20;
  }
  score+=privateApproachLowGuardBonus(characterId);
  return score;
}

export function beginPrivateInvitation(state: GameState, characterId: string, context: Parameters<typeof resolvePrivateInvitationScore>[2], random: RandomSource): PrivateInvitationResolution {
  const score=resolvePrivateInvitationScore(state,characterId,context,random);
  if(score>=160) return {score,gameState:state,pages:[],pending:null,accepted:true,finishCommand:false};
  return {score,gameState:state,pages:dateFlowPages(state,characterId,score>=100 || lowGuardCharacterIds.has(characterId)?"911":"910"),
    pending:{characterId,score},accepted:false,finishCommand:false};
}

/** CE119 normal persuasion/cancellation only. Forced training stays Phase 8. */
export function resolvePrivateInvitationReply(state: GameState, pending: PendingPrivateInvitation, reply: "persuade" | "cancel"): PrivateInvitationResolution {
  if(reply==="cancel") return {score:pending.score,gameState:state,pages:[],pending:null,accepted:false,finishCommand:true};
  const next=applyDateSpotProtagonistChoice(state,{activityDelta:1});
  const technique=next.protagonist.technique;
  const score=pending.score+(evaluateDateSpotPreference(next,pending.characterId).matches?40:0)
    +Math.floor((technique.p+technique.b+technique.a-300)/4);
  const character=next.characters[pending.characterId];
  if(!character) throw new Error(`Unknown private persuasion target ${pending.characterId}`);
  const accepted=score>=160;
  const gameState={...next,characters:{...next.characters,[pending.characterId]:{...character,parameters:{...character.parameters,
    ...(accepted?{desire:applyRelationshipDelta(character.parameters.desire,1)}:{
      affection:applyRelationshipDelta(character.parameters.affection,-2),submission:applyRelationshipDelta(character.parameters.submission,-1),
    }),
  }}}};
  return {score,gameState,pages:dateFlowPages(gameState,pending.characterId,accepted?"913":"912"),pending:null,accepted,finishCommand:!accepted};
}
