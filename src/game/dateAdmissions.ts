import data from "../content/dateTalkPositions.json";
import { CommonLocationInteractionCommands } from "../content/commonDialogue";
import { commonSourceChoice } from "./choice";
import type { EventDefinition } from "./eventEngine";
import { dateFlowPages, dateThirdPersonCharmPage } from "./dateThirdPersonFlow";
import { privateApproachLowGuardBonus, resolvePrivateApproachScore } from "./privateInvitations";
import type { GameState, RandomSource } from "./state";
import type { Atmosphere } from "./locations";

interface Admission {id:string;locationId?:string;targetLocationId?:string;kind:string;dialogueKey:string;lowGuardBonus:boolean;forcedTrainingChoice:boolean}
const admissions=data.admissions as readonly Admission[];
export const commonOutdoorDateAdmissionId = "common-outdoor";

function getAdmission(id: string) {
  if (id === commonOutdoorDateAdmissionId) {
    // Web outdoor spots reuse the existing outdoor CE34 → CE156 → 160 gate.
    return { dialogueKey: "8005", lowGuardBonus: true, forcedTrainingChoice: false };
  }
  return admissions.find(admission => admission.id === id);
}

export function dateAdmissionRequired(state:GameState,characterId:string,admissionId:string,random:RandomSource):boolean {
  const guard=getAdmission(admissionId);if(!guard)throw new Error("Missing original admission guard");
  // CE34 → optional CE156 +50 → compare160. No CE119 duty adjustment.
  return resolvePrivateApproachScore(state,characterId,{atHome:false,atmosphere:state.world.atmosphere},random)
    +(guard.lowGuardBonus?privateApproachLowGuardBonus(characterId):0)<160;
}
export function dateWarehouseAdmission(originId: string) {
  return admissions.find(admission => admission.kind === "locationEntry" && admission.locationId === originId);
}

export function isDateOnlyWarehouse(locationId: string) {
  return admissions.some(admission => admission.kind === "locationEntry" && admission.targetLocationId === locationId);
}
export function getDateAdmissionEvent(id:string,state:GameState,atmosphere: Atmosphere = state.world.atmosphere):EventDefinition|null {
  if(!id.startsWith("date-admission:"))return null;
  const [,guardId,characterId]=id.split(":");const guard=getAdmission(guardId);
  if(!guard||!state.characters[characterId])throw new Error("Unknown date admission identity");
  const commands=CommonLocationInteractionCommands.admission;
  const source=(key:keyof typeof commands)=>commonSourceChoice(commands[key],"CommonLocationInteractionCommands",["admission",key,"label"]);
  return {id,priority:0,presentation:"interaction",startNodeId:"refused",allowCancel:true,
    developerTextSource:{kind:"characterDialogue",characterId},
    nodes:{
      refused:{id:"refused",atmosphereOverride:atmosphere,pages:dateFlowPages(state,characterId,guard.dialogueKey),choices:[
        {...source("acknowledge"),endReason:"declined"},
        {...source("charm"),disabled:state.protagonist.currentMp<50||state.characters[characterId].relationship.charmed,
          effects:[{type:"castCharacterMagic",magicId:"charm",characterId,charmEntry:"deferred"}],nextNodeId:"charmed"},
        ...(guard.forcedTrainingChoice?[{...source("force"),disabled:state.characters[characterId].daily.trained,endReason:"declined" as const}]:[]),
      ]},
      charmed: { id: "charmed", atmosphereOverride: atmosphere, pages: [dateThirdPersonCharmPage(state, characterId)], endReason: "completed" },
    }};
}
export const dateAdmissionEventId=(admissionId:string,characterId:string)=>`date-admission:${admissionId}:${characterId}`;
