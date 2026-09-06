import {
  getAvailableEventChoices,
  getCurrentEventNode,
  getCurrentEventPage,
  getCurrentEventPortrait,
  getEventPages,
  type ActiveEventRuntime,
  type EventDefinition,
} from "../game/eventEngine";
import type { GameState } from "../game/state";
import DialoguePageContent from "./DialoguePageContent";
import DialogueLayout from "./DialogueLayout";
import { eventChoiceKey, eventPageLineKey, useI18n } from "../i18n";
import { eventTextEntries } from "../developer-text/entries";
import { useDeveloperTextOverrides } from "../developer-text/registry";
import { liveEventPage, liveValue } from "../developer-text/live";
import { useMemo } from "react";

interface FunctionalNpcDialogueProps {
  event: EventDefinition;
  runtime: ActiveEventRuntime;
  gameState: GameState;
  onAdvance: () => void;
  onChoose: (choiceId: string) => void;
}

export default function FunctionalNpcDialogue({
  event,
  runtime,
  gameState,
  onAdvance,
  onChoose,
}: FunctionalNpcDialogueProps) {
  const { t } = useI18n();
  const node = getCurrentEventNode(event, runtime);
  if (!node) return null;

  const page = getCurrentEventPage(event, runtime);
  const portrait = getCurrentEventPortrait(event, runtime);
  const pages = getEventPages(node);
  const choices = getAvailableEventChoices(event, runtime, gameState);
  const choicesReady =
    (pages.length === 0 || runtime.lineIndex === pages.length - 1) && choices.length > 0;
  const editableEntries = useMemo(
    () => eventTextEntries(event, node, runtime.lineIndex, page, choicesReady ? choices : [], gameState.protagonist.name),
    [choices, choicesReady, event, node, page, runtime.lineIndex],
  );
  const developerTextOverrides = useDeveloperTextOverrides();
  const livePage = useMemo(
    () => page ? liveEventPage(page, editableEntries, developerTextOverrides, gameState.protagonist.name) : null,
    [developerTextOverrides, editableEntries, gameState.protagonist.name, page],
  );
  const translatedSpeaker = livePage?.speaker
    ? liveValue(
        developerTextOverrides,
        `event:${event.id}:${node.id}:${runtime.lineIndex}:speaker`,
        t(`event.${event.id}.${node.id}.page.${runtime.lineIndex}.speaker`, livePage.speaker),
      )
    : "";

  return (
    <DialogueLayout
      developerText={{ scopeId: `functional-event:${event.id}`, entries: editableEntries }}
      className="functional-dialogue"
      ariaLabel={t("conversation.screen", "会話")}
      onAdvance={onAdvance}
      advanceDisabled={choicesReady}
      portrait={livePage && (portrait || translatedSpeaker) ? (
        <span
          className={`dialogue-portrait-face ${portrait ? "has-image" : ""}`}
          style={
            portrait
              ? portrait.layout === "single"
                ? {
                    backgroundImage: `url(${portrait.imageUrl})`,
                    backgroundPosition: "center",
                    backgroundSize: "cover",
                  }
                : {
                    backgroundImage: `url(${portrait.imageUrl})`,
                    backgroundPosition: `${-(portrait.faceIndex % 4) * 200}px ${-Math.floor(portrait.faceIndex / 4) * 200}px`,
                    backgroundSize: "800px 400px",
                  }
              : undefined
          }
          aria-hidden="true"
        >
          {!portrait && translatedSpeaker.slice(0, 1)}
        </span>
      ) : undefined}
      speaker={translatedSpeaker || undefined}
      message={livePage ? (
        <DialoguePageContent
            lines={livePage.lines}
            renderRun={(run, lineIndex, runIndex) => (
              <span className={run.emphasis === "redBold" ? "event-text-red-bold" : run.emphasis === "narration" ? "event-text-narration" : undefined} style={run.scale ? { fontSize: `${run.scale}em` } : undefined} key={runIndex}>
                {t(eventPageLineKey(event.id, node.id, runtime.lineIndex, lineIndex, runIndex), run.text, { protagonistName: gameState.protagonist.name })}
              </span>
            )}
            />
      ) : null}
      choices={choicesReady ? (
          <div className="dialogue-choice-grid">
            {choices.map((choice) => (
              <button key={choice.id} onClick={() => onChoose(choice.id)} disabled={choice.disabled === true}>
                {liveValue(
                  developerTextOverrides,
                  `event:${event.id}:${node.id}:choice:${choice.id}`,
                  t(eventChoiceKey(event.id, node.id, choice.id), choice.label),
                )}
              </button>
            ))}
          </div>
      ) : undefined}
    />
  );
}
