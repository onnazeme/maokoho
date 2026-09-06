import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "11",
  legacyActorId: 11,
  formalMarker: "Zabeth",
  name: "ザベート",
  ageCategory: "mature",
  speechProfileId: "cool-polite",
  firstPersonId: "watashi-kanji",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

