import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "18",
  legacyActorId: 18,
  formalMarker: "Mira",
  name: "ミラ",
  ageCategory: "young",
  speechProfileId: "sensual-ne",
  firstPersonId: "boku-katakana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

