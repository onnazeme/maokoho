import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "12",
  legacyActorId: 12,
  formalMarker: "Chris",
  name: "クリス",
  ageCategory: "young",
  speechProfileId: "energetic-ne",
  firstPersonId: "watashi-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

