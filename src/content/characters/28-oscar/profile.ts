import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "28",
  legacyActorId: 28,
  formalMarker: "Oscar",
  name: "オスカー",
  ageCategory: "mature",
  speechProfileId: "sensual-neutral",
  firstPersonId: "ore-kanji",
  initiallyExperienced: true,
  initiallyKnowsProtagonistMagic: false,
});

export const CharacterId = CharacterProfile.characterId;

