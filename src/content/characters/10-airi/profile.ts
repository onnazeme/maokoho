import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "10",
  legacyActorId: 10,
  formalMarker: "Airi",
  name: "アイリ",
  ageCategory: "shota",
  speechProfileId: "strong-ne",
  firstPersonId: "boku-katakana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

