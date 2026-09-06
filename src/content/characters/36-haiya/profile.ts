import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "36",
  legacyActorId: 36,
  formalMarker: "Haiya",
  name: "ハイヤ",
  ageCategory: "mature",
  speechProfileId: "stern-na",
  firstPersonId: "watashi-kanji",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

