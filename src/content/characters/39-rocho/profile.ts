import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "39",
  legacyActorId: 39,
  formalMarker: "Rocho",
  name: "ロチョ",
  ageCategory: "young",
  speechProfileId: "timid-ne",
  firstPersonId: "boku-katakana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: true,
});

export const CharacterId = CharacterProfile.characterId;

