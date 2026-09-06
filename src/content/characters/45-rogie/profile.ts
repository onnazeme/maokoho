import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "45",
  legacyActorId: 45,
  formalMarker: "Rogie",
  name: "ロジー",
  ageCategory: "adult",
  speechProfileId: "stern-neutral",
  firstPersonId: "ore-katakana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

