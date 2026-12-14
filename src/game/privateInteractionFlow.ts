import { clearCharacterMapEntryFlags, type GameState } from "./state";
import { createPrivateInteractionSession, endPrivateInteractionSession, getWorldPresenceContext, type GameSession } from "./runtime";
import { resolveInteractionAppearanceFlags, type InteractionPosition } from "./interactionPositions";
import { resolvePrivateInteractionDestination } from "./privateInteractionRoutes";
import { residenceHomeId, residenceLocationAt, residenceRoom } from "./residenceRooms";

/** CE119 successful S5 transfer → sourced wrapper → CE129 normal context.
 * Caller displays key913, when present, BEFORE this operation. No CE59 here. */
export function startPrivateInteraction(state: GameState, session: GameSession, entryScore: number): {gameState:GameState;session:GameSession} {
  if(session.mode!=="conversation" || session.date || session.privateInteraction) throw new Error("Private transfer requires an unescorted conversation.");
  const original=session.interaction;
  const sourceLocationId=original.sourceLocationId;
  const destination=resolvePrivateInteractionDestination(residenceHomeId(sourceLocationId),original.primaryCharacterId,
    resolveInteractionAppearanceFlags(state,sourceLocationId,getWorldPresenceContext(session)));
  if(!destination) throw new Error(`No original private interaction wrapper ${sourceLocationId}`);
  // Blank legacy containers are event subscenes, never exploration locations.
  const locationId=destination.locationId ? residenceLocationAt(destination.locationId, destination.position) : sourceLocationId;
  const roomOwnerCharacterId = residenceRoom(locationId)?.ownerId ?? destination.roomOwnerCharacterId;
  const position:InteractionPosition={id:destination.sceneId,locationId,position:{...destination.position},privateSpace:true,atHome:destination.atHome,
    isolation: locationId === sourceLocationId && !roomOwnerCharacterId ? "secluded" : "room",
    ...(roomOwnerCharacterId?{roomOwnerCharacterId}:{}),
  };
  const interaction={...original,sourceLocationId:locationId,position,secondaryCharacterIds:[]};
  const privateSession=createPrivateInteractionSession(interaction,destination.sceneId,sourceLocationId,{
    sourceLocationId,returnPosition:original.position,returnPrivacy:state.world.locationPrivacy,
    skipReturn:destination.skipReturn,clearAtHomeAfterReturn:destination.clearAtHomeAfterReturn,
    entryScore,
  });
  // Source transfer clears map-entry latches; S24/S69 live in the captured
  // position and S75/State34/party in runtime, not permanent world privacy.
  const relocated={...state,world:{...state.world,locationId}};
  return {gameState:clearCharacterMapEntryFlags(relocated),session:privateSession};
}

/** CE129 all exits: return only when S67 is OFF, then clear the whole context.
 * No date heat settlement, date ending, forced training or added turn. */
export function finishPrivateInteraction(state:GameState,session:GameSession):{gameState:GameState;session:GameSession} {
  const context=session.privateInteraction;
  if(!context) throw new Error("Private cleanup requires its original context.");
  const gameState=context.skipReturn?state:clearCharacterMapEntryFlags({...state,world:{...state.world,
    locationId:context.returnLocationId,locationPrivacy:context.returnPrivacy ?? state.world.locationPrivacy,
  }});
  return {gameState,session:endPrivateInteractionSession(session)};
}
