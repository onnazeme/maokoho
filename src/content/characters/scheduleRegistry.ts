import { CharacterSchedules } from "./characterScheduleManifest.generated";
import { characterIds } from "../../game/characterCatalog";
import type { CharacterScheduleDefinition } from "../../game/schedule";

export const characterScheduleDefinitions = CharacterSchedules as Readonly<Record<string, CharacterScheduleDefinition>>;

for (const [characterId, schedule] of Object.entries(characterScheduleDefinitions)) {
  if (schedule.characterId !== characterId) {
    throw new Error(`角色日程模組 ${characterId} 的 CharacterId 不一致。`);
  }
}

if (Object.keys(characterScheduleDefinitions).sort().join(",") !== [...characterIds].sort().join(",")) {
  throw new Error("角色 profile 與 schedule 模組數量不一致。");
}
