import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "19",
  legacyActorId: 19,
  formalMarker: "Reilo",
  name: "レイロ",
  ageCategory: "adult",
  speechProfileId: "stern-na",
  firstPersonId: "watashi-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

