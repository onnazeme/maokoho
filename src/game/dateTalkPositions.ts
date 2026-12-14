import data from "../content/dateTalkPositions.json";
import { CommonLocationInteractionChoices } from "../content/commonDialogue";
import { commonSourceChoice, type ChoiceDefinition } from "./choice";
import { hasBystanderPresenceAtLocation } from "./bystanders";
import { resolveInteractionAppearanceFlags, resolveInteractionScene, type InteractionPosition } from "./interactionPositions";
import { getWorldPresenceContext, type GameSession } from "./runtime";
import { getWorldClockFromState } from "./time";
import { WorldPresence } from "./worldPresence";
import { clearCharacterMapEntryFlags, type GameState } from "./state";
import { refreshDateWorld } from "./dateWorldRefresh";
import { locations } from "./locations";
import { commonOutdoorDateAdmissionId, dateWarehouseAdmission } from "./dateAdmissions";
import { residenceLocationAt, residenceRoom } from "./residenceRooms";

type Value = string | boolean | number | null | undefined;
type Condition = {kind:"all"|"any";conditions:Condition[]}|{kind:"not";condition:Condition}
  |{kind:"timeBand";bands:string[]}|{kind:"compare";field:string;operator:"eq"|"ne"|"gt"|"ge"|"lt"|"le";value:Value};
interface Operation { when:Condition;output:{kind:string;value:boolean;appearanceId?:string} }
interface Point {
  id:string;locationId?:string;position:{x:number;y:number};contactPosition:{x:number;y:number};returnPosition:{x:number;y:number};deferredPhase:number|null;magicPrompt:boolean;
  useLimit:"unlimited"|"perDate";
  admissionId?:string;
  pages:{priority:number;when:Condition;role:string}[];
  entry:Operation[];beforeConversation:Operation[];afterConversation:Operation[];
}
const points=data.points as unknown as readonly Point[];
const labels=CommonLocationInteractionChoices.dateTalk as Readonly<Record<string,ChoiceDefinition>>;
type Talk = NonNullable<NonNullable<GameSession["date"]>["talkPosition"]>;
interface Inputs {scene:ReturnType<typeof resolveInteractionScene>;flags:Readonly<Record<string,boolean>>;talk:Talk;active:boolean;used:boolean}

function matches(c:Condition,state:GameState,session:GameSession,inputs:Inputs):boolean {
  if(c.kind==="all")return c.conditions.every(c=>matches(c,state,session,inputs));
  if(c.kind==="any")return c.conditions.some(c=>matches(c,state,session,inputs));
  if(c.kind==="not")return !matches(c.condition,state,session,inputs);
  if(c.kind==="timeBand")return c.bands.includes(getWorldClockFromState(state).timeBand);
  if(c.kind!=="compare")throw new Error("Unknown date talk condition");
  const [group,key]=c.field.split(".");let left:Value;
  if(group==="flag")left=inputs.flags[key]??false;
  else if(group==="slot")left=inputs.scene.slots[["first","second","third"].indexOf(key)];
  else if(group==="flow")left=key==="dating"?!!session.date:!!session.privateInteraction;
  else if(group==="talk")left=key==="active"?inputs.active:inputs.talk[key as keyof Talk] as Value;
  else if(group==="point")left=inputs.used;
  else if(group==="world")left=state.world.stayingAtInn;
  else if(group==="scene")left=inputs.scene.ambientBystanders;
  else if(group==="companion"){
    const id=session.date?.companion.primaryCharacterId;
    left=key==="characterId"?id:id?state.characters[id]?.knowledge.knowsProtagonistMagic:false;
  }else throw new Error(`Unknown date talk field ${c.field}`);
  if(c.operator==="eq")return left===c.value;
  if(c.operator==="ne")return left!==c.value;
  if(left===undefined||c.value===undefined)return false;
  const a=left??"00",b=c.value??"00";
  if(c.operator==="gt")return a>b;
  if(c.operator==="ge")return a>=b;
  if(c.operator==="lt")return a<b;
  return a<=b;
}
function inputsFor(state:GameState,session:GameSession,point:Point):Inputs {
  const context=getWorldPresenceContext(session),locationId=residenceLocationAt(point.locationId!, point.position);
  const scene=resolveInteractionScene(state,locationId,context);
  scene.ambientBystanders??=hasBystanderPresenceAtLocation(locationId,state,WorldPresence.refreshAll(state,context));
  return {scene,flags:resolveInteractionAppearanceFlags(state,locationId,context),active:false,
    used:session.date?.usedDateTalkLocationIds.includes(point.id)===true,
    talk:{pointId:point.id,privateSpace:state.world.locationPrivacy==="secluded",atHome:false,secluded:false,stayHere:false,sceneOverlayIds:[],returnPrivacy:state.world.locationPrivacy}};
}

/** Full source page priority, not a blanket S10-only availability check. */
export function resolveDateTalkPositionChoices(state:GameState,session:GameSession):ChoiceDefinition[] {
  if(session.mode!=="date"||!session.date||session.date.talkPosition)return [];
  return points.filter(p=>p.locationId&&residenceLocationAt(p.locationId,p.position)===state.world.locationId&&p.deferredPhase===null).flatMap(point=>{
    const inputs=inputsFor(state,session,point);
    const page=[...point.pages].reverse().find(p=>matches(p.when,state,session,inputs));
    if(page?.role!=="entry")return [];
    const choice=labels[point.id];if(!choice)throw new Error(`Missing writable date talk choice ${point.id}`);
    return [commonSourceChoice(choice,"CommonLocationInteractionChoices",["dateTalk",choice.id,"label"])];
  });
}
export function dateTalkPoint(pointId:string) {const point=points.find(p=>p.id===pointId);if(!point)throw new Error("Unknown date talk point");return point;}
export function dateSeclusionEntry(state: GameState, session: GameSession) {
  const locationId = state.world.locationId;
  if (session.mode !== "date" || !session.date || session.date.talkPosition
    || state.world.locationPrivacy === "secluded" || !locations[locationId]
    || locations[locationId].spaceType === "private") return null;
  const warehouse = dateWarehouseAdmission(locationId);
  if (warehouse?.targetLocationId) {
    return { admissionId: warehouse.id, destinationId: warehouse.targetLocationId };
  }
  const point = resolveDateTalkPositionChoices(state, session).map(choice => dateTalkPoint(choice.id))
    .find(candidate => candidate.magicPrompt && candidate.admissionId);
  return point?.admissionId ? { admissionId: point.admissionId, pointId: point.id } : { admissionId: commonOutdoorDateAdmissionId };
}

/** The portrait is a regular contact and is never subject to a spot's use limit. */
export function directDateTalkInteraction(state: GameState, session: GameSession) {
  if (session.mode !== "date" || !session.date || session.date.talkPosition) return null;
  const companion = session.date.companion;
  const locationId = state.world.locationId;
  const room = residenceRoom(locationId);
  const position = companion.position?.locationId === locationId ? companion.position : room ? {
    id: room.roomId, locationId, position: room.inside, privateSpace: true, atHome: true, roomOwnerCharacterId: room.ownerId,
  } : undefined;
  return {
    ...companion, sourceLocationId: locationId,
    position: position && {
      ...position,
      privateSpace: state.world.locationPrivacy === "secluded" || locations[locationId]?.spaceType === "private",
      isolation: undefined,
    },
  };
}
function applyOperations(operations:readonly Operation[],state:GameState,session:GameSession,inputs:Inputs):GameState {
  let current=state;
  for(const rule of operations){
    if(!matches(rule.when,current,session,inputs))continue;
    const {kind,value,appearanceId}=rule.output;
    if(["privateSpace","atHome","secluded","stayHere"].includes(kind))inputs.talk={...inputs.talk,[kind]:value};
    else if(kind==="active")inputs.active=value;
    else if(kind==="used")inputs.used=value;
    else if(kind==="stayingAtInn")current={...current,world:{...current.world,stayingAtInn:value}};
    else if(kind==="sceneOverlay")inputs.talk={...inputs.talk,sceneOverlayIds:value?[...inputs.talk.sceneOverlayIds,appearanceId!]:inputs.talk.sceneOverlayIds.filter(id=>id!==appearanceId)};
    // S9 refresh is applied by the shared return lifecycle; cancellation and
    // party sprite restoration are runtime concerns, never permanent state.
    else if(!["refreshMap","conversationCancelled","restoreCompanion"].includes(kind))throw new Error(`Unknown date talk operation ${kind}`);
  }
  return current;
}
export function beginDateTalkPosition(state:GameState,session:GameSession,pointId:string):{gameState:GameState;session:GameSession} {
  if(session.mode!=="date"||!session.date||!resolveDateTalkPositionChoices(state,session).some(c=>c.id===pointId))throw new Error("Date talk position is unavailable");
  const point=points.find(p=>p.id===pointId)!;const inputs=inputsFor(state,session,point);
  let gameState=applyOperations(point.entry,state,session,inputs);
  gameState=applyOperations(point.beforeConversation,gameState,session,inputs);
  const locationId=state.world.locationId;
  const room=residenceRoom(locationId);
  const position:InteractionPosition={id:point.id,locationId,position:{...point.contactPosition},privateSpace:inputs.talk.privateSpace,atHome:inputs.talk.atHome,
    ...(room ? { roomOwnerCharacterId: room.ownerId } : {}),
    ...(inputs.talk.secluded ? { isolation: "secluded" as const } : {})};
  const interaction={...session.date.companion,sourceLocationId:locationId,position};
  return {gameState:{...gameState,world:{...gameState.world,locationPrivacy:position.privateSpace?"secluded":"public"}},
    session:{...session,interaction,date:{...session.date,companion:interaction,talkPosition:inputs.talk}}};
}

export function beginDateSecludedTalk(state: GameState, session: GameSession, pointId: string | undefined, returnState: GameState, returnPosition?: InteractionPosition) {
  if (!pointId) {
    if (session.mode !== "date" || !session.date || dateSeclusionEntry(state, session)?.admissionId !== commonOutdoorDateAdmissionId)
      throw new Error("Common outdoor seclusion is unavailable");
    const locationId = state.world.locationId;
    const position: InteractionPosition = {
      id: `date-seclusion:${locationId}`, locationId, position: returnPosition?.position ?? { x: 0, y: 0 },
      privateSpace: true, atHome: false, isolation: "secluded",
    };
    const companion = { ...session.date.companion, sourceLocationId: locationId, position };
    return {
      gameState: { ...state, world: { ...state.world, locationPrivacy: "secluded" as const } },
      session: { ...session, interaction: companion, date: { ...session.date, companion, talkPosition: {
        privateSpace: true, atHome: false, secluded: true, stayHere: false, sceneOverlayIds: [],
        returnLocationId: locationId, returnPrivacy: returnState.world.locationPrivacy, returnPosition,
      } } },
    };
  }
  const started = beginDateTalkPosition(state, session, pointId);
  if (started.session.mode !== "date" || !started.session.date?.talkPosition || !started.session.interaction.position)
    throw new Error("Expected a sourced secluded conversation");
  const warehouse = state.world.locationId !== returnState.world.locationId;
  const position: InteractionPosition = {
    ...started.session.interaction.position,
    privateSpace: true,
    isolation: warehouse ? "room" : "secluded",
  };
  const companion = { ...started.session.date.companion, position };
  return {
    gameState: { ...started.gameState, world: { ...started.gameState.world, locationPrivacy: "secluded" as const } },
    session: { ...started.session, interaction: companion, date: { ...started.session.date, companion,
      talkPosition: { ...started.session.date.talkPosition, privateSpace: true,
        returnLocationId: returnState.world.locationId, returnPrivacy: returnState.world.locationPrivacy, returnPosition },
    } },
  };
}
/** Runs once on every return; S53 clears only where the original wrapper does. */
export function finishDateTalkPosition(state:GameState,session:GameSession, refresh = true):{gameState:GameState;session:GameSession} {
  const talk=session.date?.talkPosition;if(!talk||!session.date)return {gameState:state,session};
  const point = talk.pointId ? dateTalkPoint(talk.pointId) : undefined;
  const inputs = point ? {...inputsFor(state,session,point),talk,active:true} : undefined;
  const next = point && inputs ? applyOperations(point.afterConversation,state,session,inputs) : state;
  const locationId = talk.returnLocationId ?? next.world.locationId;
  const room=residenceRoom(locationId);
  const position = talk.returnLocationId || !point || !inputs ? talk.returnPosition : {id:point.id,locationId,position:{...point.returnPosition},privateSpace:talk.returnPrivacy==="secluded"||!!room,atHome:inputs.talk.atHome,roomOwnerCharacterId:room?.ownerId};
  const companion={...session.date.companion,sourceLocationId:locationId,position};
  const date={...session.date,companion,talkPosition:undefined,
    usedDateTalkLocationIds:inputs?.used&&point?.useLimit==="perDate"?[...new Set([...session.date.usedDateTalkLocationIds,point.id])]:session.date.usedDateTalkLocationIds};
  const completed={gameState:clearCharacterMapEntryFlags({...next,world:{...next.world,locationId,locationPrivacy:talk.returnPrivacy}}),
    session:{...session,...(session.mode==="date"?{interaction:companion}:{}),date}};
  return refresh?refreshDateWorld(completed.gameState,completed.session):completed;
}
