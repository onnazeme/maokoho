import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "17",
  legacyActorId: 17,
  formalMarker: "Miir",
  name: "ミィル",
  ageCategory: "young",
  speechProfileId: "cool-quiet",
  firstPersonId: "boku-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

