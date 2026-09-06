import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "21",
  legacyActorId: 21,
  formalMarker: "Rylan",
  name: "ライラン",
  ageCategory: "adult",
  speechProfileId: "timid-polite",
  firstPersonId: "boku-kanji",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

