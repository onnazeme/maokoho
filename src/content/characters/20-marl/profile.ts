import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "20",
  legacyActorId: 20,
  formalMarker: "Marl",
  name: "マール",
  ageCategory: "young",
  speechProfileId: "strong-neutral",
  firstPersonId: "ore-katakana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

