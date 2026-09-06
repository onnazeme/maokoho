import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "05",
  legacyActorId: 5,
  formalMarker: "Kiya",
  name: "キア",
  ageCategory: "young",
  speechProfileId: "strong-na",
  firstPersonId: "ore-hiragana",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

