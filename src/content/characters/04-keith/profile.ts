import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "04",
  legacyActorId: 4,
  formalMarker: "Keith",
  name: "キース",
  ageCategory: "adult",
  speechProfileId: "stern-polite",
  firstPersonId: "boku-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

