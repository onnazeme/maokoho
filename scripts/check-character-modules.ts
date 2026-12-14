import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import {
  CharacterFolders,
  CharacterProfiles,
} from "../src/content/characters/characterProfileManifest.generated";
import { CharacterSchedules } from "../src/content/characters/characterScheduleManifest.generated";
import { CharacterDialogueModules } from "../src/content/characters/characterDialogueManifest.generated";
import { CharacterEventModules } from "../src/content/characters/characterEventManifest.generated";
import { CharacterDialogueKeys } from "../src/content/characters/dialogueContract";
import type { CharacterEventModule } from "../src/content/characters/eventContract";

const root = resolve(import.meta.dirname, "..");
const characterRoot = resolve(root, "src/content/characters");
const expect = (condition: unknown, message: string): asserts condition => {
  if (!condition) throw new Error(message);
};

const folders = readdirSync(characterRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const profileIds = Object.keys(CharacterProfiles).sort();
expect(profileIds.length === 44, `Expected 44 character profiles, received ${profileIds.length}.`);
expect(folders.length === profileIds.length, "Every character folder must have exactly one registered profile.");

for (const characterId of profileIds) {
  const profile = CharacterProfiles[characterId];
  const folderName = CharacterFolders[characterId];
  expect(folderName === `${characterId}-${profile.formalMarker.toLowerCase()}`, `Folder/profile mismatch for ${characterId}.`);
  expect(folders.includes(folderName), `Missing character folder ${folderName}.`);
  expect(CharacterSchedules[characterId]?.characterId === characterId, `Missing CharacterSchedule for ${characterId}.`);
  const scheduleSource = readFileSync(resolve(characterRoot, folderName, "schedule.ts"), "utf8");
  expect(scheduleSource.includes("export const CharacterSchedule"), `${folderName}/schedule.ts must export CharacterSchedule.`);
  expect(!/^export const [a-z][A-Za-z]+Schedule/mu.test(scheduleSource), `${folderName}/schedule.ts contains a role-prefixed schedule export.`);
}

for (const [characterId, dialogueModule] of Object.entries(CharacterDialogueModules)) {
  expect(dialogueModule.CharacterId === characterId, `Dialogue CharacterId mismatch for ${characterId}.`);
  expect(CharacterDialogueKeys.every((key) => dialogueModule[key] !== undefined), `Character ${characterId} is missing a shared DialogueKey.`);
  const source = readFileSync(resolve(characterRoot, CharacterFolders[characterId], "dialogue.ts"), "utf8");
  expect(!/\b(?:mait|keith)Page\b|narrationKeithPage/u.test(source), `Character ${characterId} contains a role-named page helper.`);
  const requiredDepartureReasons = new Set(["otherDestination"]);
  const schedule = CharacterSchedules[characterId];
  const slots = [
    ...Object.values(schedule.base),
    ...(schedule.overrides ?? []).flatMap((override) => Object.values(override.slots)),
  ];
  slots.forEach((slot) => {
    if (slot?.arrivalReason) requiredDepartureReasons.add(slot.arrivalReason);
  });
  const missingDepartureReasons = [...requiredDepartureReasons].filter(
    (reason) => dialogueModule.DepartureDialogue.leaving[reason] === undefined,
  );
  expect(
    missingDepartureReasons.length === 0,
    `Character ${characterId} is missing schedule departure dialogue: ${missingDepartureReasons.join(", ")}.`,
  );
}

for (const [characterId, eventModule] of Object.entries(CharacterEventModules as Readonly<Record<string, CharacterEventModule>>)) {
  expect(eventModule.CharacterId === characterId, `Event CharacterId mismatch for ${characterId}.`);
  if (eventModule.EventDialogue && !eventModule.resolveCharacterEncounterRules && !eventModule.getCharacterEventDefinition && !eventModule.getCharacterEventLayoutCheckEvents) continue;
  expect(typeof eventModule.resolveCharacterEncounterRules === "function", `Character ${characterId} event module lacks the common encounter resolver export.`);
  expect(typeof eventModule.getCharacterEventDefinition === "function", `Character ${characterId} event module lacks the common event lookup export.`);
  expect(typeof eventModule.getCharacterEventLayoutCheckEvents === "function", `Character ${characterId} event module lacks the common layout-check export.`);
}

const registrySource = readFileSync(resolve(characterRoot, "scheduleRegistry.ts"), "utf8");
const encounterSource = readFileSync(resolve(root, "src/game/encounters.ts"), "utf8");
const writerSource = readFileSync(resolve(root, "tools/developer-text-writer.mjs"), "utf8");
expect(!/from "\.\/[0-9]{2}-/u.test(registrySource), "Schedule registry must not import individual characters.");
expect(!/characterId === "(?:03|04)"|03-mait\/events/u.test(encounterSource), "Common encounter routing must not branch on or import a character module directly.");
expect(!/maitPage|keithPage|content\/characters\/03(?:\/|-mait)/u.test(writerSource), "Developer writer must not contain character page or path whitelists.");

console.log(`Character module validation passed for ${profileIds.length} profile/schedule folders, ${Object.keys(CharacterDialogueModules).length} dialogue modules, and ${Object.keys(CharacterEventModules).length} event module(s).`);
