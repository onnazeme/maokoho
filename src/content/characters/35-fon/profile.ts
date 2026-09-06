import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "35",
  legacyActorId: 35,
  formalMarker: "Fon",
  name: "フォン",
  ageCategory: "shota",
  speechProfileId: "strong-neutral",
  firstPersonId: "ore-hiragana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

