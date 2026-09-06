import * as Dialogue03 from "./03-mait/dialogue";
import * as Dialogue04 from "./04-keith/dialogue";
import type { CharacterDialogueModule } from "./dialogueContract";

// Generated from character dialogue modules. Do not add character data here.
export const CharacterDialogueModules = Object.freeze({
  [Dialogue03.CharacterId]: Dialogue03,
  [Dialogue04.CharacterId]: Dialogue04,
}) satisfies Readonly<Record<string, CharacterDialogueModule>>;
