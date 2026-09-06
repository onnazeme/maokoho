import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "32",
  legacyActorId: 32,
  formalMarker: "Charlie",
  name: "チャーリー",
  ageCategory: "mature",
  speechProfileId: "energetic-ne",
  firstPersonId: "boku-kanji",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

