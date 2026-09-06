import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "22",
  legacyActorId: 22,
  formalMarker: "Ethan",
  name: "イーサン",
  ageCategory: "mature",
  speechProfileId: "cool-na",
  firstPersonId: "watashi-kanji",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

