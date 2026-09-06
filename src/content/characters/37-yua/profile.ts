import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "37",
  legacyActorId: 37,
  formalMarker: "Yua",
  name: "ユア",
  ageCategory: "adult",
  speechProfileId: "cool-na",
  firstPersonId: "boku-katakana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

