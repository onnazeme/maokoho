import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "29",
  legacyActorId: 29,
  formalMarker: "Pien",
  name: "ピエン",
  ageCategory: "mature",
  speechProfileId: "timid-ne",
  firstPersonId: "boku-hiragana",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

