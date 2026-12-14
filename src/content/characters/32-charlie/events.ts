import type { EventDefinition } from "../../../game/eventEngine";
import { characterPage } from "../page";
import { CharacterId, CharacterProfile } from "./profile";

export { CharacterId };

/** Voice/visual data only. Sales conditions and all date flow live in common modules.
 * Map017 E1 P1 cmd63–84 (pitch) / cmd87–94 (thanks). */
export const EventDialogue: EventDefinition = {
  id: "charlie-takoyaki-sales",
  priority: 0,
  presentation: "functionalNpc",
  startNodeId: "pitchUnknown",
  developerTextSource: { kind: "characterEvent", characterId: CharacterId, rootKind: "variable", rootName: "EventDialogue" },
  nodes: {
    pitchFriendly: { id: "pitchFriendly", pages: [characterPage(CharacterProfile, ["あっ、いらっしゃい。", "熱々トロトロのたこ焼きはいかが？"], 0)] },
    pitchKnown: { id: "pitchKnown", pages: [characterPage(CharacterProfile, ["あ、いらっしゃい！", "熱々トロトロのたこ焼きはいかが？"], 1)] },
    pitchUnknown: { id: "pitchUnknown", pages: [characterPage(CharacterProfile, ["いらっしゃい！", "熱々トロトロのたこ焼きはいかが？"], 1, "たこ焼き屋")] },
    thanksKnown: { id: "thanksKnown", pages: [characterPage(CharacterProfile, ["まいどあり！"], 1)] },
    thanksUnknown: { id: "thanksUnknown", pages: [characterPage(CharacterProfile, ["まいどあり！"], 1, "たこ焼き屋")] },
  },
};
