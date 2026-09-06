import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "26",
  legacyActorId: 26,
  formalMarker: "Retta",
  name: "レッタ",
  ageCategory: "young",
  speechProfileId: "cool-neutral",
  firstPersonId: "boku-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

