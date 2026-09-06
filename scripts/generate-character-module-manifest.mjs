import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const characterRoot = resolve(scriptDirectory, "../src/content/characters");
const outputFiles = {
  profile: resolve(characterRoot, "characterProfileManifest.generated.ts"),
  schedule: resolve(characterRoot, "characterScheduleManifest.generated.ts"),
  dialogue: resolve(characterRoot, "characterDialogueManifest.generated.ts"),
  event: resolve(characterRoot, "characterEventManifest.generated.ts"),
};
const folderPattern = /^(\d{2})-([a-z][a-z0-9]*)$/u;

const entries = await readdir(characterRoot, { withFileTypes: true });
const characters = [];
for (const entry of entries) {
  if (!entry.isDirectory()) continue;
  const match = folderPattern.exec(entry.name);
  if (!match) throw new Error(`角色資料夾名稱不符合 ID-英文標記：${entry.name}`);
  const [, characterId, formalMarker] = match;
  const files = await readdir(resolve(characterRoot, entry.name));
  for (const requiredFile of ["profile.ts", "schedule.ts"]) {
    if (!files.includes(requiredFile)) throw new Error(`角色 ${entry.name} 缺少必要檔案：${requiredFile}`);
  }
  characters.push({ folderName: entry.name, characterId, formalMarker, files });
}
characters.sort((left, right) => left.characterId.localeCompare(right.characterId));

const duplicate = (values) => values.find((value, index) => values.indexOf(value) !== index);
const duplicateId = duplicate(characters.map((entry) => entry.characterId));
const duplicateMarker = duplicate(characters.map((entry) => entry.formalMarker));
if (duplicateId) throw new Error(`角色資料夾 ID 重複：${duplicateId}`);
if (duplicateMarker) throw new Error(`角色英文標記重複：${duplicateMarker}`);

const profileImports = characters.map((entry) =>
  `import { CharacterProfile as Profile${entry.characterId} } from "./${entry.folderName}/profile";`,
);
const scheduleImports = characters.map((entry) =>
  `import { CharacterSchedule as Schedule${entry.characterId} } from "./${entry.folderName}/schedule";`,
);
const dialogueCharacters = characters.filter((entry) => entry.files.includes("dialogue.ts"));
const eventCharacters = characters.filter((entry) => entry.files.includes("events.ts"));
const dialogueImports = dialogueCharacters.map((entry) =>
  `import * as Dialogue${entry.characterId} from "./${entry.folderName}/dialogue";`,
);
const eventImports = eventCharacters.map((entry) =>
  `import * as Events${entry.characterId} from "./${entry.folderName}/events";`,
);

const sources = {
  profile: `${profileImports.join("\n")}
import type { CharacterProfileDefinition } from "./profileContract";

// Generated from content/characters/ID-formalMarker/profile.ts. Do not add character data here.
export const CharacterFolders = Object.freeze({
${characters.map((entry) => `  [Profile${entry.characterId}.characterId]: "${entry.folderName}",`).join("\n")}
}) satisfies Readonly<Record<string, string>>;

export const CharacterProfiles = Object.freeze({
${characters.map((entry) => `  [Profile${entry.characterId}.characterId]: Profile${entry.characterId},`).join("\n")}
}) satisfies Readonly<Record<string, CharacterProfileDefinition>>;
`,
  schedule: `${scheduleImports.join("\n")}
import type { CharacterScheduleDefinition } from "../../game/schedule";

// Generated from character schedule modules. Do not add character data here.
export const CharacterSchedules = Object.freeze({
${characters.map((entry) => `  [Schedule${entry.characterId}.characterId]: Schedule${entry.characterId},`).join("\n")}
}) satisfies Readonly<Record<string, CharacterScheduleDefinition>>;
`,
  dialogue: `${dialogueImports.join("\n")}
import type { CharacterDialogueModule } from "./dialogueContract";

// Generated from character dialogue modules. Do not add character data here.
export const CharacterDialogueModules = Object.freeze({
${dialogueCharacters.map((entry) => `  [Dialogue${entry.characterId}.CharacterId]: Dialogue${entry.characterId},`).join("\n")}
}) satisfies Readonly<Record<string, CharacterDialogueModule>>;
`,
  event: `${eventImports.join("\n")}
import type { CharacterEventModule } from "./eventContract";

// Generated from optional character event modules. Do not add character data here.
export const CharacterEventModules = Object.freeze({
${eventCharacters.map((entry) => `  [Events${entry.characterId}.CharacterId]: Events${entry.characterId},`).join("\n")}
}) satisfies Readonly<Record<string, CharacterEventModule>>;
`,
};

for (const [kind, outputFile] of Object.entries(outputFiles)) {
  const source = sources[kind];
  if (process.argv.includes("--check")) {
    const current = await readFile(outputFile, "utf8").catch(() => "");
    if (current !== source) throw new Error(`角色 ${kind} 模組清單已過期，請執行 npm run prepare:character-manifest。`);
  } else {
    await writeFile(outputFile, source, "utf8");
  }
}
