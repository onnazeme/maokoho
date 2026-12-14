import sources from "../content/dateTalkPositions.json";
import { resolveInteractionScene } from "./interactionPositions";
import { applyWitnesses } from "./dateWitness";
import { resolveAtmosphere } from "./atmosphere";
import { WorldPresence } from "./worldPresence";
import { getWorldPresenceContext, type GameSession } from "./runtime";
import type { GameState } from "./state";
import { getWorldClock } from "./time";
import { residenceDoorArrival, residenceRoom } from "./residenceRooms";

export function dateWorldRefreshDue(state:GameState,session:GameSession):boolean {
  const turn=session.date?.lastWorldRefreshTurn;
  if(turn===undefined)return false;
  const before=getWorldClock(turn),after=getWorldClock(state.world.totalTurns);
  return before.day!==after.day||before.timeBand!==after.timeBand;
}

/** Temporary scene relocation has a sourced return location even at cutoff. */
export function restoreDateSceneLocation(state:GameState,session:GameSession):{gameState:GameState;session:GameSession} {
  const back=session.date?.sceneReturnLocation;
  if(!back||!session.date)return {gameState:state,session};
  return {gameState:{...state,world:{...state.world,locationId:back.locationId,locationPrivacy:back.privacy}},session:{...session,date:{...session.date,sceneReturnLocation:undefined}}};
}

export function relocateDateRuntime(state: GameState, session: GameSession, originLocationId?: string): GameSession {
  if(!session.date)return session;
  const locationId=state.world.locationId;
  let position=session.date!.companion.position;
  if(originLocationId!==undefined&&originLocationId!==locationId){
    const anchor=sources.arrivals.find(a=>a.originLocationId===originLocationId&&a.locationId===locationId);
    const coordinates = residenceDoorArrival(originLocationId, locationId) ?? anchor?.position;
    const room = residenceRoom(locationId);
    position=coordinates?{id:`arrival:${locationId}`,locationId,position:coordinates,privateSpace:!!room,atHome:!!room,
      roomOwnerCharacterId:room?.ownerId}:undefined;
    const companion={...session.date!.companion,sourceLocationId:locationId,position};
    session={...session,date:{...session.date!,companion},...(session.mode==="date"?{interaction:companion}:{})};
  }
  return session;
}

/** CE151→map setup's actual CE124 boundary→CE152/22. No extra turn. */
export function refreshDateWorld(state: GameState, session: GameSession, originLocationId?: string): {gameState:GameState;session:GameSession} {
  if(!session.date)return {gameState:state,session};
  session=relocateDateRuntime(state,session,originLocationId);
  const locationId=state.world.locationId,position=session.date!.companion.position;
  const context=getWorldPresenceContext(session),companionId=session.date!.companion.primaryCharacterId;
  if(sources.coordinateLocations.includes(locationId)&&position?.locationId!==locationId)throw new Error("Missing sourced date arrival geometry");
  const scene=resolveInteractionScene(state,locationId,context,position,"mapWitness");
  const witnessed=applyWitnesses(state,"date",companionId,scene.slots,scene);
  const presence=WorldPresence.refreshAll(witnessed,context);
  return {gameState:{...witnessed,world:{...witnessed.world,atmosphere:resolveAtmosphere(witnessed,presence,locationId,companionId,[companionId],witnessed.world.atmosphere,scene)}},session:{...session,date:{...session.date!,lastWorldRefreshTurn:state.world.totalTurns}}};
}
