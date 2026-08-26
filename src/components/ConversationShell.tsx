import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { CharacterPresence, LocationDefinition } from "../game/locations";
import type { ConversationRuntime } from "../game/runtime";
import type { GameState } from "../game/state";
import { isConversationCommandAvailable, type ConversationCommandId } from "../game/conversation";
import { areDialoguePagesIdentical, type DialoguePageContent as DialoguePage } from "../game/dialogue";
import GameHud from "./GameHud";
import DialoguePageContent from "./DialoguePageContent";
import DialogueLayout from "./DialogueLayout";
import { useI18n } from "../i18n";
import { characterNameEntry, conversationTextEntries, uiLabelEntry } from "../developer-text/entries";
import { useEditableTextEntries } from "../developer-text/registry";

interface ConversationShellProps {
  location: LocationDefinition;
  gameState: GameState;
  day: number;
  time: string;
  mp: number;
  character: CharacterPresence;
  conversation: ConversationRuntime;
  onAdvance: () => void;
  onCommand: (commandId: string) => void;
}

type ConversationMenuCommand = {
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean;
};

const IDENTICAL_PAGE_CLEAR_MS = 50;

function portraitStyle(character: CharacterPresence): CSSProperties {
  return character.portraitImage
    ? {
        backgroundImage: `url(${character.portraitImage})`,
        backgroundPosition: "center",
        backgroundSize: "cover",
      }
    : {};
}

const rootCommands: readonly ConversationMenuCommand[] = [
  { id: "talk", label: "おしゃべり" },
  { id: "approach", label: "アプローチ" },
  { id: "invite", label: "誘う", disabled: true },
  { id: "reveal", label: "正体を明かす", disabled: true },
  { id: "magic", label: "魔力", disabled: true },
  { id: "end", label: "‐ やめる ‐" },
];
const approachCommands: readonly ConversationMenuCommand[] = [
  { id: "compliment", label: "褒める" },
  { id: "touch", label: "触れる" },
  { id: "love", label: "ラブを伝える" },
  { id: "tease", label: "イジワル" },
  { id: "approach-undress-hold", label: "脱がして抱く", disabled: true },
  { id: "back", label: "戻る" },
];
const complimentCommands: readonly ConversationMenuCommand[] = [
  { id: "compliment-cute", label: "かわいい" },
  { id: "compliment-kind", label: "やさしい" },
  { id: "compliment-cool", label: "かっこいい" },
  { id: "compliment-beautiful", label: "きれい" },
  { id: "compliment-effort", label: "頑張ってるね" },
  { id: "back", label: "戻る" },
];
const talkCommands: readonly ConversationMenuCommand[] = [
  { id: "talk-place", label: "この場所の話" },
  { id: "talk-trend", label: "流行の話" },
  { id: "talk-hobby", label: "趣味の話" },
  { id: "talk-love", label: "恋愛の話" },
  { id: "talk-erotic", label: "エッチな話" },
  { id: "back", label: "戻る" },
];
const touchCommands: readonly ConversationMenuCommand[] = [
  { id: "touch-subtle", label: "さりげなく触れる" },
  { id: "touch-gentle", label: "やさしく触れる" },
  { id: "touch-hug", label: "抱きしめる" },
  { id: "touch-kiss", label: "キス" },
  // Phase 6 keeps the legacy command's entrance visible, but its replacement
  // behavior has not been defined yet, so it must not enter a resolver.
  { id: "touch-erotic", label: "いやらしく触れる", disabled: true },
  { id: "back", label: "戻る" },
];
const loveCommands: readonly ConversationMenuCommand[] = [
  { id: "love-hint", label: "曖昧にほのめかす" },
  { id: "love-joking", label: "冗談っぽく軽く言う" },
  { id: "love-pressure", label: "高圧的に言う" },
  { id: "love-straight", label: "ストレートに伝える" },
  { id: "love-passionate", label: "情熱的に伝える" },
  { id: "back", label: "戻る" },
];
const teaseCommands: readonly ConversationMenuCommand[] = [
  { id: "tease-light", label: "からかう" },
  { id: "tease-scold", label: "罵る" },
  { id: "tease-hurt", label: "痛くする" },
  { id: "tease-eroticCommand", label: "エッチな命令" },
  { id: "tease-humiliatingCommand", label: "屈辱的な命令" },
  { id: "back", label: "戻る" },
];

function commandIdForMenuItem(commandId: string): ConversationCommandId | null {
  if (commandId.startsWith("compliment-")) return `compliment:${commandId.slice("compliment-".length)}` as ConversationCommandId;
  if (commandId.startsWith("talk-")) return `talk:${commandId.slice("talk-".length)}` as ConversationCommandId;
  if (commandId.startsWith("touch-")) return `touch:${commandId.slice("touch-".length)}` as ConversationCommandId;
  if (commandId.startsWith("love-")) return `love:${commandId.slice("love-".length)}` as ConversationCommandId;
  if (commandId.startsWith("tease-")) return `tease:${commandId.slice("tease-".length)}` as ConversationCommandId;
  return null;
}

export default function ConversationShell({
  location,
  gameState,
  day,
  time,
  mp,
  character,
  conversation,
  onAdvance,
  onCommand,
}: ConversationShellProps) {
  const { t } = useI18n();
  const page = conversation.pages[conversation.pageIndex];
  const previousPageRef = useRef<DialoguePage | null>(null);
  const [temporarilyClearMessage, setTemporarilyClearMessage] = useState(false);
  useLayoutEffect(() => {
    const previousPage = previousPageRef.current;
    previousPageRef.current = page;
    if (!areDialoguePagesIdentical(previousPage, page)) {
      setTemporarilyClearMessage(false);
      return;
    }
    setTemporarilyClearMessage(true);
    const timeoutId = window.setTimeout(() => setTemporarilyClearMessage(false), IDENTICAL_PAGE_CLEAR_MS);
    return () => window.clearTimeout(timeoutId);
  }, [conversation.pages, conversation.pageIndex, page]);
  const commands = conversation.commandLayer === "compliment" ? complimentCommands : conversation.commandLayer === "talk" ? talkCommands : conversation.commandLayer === "approach" ? approachCommands : conversation.commandLayer === "touch" ? touchCommands : conversation.commandLayer === "love" ? loveCommands : conversation.commandLayer === "tease" ? teaseCommands : rootCommands;
  const runtimeCharacter = gameState.characters[character.id];
  const loveCount = runtimeCharacter
    ? (["hint", "joking", "pressure", "straight", "passionate"] as const).reduce((sum, id) => sum + (runtimeCharacter.daily.commandCounts[`love:${id}`] ?? 0), 0)
    : 0;
  const editableEntries = useMemo(() => [
    characterNameEntry(character.id, character.name),
    ...conversationTextEntries(character.id, conversation.pages, gameState.protagonist.name),
    ...(conversation.commandReady ? commands.map((command) =>
      uiLabelEntry("conversation", `conversation.${command.id}`, command.label, `會話指令：${command.id}`),
    ) : []),
  ], [character.id, character.name, conversation.pages, conversation.commandReady, gameState.protagonist.name]);
  useEditableTextEntries("conversation", editableEntries);
  return (
    <>
      <GameHud location={location} gameState={gameState} day={day} time={time} mp={mp} />
      <DialogueLayout
        className="conversation-dialogue"
        ariaLabel={t("conversation.screen", "会話")}
        onAdvance={onAdvance}
        advanceDisabled={conversation.commandReady}
        portrait={
          <span
            className={`dialogue-portrait-face ${character.portraitImage ? "has-image" : ""}`}
            style={portraitStyle(character)}
            aria-hidden="true"
          >
            {!character.portraitImage && character.portraitLabel}
          </span>
        }
        speaker={
          page.speaker === "" ? "" : <>{t(`character.${character.id}.name`, character.name)}</>
        }
        message={
          temporarilyClearMessage ? null : (
            <DialoguePageContent
              lines={page.lines}
              renderRun={(run, _lineIndex, runIndex) => (
                <span
                  className={run.emphasis === "redBold" ? "event-text-red-bold" : run.emphasis === "narration" ? "event-text-narration" : undefined}
                  style={run.scale ? { fontSize: `${run.scale}em` } : undefined}
                  key={runIndex}
                >
                  {run.text}
                </span>
              )}
            />
          )
        }
        choices={conversation.commandReady ? (
          <div className="dialogue-choice-grid">
            {commands.map((command) => {
              const stableCommandId = commandIdForMenuItem(command.id);
              const disabled = command.disabled === true
                || (command.id === "love" && loveCount >= 3)
                || (stableCommandId !== null && runtimeCharacter !== undefined && !isConversationCommandAvailable(runtimeCharacter, stableCommandId))
                // CE24 V28=112: player cannot select the same love expression consecutively.
                || (stableCommandId?.startsWith("love:") === true && conversation.previousCommandId === stableCommandId);
              return (
              <button key={command.id} onClick={() => onCommand(command.id)} disabled={disabled}>
                {t(`conversation.${command.id}`, command.label)}
              </button>
              );
            })}
          </div>
        ) : undefined}
      />
    </>
  );
}
