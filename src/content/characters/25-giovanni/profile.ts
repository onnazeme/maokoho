import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "25",
  legacyActorId: 25,
  formalMarker: "Giovanni",
  name: "ジョバンニ",
  ageCategory: "adult",
  speechProfileId: "sensual-ne",
  firstPersonId: "boku-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

