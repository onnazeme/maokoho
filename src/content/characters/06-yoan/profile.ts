import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "06",
  legacyActorId: 6,
  formalMarker: "Yoan",
  name: "ヨアン",
  ageCategory: "young",
  speechProfileId: "timid-polite",
  firstPersonId: "boku-hiragana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

