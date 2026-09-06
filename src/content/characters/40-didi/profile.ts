import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "40",
  legacyActorId: 40,
  formalMarker: "Didi",
  name: "ディディ",
  ageCategory: "shota",
  speechProfileId: "energetic-polite",
  firstPersonId: "boku-katakana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

