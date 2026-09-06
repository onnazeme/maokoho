import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "16",
  legacyActorId: 16,
  formalMarker: "Funto",
  name: "フント",
  ageCategory: "shota",
  speechProfileId: "energetic-ne",
  firstPersonId: "boku-hiragana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

