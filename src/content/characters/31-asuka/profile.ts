import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "31",
  legacyActorId: 31,
  formalMarker: "Asuka",
  name: "アスカ",
  ageCategory: "shota",
  speechProfileId: "stern-polite",
  firstPersonId: "boku-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

