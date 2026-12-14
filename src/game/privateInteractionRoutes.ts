import data from "../content/privateInteractionRoutes.json";

type Condition = {kind:"all";conditions:Condition[]} | {kind:"not";condition:Condition}
  | {kind:"compare";field:string;operator:"eq";value:string|boolean};
interface Destination {
  kind:"destination";
  sceneId:string;
  locationId?:string;
  roomOwnerCharacterId?:string;
  sceneKind:"privateInteractionScene"|"privateSpot";
  position:{x:number;y:number};
  direction:number;
}
interface Route {
  id:string;
  locationId:string;
  operations:{when:Condition;output:Destination|{kind:"skipReturn"|"atHome";value:boolean}}[];
  clearAtHomeAfterReturn:boolean;
}
const routes=data.routes as unknown as readonly Route[];
export interface PrivateInteractionDestination {
  id:string;
  sceneId:string;
  locationId?:string;
  roomOwnerCharacterId?:string;
  sceneKind:Destination["sceneKind"];
  position:Destination["position"];
  skipReturn:boolean;
  atHome:boolean;
  clearAtHomeAfterReturn:boolean;
}

/** Map-local appearance flags must come from the sourced setup resolver.
 * No map IDs, actor numbers, display labels or source coordinates choose a route. */
export function resolvePrivateInteractionDestination(locationId:string,characterId:string,
  appearanceFlags:Readonly<Record<string,boolean>>={}):PrivateInteractionDestination|null {
  function matches(when:Condition):boolean {
    if(when.kind==="all") return when.conditions.every(matches);
    if(when.kind==="not") return !matches(when.condition);
    if(when.field==="target.characterId") return characterId===when.value;
    if(when.field.startsWith("flag.")) {
      const key=when.field.slice(5);
      if(!(key in appearanceFlags)) throw new Error(`Missing private destination appearance flag ${key}`);
      return appearanceFlags[key]===when.value;
    }
    throw new Error(`Unknown private destination field ${when.field}`);
  }
  const candidates:PrivateInteractionDestination[]=[];
  for(const route of routes.filter(r=>r.locationId===locationId)) {
    let destination:Destination|undefined;
    let skipReturn=false,atHome=false;
    for(const rule of route.operations) {
      if(!matches(rule.when)) continue;
      if(rule.output.kind==="destination") {
        if(destination) throw new Error(`Overlapping private transfer branches ${route.id}`);
        destination=rule.output;
      } else if(rule.output.kind==="skipReturn") skipReturn=rule.output.value;
      else atHome=rule.output.value;
    }
    if(!destination) throw new Error(`No sourced private transfer ${route.id}`);
    candidates.push({id:route.id,sceneId:destination.sceneId,locationId:destination.locationId,
      roomOwnerCharacterId:destination.roomOwnerCharacterId,
      sceneKind:destination.sceneKind,position:{...destination.position},skipReturn,atHome,
      clearAtHomeAfterReturn:route.clearAtHomeAfterReturn});
  }
  if(!candidates.length) return null;
  // Map011 and Map016 are confirmed equivalent wrappers for the merged gate.
  // Compare their complete resolved transfer contracts rather than picking one
  // from array order or hiding a contradictory return policy.
  const signature=({id: _id,...value}:PrivateInteractionDestination)=>JSON.stringify(value);
  if(candidates.some(c=>signature(c)!==signature(candidates[0]))) throw new Error(`Conflicting merged private routes ${locationId}`);
  return candidates[0];
}
