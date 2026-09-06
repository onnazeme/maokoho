import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "42",
  legacyActorId: 42,
  formalMarker: "Coco",
  name: "ココ",
  ageCategory: "shota",
  speechProfileId: "timid-polite",
  firstPersonId: "boku-hiragana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

