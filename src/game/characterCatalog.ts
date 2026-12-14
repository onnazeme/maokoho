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

export function resolveCharacterFirstPerson(characterId: string) {
  const profile = characterCatalog[characterId];
  const firstPersonId = profile?.firstPersonId;
  if (firstPersonId === "boku-hiragana") return "ぼく";
  if (firstPersonId === "boku-katakana") return "ボク";
  if (firstPersonId === "ore-kanji") return "俺";
  if (firstPersonId === "ore-hiragana") return "おれ";
  if (firstPersonId === "ore-katakana") return "オレ";
  if (firstPersonId === "watashi-kanji") return "私";
  if (firstPersonId === "watashi-hiragana") return "わたし";
  if (firstPersonId === "watashi-katakana") return "ワタシ";
  if (firstPersonId === "own-name") return profile?.name ?? "";
  return "僕";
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
