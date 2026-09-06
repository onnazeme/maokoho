import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "30",
  legacyActorId: 30,
  formalMarker: "Watt",
  name: "ワット",
  ageCategory: "adult",
  speechProfileId: "energetic-neutral",
  firstPersonId: "watashi-katakana",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

