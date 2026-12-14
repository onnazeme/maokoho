import { characterCatalog, type AgeCategory } from "./characterCatalog";

interface DateSpotChoiceRestriction {
  readonly eventId: string;
  readonly choiceId: string;
  readonly excludedAgeCategories: readonly AgeCategory[];
}

/** Author-approved exception, 2026-10-01. Other choices remain unchanged.
 * Map022 E12 cmd64[5], Map057 E3 cmd73[5], Map090 E17 cmd28[5].
 * All three formal spot definitions use the stable choice ID high-exposure.
 * No character-specific result text or legacy sexualized child branch is copied.
 */
export const DateSpotChoiceRestrictions: readonly DateSpotChoiceRestriction[] = [
  { eventId: "date-spot-013", choiceId: "high-exposure", excludedAgeCategories: ["shota"] },
  { eventId: "date-spot-026", choiceId: "high-exposure", excludedAgeCategories: ["shota"] },
  { eventId: "date-spot-035", choiceId: "high-exposure", excludedAgeCategories: ["shota"] },
];

/** Shared by visible choices and result resolvers; an unknown target fails closed. */
export function isDateSpotChoiceAvailable(
  eventId: string,
  choiceId: string,
  characterId: string | null | undefined,
): boolean {
  const restriction = DateSpotChoiceRestrictions.find((entry) => entry.eventId === eventId && entry.choiceId === choiceId);
  if (!restriction) return true;
  const profile = characterId ? characterCatalog[characterId] : undefined;
  return !!profile && !restriction.excludedAgeCategories.includes(profile.ageCategory);
}
