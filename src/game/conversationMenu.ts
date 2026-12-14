import type { ChoiceDefinition } from "./choice";

export type ConversationCommandLayer = "root" | "approach" | "talk" | "compliment" | "love" | "tease" | "magic" | "invite";

export type ConversationMenuCommand = ChoiceDefinition;

const backConversationCommand: ConversationMenuCommand = { id: "back", label: "戻る" };
const departureFarewellConversationCommand: ConversationMenuCommand = { id: "departure-farewell", label: "別れのあいさつ" };

/** CE118 cmd157; shared choice format and the same writable menu source. */
export const dateInvitationReplyCommands: readonly ConversationMenuCommand[] = [
  { id: "date-invitation-persist", label: "それでもデートに誘う" },
  { id: "date-invitation-acknowledge", label: "了承する" },
];

/** CE119 cmd35. */
export const privateInvitationReplyCommands: readonly ConversationMenuCommand[] = [
  { id: "private-invitation-persuade", label: "なんとか言いくるめてみる" },
  { id: "private-invitation-force", label: "強制調教に切り替える" },
  { id: "private-invitation-cancel", label: "やめる" },
];

export const rootConversationCommands: readonly ConversationMenuCommand[] = [
  { id: "approach", label: "口説く" },
  { id: "invite", label: "誘う" },
  { id: "reveal", label: "正体を明かす", disabled: true },
  { id: "magic", label: "魔力" },
  { id: "end", label: "‐ やめる ‐" },
];

/** CE24/35 cmd458. Entering/backing out of this menu costs no turns. */
export const inviteConversationCommands: readonly ConversationMenuCommand[] = [
  { id: "invite-date", label: "デートに誘う" },
  { id: "invite-private", label: "人目の付かないところへ\n誘う", fitLabel: true },
  backConversationCommand,
];

export const approachConversationCommands: readonly ConversationMenuCommand[] = [
  { id: "talk", label: "おしゃべり" },
  { id: "compliment", label: "褒める" },
  { id: "love", label: "愛を伝える" },
  { id: "tease", label: "イジワル" },
  { id: "approach-undress-hold", label: "調教する" },
  backConversationCommand,
];

export const magicConversationCommands: readonly ConversationMenuCommand[] = [
  { id: "magic-charm", label: "チャームを掛ける\nMP:50" },
  { id: "magic-barrier", label: "バリアを張る\nMP:20" },
  { id: "magic-absorb", label: "こいつを吸収\nMP:10" },
  { id: "magic-eraseExistence", label: "こいつの存在を消す\nMP:5" },
  backConversationCommand,
];

export const complimentConversationCommands: readonly ConversationMenuCommand[] = [
  { id: "compliment-cute", label: "かわいい" },
  { id: "compliment-kind", label: "やさしい" },
  { id: "compliment-cool", label: "かっこいい" },
  { id: "compliment-beautiful", label: "きれい" },
  { id: "compliment-effort", label: "頑張ってるね" },
  backConversationCommand,
];

export const talkConversationCommands: readonly ConversationMenuCommand[] = [
  { id: "talk-place", label: "この場所の話" },
  { id: "talk-trend", label: "流行の話" },
  { id: "talk-hobby", label: "趣味の話" },
  { id: "talk-love", label: "恋愛の話" },
  { id: "talk-erotic", label: "エッチな話" },
  backConversationCommand,
];

export const loveConversationCommands: readonly ConversationMenuCommand[] = [
  { id: "love-hint", label: "曖昧にほのめかす" },
  { id: "love-joking", label: "冗談っぽく軽く言う" },
  { id: "love-pressure", label: "高圧的に言う" },
  { id: "love-straight", label: "ストレートに伝える" },
  { id: "love-passionate", label: "情熱的に伝える" },
  backConversationCommand,
];

export const teaseConversationCommands: readonly ConversationMenuCommand[] = [
  { id: "tease-light", label: "からかう" },
  { id: "tease-scold", label: "罵る" },
  { id: "tease-hurt", label: "痛くする" },
  { id: "tease-eroticCommand", label: "エッチな命令" },
  { id: "tease-humiliatingCommand", label: "屈辱的な命令" },
  backConversationCommand,
];

export const departureConversationCommands: readonly ConversationMenuCommand[] = [
  departureFarewellConversationCommand,
  { id: "departure-retain", label: "引き止める" },
];

export const finalDepartureConversationCommands: readonly ConversationMenuCommand[] = [
  departureFarewellConversationCommand,
  // CE20 Charm is shared.
  { id: "departure-charm", label: "チャーム　MP:50" },
  { id: "departure-force", label: "強制調教に切り替える" },
];

/** CE45 cmd7. */
export const angryDepartureConversationCommands: readonly ConversationMenuCommand[] = [
  { id: "angry-departure-leave", label: "なにもしない" },
  { id: "angry-departure-charm", label: "チャームを掛ける　MP:50" },
  { id: "angry-departure-force", label: "強制調教に切り替える" },
];

export function conversationCommandsForLayer(
  commandLayer: ConversationCommandLayer | undefined,
): readonly ConversationMenuCommand[] {
  switch (commandLayer) {
    case "invite": return inviteConversationCommands;
    case "magic": return magicConversationCommands;
    case "approach": return approachConversationCommands;
    case "talk": return talkConversationCommands;
    case "compliment": return complimentConversationCommands;
    case "love": return loveConversationCommands;
    case "tease": return teaseConversationCommands;
    default: return rootConversationCommands;
  }
}

export function parentConversationLayer(
  commandLayer: ConversationCommandLayer | undefined,
): ConversationCommandLayer {
  if (
    commandLayer === "talk"
    || commandLayer === "compliment"
    || commandLayer === "love"
    || commandLayer === "tease"
  ) {
    return "approach";
  }
  return "root";
}
