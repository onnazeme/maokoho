import { assetUrl } from "../game/assets";
import { locations } from "../game/locations";

export interface SceneDefinition {
  id: string;
  nameKey: string;
  japaneseName: string;
  backgroundImage: string;
}

export const sceneCatalog: Record<string, SceneDefinition> = {
  openingWorld: { id: "openingWorld", nameKey: "scene.openingWorld", japaneseName: "世界観", backgroundImage: assetUrl("assets/opening/world-background.svg") },
  tournament: { id: "tournament", nameKey: "scene.tournament", japaneseName: "次期魔王決定闘技大会", backgroundImage: assetUrl("assets/opening/tournament-background.svg") },
  throneRoom: { id: "throneRoom", nameKey: "scene.throneRoom", japaneseName: "魔王城 謁見の間", backgroundImage: assetUrl("assets/opening/throne-room-background.svg") },
  castleEntrance: { id: "castleEntrance", nameKey: "scene.castleEntrance", japaneseName: "魔王城 エントランス", backgroundImage: assetUrl("assets/opening/castle-entrance-background.svg") },
};

export function getScene(sceneId: string | undefined) {
  const location = sceneId ? locations[sceneId] : undefined;
  if (location && !sceneCatalog[sceneId!]) return {
    id: location.id, nameKey: `location.${location.id}.name`, japaneseName: location.name,
    backgroundImage: location.banner,
  };
  return sceneCatalog[sceneId ?? ""] ?? sceneCatalog.openingWorld;
}
