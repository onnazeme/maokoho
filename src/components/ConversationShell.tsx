import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { CharacterPresence, LocationDefinition } from "../game/locations";
import type { ConversationRuntime } from "../game/runtime";
import type { GameState } from "../game/state";
import { isConversationCommandAvailable, type ConversationCommandId } from "../game/conversation";
import { areDialoguePagesIdentical, resolveCharacterTimeGreeting, type DialoguePageContent as DialoguePage } from "../game/dialogue";
import GameHud from "./GameHud";
import DialoguePageContent from "./DialoguePageContent";
import DialogueLayout from "./DialogueLayout";
import { useI18n } from "../i18n";
import { assetUrl } from "../game/assets";
import { characterNameEntry, conversationTextEntries, uiLabelEntry } from "../developer-text/entries";
import { useDeveloperTextOverrides } from "../developer-text/registry";
import { liveConversationPage, liveValue } from "../developer-text/live";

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

const portraitNames = ["futuu", "good", "bad", "kowai", "sulk", "shy", "edge", "ecstasy"] as const;

function portraitImageForPage(character: CharacterPresence, expression: number | undefined): string | undefined {
  if (!character.portraitImage || expression === undefined) return character.portraitImage;
  return assetUrl(`assets/characters/${character.id}/portraits/${character.portraitVariant ?? "0"}/${expression}_${portraitNames[expression] ?? "futuu"}.webp`);
}

function portraitStyle(portraitImage: string | undefined): CSSProperties {
  return portraitImage
    ? {
        backgroundImage: `url(${portraitImage})`,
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
const departureCommands: readonly ConversationMenuCommand[] = [
  { id: "departure-farewell", label: "別れのあいさつ" },
  { id: "departure-retain", label: "引き止める" },
];
const finalDepartureCommands: readonly ConversationMenuCommand[] = [
  { id: "departure-farewell", label: "別れのあいさつ" },
  // CE20 keeps these entrances visible. Their action resolvers remain held
  // until the shared charm and forced-training systems are migrated.
  { id: "departure-charm", label: "チャーム　MP:50", disabled: true },
  { id: "departure-force", label: "無理矢理襲う", disabled: true },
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
  const portraitImage = portraitImageForPage(character, page?.portraitExpression);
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
  const runtimeCharacter = gameState.characters[character.id];
  const commands = conversation.departure === "offer"
    ? departureCommands
    : conversation.departure === "finalChoice"
      ? finalDepartureCommands.filter((command) =>
          command.id !== "departure-force"
          || (gameState.world.locationPrivacy === "secluded" && runtimeCharacter?.daily.trained === false))
      : conversation.commandLayer === "compliment" ? complimentCommands : conversation.commandLayer === "talk" ? talkCommands : conversation.commandLayer === "approach" ? approachCommands : conversation.commandLayer === "touch" ? touchCommands : conversation.commandLayer === "love" ? loveCommands : conversation.commandLayer === "tease" ? teaseCommands : rootCommands;
  const loveCount = runtimeCharacter
    ? (["hint", "joking", "pressure", "straight", "passionate"] as const).reduce((sum, id) => sum + (runtimeCharacter.daily.commandCounts[`love:${id}`] ?? 0), 0)
    : 0;
  const editableEntries = useMemo(() => [
    characterNameEntry(character.id, character.name),
    ...conversationTextEntries(page ? [page] : [], gameState.protagonist.name),
    ...(conversation.commandReady ? commands.map((command) =>
      uiLabelEntry("conversation", `conversation.${command.id}`, command.label, `會話指令：${command.id}`),
    ) : []),
  ], [character.id, character.name, page, conversation.commandReady, commands, gameState.protagonist.name]);
  const developerTextOverrides = useDeveloperTextOverrides();
  const livePage = useMemo(() => liveConversationPage(
    page,
    editableEntries,
    developerTextOverrides,
    gameState.protagonist.name,
    {
      timeGreeting: resolveCharacterTimeGreeting(gameState, character.id),
      locationName: location.name,
    },
  ), [character.id, developerTextOverrides, editableEntries, gameState, location.name, page]);
  const liveCharacterName = liveValue(
    developerTextOverrides,
    `character:${character.id}:name`,
    character.name,
  );
  return (
    <>
      <GameHud location={location} gameState={gameState} day={day} time={time} mp={mp} />
      <DialogueLayout
        developerText={{ scopeId: "conversation", entries: editableEntries }}
        className="conversation-dialogue"
        ariaLabel={t("conversation.screen", "会話")}
        onAdvance={onAdvance}
        advanceDisabled={conversation.commandReady}
        portrait={
          <span
            className={`dialogue-portrait-face ${portraitImage ? "has-image" : ""}`}
            style={portraitStyle(portraitImage)}
            aria-hidden="true"
          >
            {!portraitImage && character.portraitLabel}
          </span>
        }
        speaker={
          livePage.speaker === "" ? "" : <>{liveCharacterName}</>
        }
        message={
          temporarilyClearMessage ? null : (
            <DialoguePageContent
              lines={livePage.lines}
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
                {liveValue(developerTextOverrides, `ui:conversation:conversation.${command.id}`, command.label)}
              </button>
              );
            })}
          </div>
        ) : undefined}
      />
    </>
  );
}
