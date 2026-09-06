import type { EventPage } from "../game/eventEngine";

export const CommonContactDialogue = {
  developerTextOwner: { exportName: "CommonContactDialogue" },
  avoidance: {
    harassmentPrompt: [
      "{{target}}はこの間のことでおこっていて、",
      "話に応じる気がまったく無いようだ。",
    ],
    awkwardPrompt: ["{{target}}は{{protagonist}}に会うのが", "気まずいようだ。"],
    resentmentPrompt: ["{{target}}は目におこりと", "恐怖を浮かべている。"],
    wait: ["・", "・", "・", "・"],
    harassmentSuccess: ["なんとか許してもらえたようだ。"],
    harassmentFailure: ["まだおこっているようだ。"],
    awkwardSuccess: ["しばらく話したら", "気まずい雰囲気が薄らいでいった。"],
    awkwardFailure: ["しばらく話したが、", "まだ気まずい雰囲気が漂っている。"],
  },
} as const;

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
