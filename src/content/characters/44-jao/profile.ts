import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "44",
  legacyActorId: 44,
  formalMarker: "Jao",
  name: "ジャオ",
  ageCategory: "shota",
  speechProfileId: "strong-polite",
  firstPersonId: "watashi-katakana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: true,
});

export const CharacterId = CharacterProfile.characterId;

