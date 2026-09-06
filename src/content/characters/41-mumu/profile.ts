import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "41",
  legacyActorId: 41,
  formalMarker: "Mumu",
  name: "ムム",
  ageCategory: "shota",
  speechProfileId: "cool-neutral",
  firstPersonId: "boku-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

