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

export interface CharacterDefinition {
  characterId: string;
  legacyActorId: number;
  name: string;
  ageCategory: AgeCategory;
  speechProfileId: SpeechProfileId;
  firstPersonId: FirstPersonId;
  initiallyExperienced: boolean;
  initiallyKnowsProtagonistMagic: boolean;
}

type CharacterSourceTuple = readonly [
  legacyActorId: number,
  name: string,
  ageCategory: AgeCategory,
  speechProfileId: SpeechProfileId,
  firstPersonId: FirstPersonId,
];

const CHARACTER_SOURCES: readonly CharacterSourceTuple[] = [
  [3, "マイト", "young", "energetic-neutral", "boku-kanji"],
  [4, "キース", "adult", "stern-polite", "boku-kanji"],
  [5, "キア", "young", "strong-na", "ore-hiragana"],
  [6, "ヨアン", "young", "timid-polite", "boku-hiragana"],
  [7, "ゼネル", "mature", "strong-na", "watashi-kanji"],
  [8, "ニーナ", "adult", "energetic-polite", "boku-kanji"],
  [9, "メイ", "young", "energetic-ssu", "own-name"],
  [10, "アイリ", "shota", "strong-ne", "boku-katakana"],
  [11, "ザベート", "mature", "cool-polite", "watashi-kanji"],
  [12, "クリス", "young", "energetic-ne", "watashi-kanji"],
  [13, "リューヌ", "adult", "cool-quiet", "boku-katakana"],
  [14, "テノ", "young", "energetic-polite", "boku-hiragana"],
  [15, "ウガ", "adult", "cool-neutral", "boku-kanji"],
  [16, "フント", "shota", "energetic-ne", "boku-hiragana"],
  [17, "ミィル", "young", "cool-quiet", "boku-kanji"],
  [18, "ミラ", "young", "sensual-ne", "boku-katakana"],
  [19, "レイロ", "adult", "stern-na", "watashi-kanji"],
  [20, "マール", "young", "strong-neutral", "ore-katakana"],
  [21, "ライラン", "adult", "timid-polite", "boku-kanji"],
  [22, "イーサン", "mature", "cool-na", "watashi-kanji"],
  [23, "ダン", "adult", "timid-ne", "boku-kanji"],
  [24, "イオ", "young", "strong-ne", "ore-katakana"],
  [25, "ジョバンニ", "adult", "sensual-ne", "boku-kanji"],
  [26, "レッタ", "young", "cool-neutral", "boku-kanji"],
  [27, "アルヴァ", "mature", "cool-quiet", "watashi-kanji"],
  [28, "オスカー", "mature", "sensual-neutral", "ore-kanji"],
  [29, "ピエン", "mature", "timid-ne", "boku-hiragana"],
  [30, "ワット", "adult", "energetic-neutral", "watashi-katakana"],
  [31, "アスカ", "shota", "stern-polite", "boku-kanji"],
  [32, "チャーリー", "mature", "energetic-ne", "boku-kanji"],
  [33, "ガンタ", "mature", "energetic-neutral", "boku-kanji"],
  [34, "ジーク", "young", "strong-polite", "watashi-kanji"],
  [35, "フォン", "shota", "strong-neutral", "ore-hiragana"],
  [36, "ハイヤ", "mature", "stern-na", "watashi-kanji"],
  [37, "ユア", "adult", "cool-na", "boku-katakana"],
  [38, "スアン", "young", "stern-polite", "boku-kanji"],
  [39, "ロチョ", "young", "timid-ne", "boku-katakana"],
  [40, "ディディ", "shota", "energetic-polite", "boku-katakana"],
  [41, "ムム", "shota", "cool-neutral", "boku-kanji"],
  [42, "ココ", "shota", "timid-polite", "boku-hiragana"],
  [43, "シュエ", "shota", "cool-polite", "boku-katakana"],
  [44, "ジャオ", "shota", "strong-polite", "watashi-katakana"],
  [45, "ロジー", "adult", "stern-neutral", "ore-katakana"],
  [46, "ガディス", "adult", "sensual-neutral", "watashi-kanji"],
];

const EXPERIENCED_ACTOR_IDS = new Set([
  11, 13, 21, 22, 23, 27, 28, 29, 30, 32, 33, 36, 46,
]);
const KNOWS_MAGIC_ACTOR_IDS = new Set([39, 44, 46]);

export const characterCatalog: Record<string, CharacterDefinition> =
  Object.fromEntries(
    CHARACTER_SOURCES.map(
      ([legacyActorId, name, ageCategory, speechProfileId, firstPersonId]) => {
        const characterId = legacyActorId.toString().padStart(2, "0");
        return [
          characterId,
          {
            characterId,
            legacyActorId,
            name,
            ageCategory,
            speechProfileId,
            firstPersonId,
            initiallyExperienced: EXPERIENCED_ACTOR_IDS.has(legacyActorId),
            initiallyKnowsProtagonistMagic:
              KNOWS_MAGIC_ACTOR_IDS.has(legacyActorId),
          },
        ];
      },
    ),
  );

export const characterIds = Object.freeze(Object.keys(characterCatalog));
