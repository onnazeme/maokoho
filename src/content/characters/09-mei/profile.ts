import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "09",
  legacyActorId: 9,
  formalMarker: "Mei",
  name: "メイ",
  ageCategory: "young",
  speechProfileId: "energetic-ssu",
  firstPersonId: "own-name",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

