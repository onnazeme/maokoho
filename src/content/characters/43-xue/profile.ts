import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "43",
  legacyActorId: 43,
  formalMarker: "Xue",
  name: "シュエ",
  ageCategory: "shota",
  speechProfileId: "cool-polite",
  firstPersonId: "boku-katakana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

