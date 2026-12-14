import { characterCatalog } from "./characterCatalog";

/** CE1 (Actor 3–46): the initial name each character uses for the protagonist. */
export function defaultProtagonistAddress(characterId: string, protagonistName: string): string {
  const profile = characterCatalog[characterId];
  if (!profile) throw new Error(`Unknown character: ${characterId}`);

  const actorId = profile.legacyActorId;
  if (actorId === 16 || actorId === 40) return "おねえちゃん";
  if (actorId === 35 || actorId === 42) return "おねえさん";
  if (actorId === 9) return `${protagonistName}様`;
  if (actorId === 44) return `${protagonistName}先生`;
  if ([19, 33, 46].includes(actorId)) return `${protagonistName}くん`;
  if (actorId === 30) return `${protagonistName}さん`;
  if (actorId === 5) return protagonistName;

  const speech = profile.speechProfileId;
  if (speech.endsWith("-polite") || speech.endsWith("-ssu")) return `${protagonistName}さん`;
  if (profile.ageCategory === "shota" || profile.ageCategory === "young" || speech.startsWith("timid-")) {
    return `${protagonistName}さん`;
  }
  if (speech.endsWith("-ne")) return `${protagonistName}くん`;
  return protagonistName;
}
