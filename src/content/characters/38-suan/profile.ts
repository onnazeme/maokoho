import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "38",
  legacyActorId: 38,
  formalMarker: "Suan",
  name: "スアン",
  ageCategory: "young",
  speechProfileId: "stern-polite",
  firstPersonId: "boku-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

