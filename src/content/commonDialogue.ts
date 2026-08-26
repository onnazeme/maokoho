import type { EventPage } from "../game/eventEngine";

export function createBarrierContactBlockedPage(
  targetName: string,
  portrait: EventPage["portrait"],
): EventPage {
  return {
    lines: [
      [{ text: "ルイヴァに張られたバリアで、", emphasis: "narration" }],
      [{ text: `${targetName}に接触できない。`, emphasis: "narration" }],
    ],
    portrait,
  };
}
