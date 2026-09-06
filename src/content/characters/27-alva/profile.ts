import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "27",
  legacyActorId: 27,
  formalMarker: "Alva",
  name: "アルヴァ",
  ageCategory: "mature",
  speechProfileId: "cool-quiet",
  firstPersonId: "watashi-kanji",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

