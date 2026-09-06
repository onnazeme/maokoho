import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "23",
  legacyActorId: 23,
  formalMarker: "Dan",
  name: "ダン",
  ageCategory: "adult",
  speechProfileId: "timid-ne",
  firstPersonId: "boku-kanji",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

