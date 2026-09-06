import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "07",
  legacyActorId: 7,
  formalMarker: "Zenel",
  name: "ゼネル",
  ageCategory: "mature",
  speechProfileId: "strong-na",
  firstPersonId: "watashi-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

