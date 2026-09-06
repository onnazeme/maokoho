import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "08",
  legacyActorId: 8,
  formalMarker: "Niina",
  name: "ニーナ",
  ageCategory: "adult",
  speechProfileId: "energetic-polite",
  firstPersonId: "boku-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

