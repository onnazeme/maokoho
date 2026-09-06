import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "24",
  legacyActorId: 24,
  formalMarker: "Yio",
  name: "イオ",
  ageCategory: "young",
  speechProfileId: "strong-ne",
  firstPersonId: "ore-katakana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

