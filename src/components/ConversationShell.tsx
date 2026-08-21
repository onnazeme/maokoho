import { useMemo, type CSSProperties } from "react";
import type { CharacterPresence, LocationDefinition } from "../game/locations";
import type { ConversationRuntime } from "../game/runtime";
import type { GameState } from "../game/state";
import GameHud from "./GameHud";
import DialoguePageContent from "./DialoguePageContent";
import DialogueLayout from "./DialogueLayout";
import { useI18n } from "../i18n";
import { characterNameEntry, uiLabelEntry } from "../developer-text/entries";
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

function portraitStyle(character: CharacterPresence): CSSProperties {
  return character.portraitImage
    ? {
        backgroundImage: `url(${character.portraitImage})`,
        backgroundPosition: "center",
        backgroundSize: "cover",
      }
    : {};
}

const commands = [
  { id: "talk", label: "おしゃべり" },
  { id: "invite", label: "誘う" },
  { id: "approach", label: "アプローチ" },
  { id: "end", label: "会話を終える" },
];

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
  const editableEntries = useMemo(() => [
    characterNameEntry(character.id, character.name),
    ...(conversation.commandReady ? commands.map((command) =>
      uiLabelEntry("conversation", `conversation.${command.id}`, command.label, `會話指令：${command.id}`),
    ) : []),
  ], [character.id, character.name, conversation.commandReady]);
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
          <>
            {t(`character.${character.id}.name`, character.name)}
          </>
        }
        message={
          <DialoguePageContent
            lines={page.lines}
            renderRun={(run, _lineIndex, runIndex) => <span key={runIndex}>{run.text}</span>}
          />
        }
        choices={conversation.commandReady ? (
          <div className="dialogue-choice-grid">
            {commands.map((command) => (
              <button key={command.id} onClick={() => onCommand(command.id)}>
                {t(`conversation.${command.id}`, command.label)}
              </button>
            ))}
          </div>
        ) : undefined}
      />
    </>
  );
}
