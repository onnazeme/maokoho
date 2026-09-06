import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "46",
  legacyActorId: 46,
  formalMarker: "Gaddis",
  name: "ガディス",
  ageCategory: "adult",
  speechProfileId: "sensual-neutral",
  firstPersonId: "watashi-kanji",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: true,
});

export const CharacterId = CharacterProfile.characterId;

