import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "15",
  legacyActorId: 15,
  formalMarker: "Uga",
  name: "ウガ",
  ageCategory: "adult",
  speechProfileId: "cool-neutral",
  firstPersonId: "boku-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

