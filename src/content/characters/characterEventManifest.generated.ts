import * as Events03 from "./03-mait/events";
import type { CharacterEventModule } from "./eventContract";

// Generated from optional character event modules. Do not add character data here.
export const CharacterEventModules = Object.freeze({
  [Events03.CharacterId]: Events03,
}) satisfies Readonly<Record<string, CharacterEventModule>>;
