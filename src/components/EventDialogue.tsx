import { getScene } from "../content/sceneCatalog";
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
import type { LocationDefinition } from "../game/locations";
import LocationBanner from "./LocationBanner";
import DialoguePageContent from "./DialoguePageContent";
import DialogueLayout from "./DialogueLayout";
import { eventChoiceKey, eventPageLineKey, useI18n } from "../i18n";
import { eventTextEntries } from "../developer-text/entries";
import { DeveloperTextScope, useDeveloperTextOverrides } from "../developer-text/registry";
import { liveEventPage, liveValue } from "../developer-text/live";
import { useMemo } from "react";
import { characterCatalog } from "../game/characterCatalog";
import { resolveCharacterTimeGreeting } from "../game/dialogue";

interface EventDialogueProps {
  event: EventDefinition;
  runtime: ActiveEventRuntime;
  gameState: GameState;
  location: LocationDefinition;
  specialEvent: boolean;
  onAdvance: () => void;
  onChoose: (choiceId: string) => void;
  onCancel: () => void;
}

export default function EventDialogue({
  event,
  runtime,
  gameState,
  location,
  specialEvent,
  onAdvance,
  onChoose,
  onCancel,
}: EventDialogueProps) {
  const { t } = useI18n();
  const node = getCurrentEventNode(event, runtime);
  if (!node) {
    return (
      <section className="runtime-error" role="alert">
        <p>{t("event.error.missingDisplay", "イベントの表示データが見つかりません。")}</p>
        <button onClick={onCancel}>{t("event.backToExploration", "探索へ戻る")}</button>
      </section>
    );
  }

  const page = getCurrentEventPage(event, runtime);
  const portrait = getCurrentEventPortrait(event, runtime);
  const pages = getEventPages(node);
  const choices = getAvailableEventChoices(event, runtime, gameState);
  const choicesReady =
    (pages.length === 0 || runtime.lineIndex === pages.length - 1) && choices.length > 0;
  const editableEntries = useMemo(
    () => eventTextEntries(event, node, runtime.lineIndex, page, choicesReady ? choices : [], gameState.protagonist.name),
    [choices, choicesReady, event, gameState.protagonist.name, node, page, runtime.lineIndex],
  );
  const developerTextOverrides = useDeveloperTextOverrides();
  const targetName = runtime.primaryCharacterId
    ? characterCatalog[runtime.primaryCharacterId]?.name ?? ""
    : "";
  const timeGreeting = runtime.primaryCharacterId
    ? resolveCharacterTimeGreeting(gameState, runtime.primaryCharacterId)
    : "";
  const livePage = useMemo(
    () => page ? liveEventPage(page, editableEntries, developerTextOverrides, gameState.protagonist.name, {
      targetName,
      timeGreeting,
      locationName: location.name,
    }) : null,
    [developerTextOverrides, editableEntries, gameState.protagonist.name, location.name, page, targetName, timeGreeting],
  );
  const narrative = specialEvent && event.specialEventStyle === "narrative";
  const scene = getScene(node.sceneId ?? event.defaultSceneId);
  const translatedSpeaker = livePage?.speaker
    ? liveValue(
        developerTextOverrides,
        `event:${event.id}:${node.id}:${runtime.lineIndex}:speaker`,
        t(`event.${event.id}.${node.id}.page.${runtime.lineIndex}.speaker`, livePage.speaker),
      )
    : "";
  const advanceFromBlank = () => {
    if (!choicesReady) onAdvance();
  };

  if (narrative) {
    return (
      <section
        className="narrative-event-shell"
        aria-label={t("event.narrative", "物語")}
        onClick={advanceFromBlank}
        style={{ backgroundImage: `linear-gradient(rgb(9 7 12 / 42%), rgb(9 7 12 / 70%)), url(${scene.backgroundImage})` }}
      >
      <DeveloperTextScope scopeId={`event:${event.id}`} entries={editableEntries} />
      <p className="narrative-event-text">
        {livePage?.lines.map((line, lineIndex) => (
          <span className="narrative-event-line" key={lineIndex}>
            {line.map((run, runIndex) => (
              <span key={runIndex}>
                {t(eventPageLineKey(event.id, node.id, runtime.lineIndex, lineIndex, runIndex), run.text, { protagonistName: gameState.protagonist.name })}
              </span>
            ))}
            {lineIndex < livePage.lines.length - 1 && <br />}
          </span>
        ))}
      </p>
      </section>
    );
  }

  const dialogueLayout = (
    <DialogueLayout
          developerText={{ scopeId: `event:${event.id}`, entries: editableEntries }}
          className={specialEvent ? "special-event-dialogue" : "event-dialogue"}
          variant={page?.dialogueStyle === "specialNarration" ? "specialNarration" : "standard"}
          ariaLabel={specialEvent ? t("event.special", "特殊イベント") : t("event.normal", "イベント")}
          onAdvance={advanceFromBlank}
          advanceDisabled={choicesReady}
          portrait={portrait ? (
            <div
              className="dialogue-portrait-face event-face"
              role="img"
              aria-label={t(
                `event.${event.id}.${node.id}.page.${runtime.lineIndex}.portrait`,
                portrait.alt,
              )}
              style={{
                backgroundImage: `url(${portrait.imageUrl})`,
                backgroundPosition: portrait.layout === "single"
                  ? "center"
                  : `${-(portrait.faceIndex % 4) * 200}px ${-Math.floor(portrait.faceIndex / 4) * 200}px`,
                backgroundSize: portrait.layout === "single" ? "cover" : "800px 400px",
              }}
            />
          ) : undefined}
          speaker={translatedSpeaker || undefined}
          message={livePage ? (
            <DialoguePageContent
              lines={livePage.lines}
              renderRun={(run, lineIndex, runIndex) => (
                <span className={run.emphasis === "redBold" ? "event-text-red-bold" : run.emphasis === "goldBold" ? "event-text-gold-bold" : run.emphasis === "narration" ? "event-text-narration" : undefined} style={run.scale ? { fontSize: `${run.scale}em` } : undefined} key={runIndex}>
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

  if (!specialEvent) return dialogueLayout;

  return (
    <section
      className="special-event-shell story-event-shell"
      aria-label={t("event.special", "特殊イベント")}
    >
      <div onClick={(clickEvent) => clickEvent.stopPropagation()}>
        <LocationBanner
          location={location}
          backgroundImage={scene.backgroundImage}
          titleKey={scene.nameKey}
          titleFallback={scene.japaneseName}
        />
      </div>
      {dialogueLayout}
    </section>
  );
}
