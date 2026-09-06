import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "14",
  legacyActorId: 14,
  formalMarker: "Teno",
  name: "テノ",
  ageCategory: "young",
  speechProfileId: "energetic-polite",
  firstPersonId: "boku-hiragana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

