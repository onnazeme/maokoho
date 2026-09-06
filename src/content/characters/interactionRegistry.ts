import { CharacterDialogueModules } from "./characterDialogueManifest.generated";
import {
  CharacterDialogueKeys,
  type CharacterDialogueKey,
  type CharacterDialogueModule,
} from "./dialogueContract";

export { CharacterDialogueKeys };
export type { CharacterDialogueKey, CharacterDialogueModule };

const DialogueModulesByCharacter = CharacterDialogueModules as Readonly<Record<string, CharacterDialogueModule>>;

/**
 * CE77/V78-style routing: characterId selects the folder/module and the
 * shared DialogueKey selects the same-named export inside that module.
 */
export function getCharacterDialogue<Key extends CharacterDialogueKey>(
  characterId: string,
  dialogueKey: Key,
): CharacterDialogueModule[Key] | undefined {
  return DialogueModulesByCharacter[characterId]?.[dialogueKey];
}

export function getCharacterDialogueModule(characterId: string) {
  return DialogueModulesByCharacter[characterId];
}

export function getAllCharacterDialogueModules() {
  return Object.values(DialogueModulesByCharacter);
}

for (const [registeredCharacterId, dialogueModule] of Object.entries(DialogueModulesByCharacter)) {
  if (dialogueModule.CharacterId !== registeredCharacterId) {
    throw new Error(`角色台詞模組 ${registeredCharacterId} 的 CharacterId 不一致。`);
  }
  for (const dialogueKey of CharacterDialogueKeys) {
    if (dialogueModule[dialogueKey] === undefined) {
      throw new Error(`角色 ${registeredCharacterId} 缺少共通台詞 export：${dialogueKey}`);
    }
  }
}
