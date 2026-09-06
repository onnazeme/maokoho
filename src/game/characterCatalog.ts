import {
  CharacterFolders,
  CharacterProfiles,
} from "../content/characters/characterProfileManifest.generated";
import type { CharacterProfileDefinition } from "../content/characters/profileContract";

export type {
  AgeCategory,
  CharacterProfileDefinition as CharacterDefinition,
  FirstPersonId,
  SpeechProfileId,
} from "../content/characters/profileContract";

export const characterCatalog = CharacterProfiles as Readonly<Record<string, CharacterProfileDefinition>>;
export const characterIds = Object.freeze(Object.keys(characterCatalog).sort());

export function getCharacterFolderName(characterId: string) {
  return CharacterFolders[characterId as keyof typeof CharacterFolders];
}

for (const characterId of characterIds) {
  const profile = characterCatalog[characterId];
  const folderName = getCharacterFolderName(characterId);
  const expectedFolderName = `${profile.characterId}-${profile.formalMarker.toLowerCase()}`;
  if (profile.characterId !== characterId || profile.legacyActorId.toString().padStart(2, "0") !== characterId) {
    throw new Error(`角色 profile ${characterId} 的 ID／legacyActorId 不一致。`);
  }
  if (folderName !== expectedFolderName) {
    throw new Error(`角色 ${characterId} 的資料夾 ${folderName} 與正式英文標記 ${profile.formalMarker} 不一致。`);
  }
}
