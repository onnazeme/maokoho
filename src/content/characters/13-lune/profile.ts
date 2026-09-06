import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "13",
  legacyActorId: 13,
  formalMarker: "Lune",
  name: "リューヌ",
  ageCategory: "adult",
  speechProfileId: "cool-quiet",
  firstPersonId: "boku-katakana",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

