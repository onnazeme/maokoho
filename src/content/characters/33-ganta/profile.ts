import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "33",
  legacyActorId: 33,
  formalMarker: "Ganta",
  name: "ガンタ",
  ageCategory: "mature",
  speechProfileId: "energetic-neutral",
  firstPersonId: "boku-kanji",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

