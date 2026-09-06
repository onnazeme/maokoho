export type AgeCategory = "shota" | "young" | "adult" | "mature";

export type SpeechProfileId =
  | "timid-polite"
  | "timid-ne"
  | "stern-polite"
  | "stern-neutral"
  | "stern-na"
  | "cool-polite"
  | "cool-neutral"
  | "cool-na"
  | "cool-quiet"
  | "sensual-ne"
  | "sensual-neutral"
  | "strong-polite"
  | "strong-ne"
  | "strong-neutral"
  | "strong-na"
  | "energetic-polite"
  | "energetic-ne"
  | "energetic-neutral"
  | "energetic-ssu";

export type FirstPersonId =
  | "boku-kanji"
  | "boku-hiragana"
  | "boku-katakana"
  | "ore-kanji"
  | "ore-hiragana"
  | "ore-katakana"
  | "watashi-kanji"
  | "watashi-hiragana"
  | "watashi-katakana"
  | "own-name";

export interface CharacterProfileDefinition {
  characterId: string;
  legacyActorId: number;
  formalMarker: string;
  name: string;
  ageCategory: AgeCategory;
  speechProfileId: SpeechProfileId;
  firstPersonId: FirstPersonId;
  initiallyExperienced: boolean;
  initiallyKnowsProtagonistMagic: boolean;
  profileLines?: readonly string[];
  legacySources?: readonly string[];
}

export function defineCharacterProfile<const Profile extends CharacterProfileDefinition>(profile: Profile) {
  return profile;
}
