import { defineCharacterProfile } from "../profileContract";

export const CharacterProfile = defineCharacterProfile({
  characterId: "03",
  legacyActorId: 3,
  formalMarker: "Mait",
  name: "マイト",
  ageCategory: "young",
  speechProfileId: "energetic-neutral",
  firstPersonId: "boku-kanji",
  initiallyExperienced: false,
  initiallyKnowsProtagonistMagic: false,
  profileLines: [
    "剣術がスキで、騎士団に入るのが目標の、",
    "純朴な元気少男。憧れている男騎士がいる。",
  ],
  legacySources: [
    "data/Actors.json Actor 03",
    "data/CommonEvents.json CE 90／128",
    "data/Map004.json E3／E31～E33",
    "data/Map006.json E15",
    "data/Map102.json E2",
  ],
});

export const CharacterId = CharacterProfile.characterId;

