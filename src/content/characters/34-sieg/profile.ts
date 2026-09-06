import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "34",
  legacyActorId: 34,
  formalMarker: "Sieg",
  name: "ジーク",
  ageCategory: "young",
  speechProfileId: "strong-polite",
  firstPersonId: "watashi-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

