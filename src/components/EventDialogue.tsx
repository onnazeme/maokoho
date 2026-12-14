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
import { choiceTextEntryId, eventTextEntries } from "../developer-text/entries";
import { DeveloperTextScope, useDeveloperTextOverrides } from "../developer-text/registry";
import { liveChoiceLabel, liveEventPage, liveValue } from "../developer-text/live";
import { useMemo } from "react";
import { characterCatalog } from "../game/characterCatalog";
import { resolveCharacterTimeGreeting } from "../game/dialogue";
import DialogueChoices from "./DialogueChoices";
import { dateSceneTextVariables } from "../game/dateSceneFlow";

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
  const pages = getEventPages(node, runtime);
  const sourcePageIndex = Math.max(0, runtime.lineIndex - (runtime.leadingPages?.length ?? 0));
  const choices = getAvailableEventChoices(event, runtime, gameState);
  const choicesReady =
    (pages.length === 0 || runtime.lineIndex === pages.length - 1) && choices.length > 0;
  const editableEntries = useMemo(
    () => eventTextEntries(event, node, sourcePageIndex, page, choicesReady ? choices : [], gameState.protagonist.name),
    [choices, choicesReady, event, gameState.protagonist.name, node, page, sourcePageIndex],
  );
  const developerTextOverrides = useDeveloperTextOverrides();
  const targetName = runtime.primaryCharacterId
    ? characterCatalog[runtime.primaryCharacterId]?.name ?? ""
    : "";
  const timeGreeting = runtime.primaryCharacterId
    ? resolveCharacterTimeGreeting(gameState, runtime.primaryCharacterId)
    : "";
  const choiceScopeId = `event:${event.id}:${node.id}`;
  const runtimeVariables = useMemo(() => ({
    targetName, timeGreeting, locationName: location.name,
    ...dateSceneTextVariables(gameState, runtime),
  }), [gameState, runtime, targetName, timeGreeting, location.name]);
  const liveChoiceLabels = choices.map((choice) => liveChoiceLabel(
    developerTextOverrides,
    choiceTextEntryId(choiceScopeId, choice.id),
    t(eventChoiceKey(event.id, node.id, choice.id), choice.label),
    gameState.protagonist.name,
    runtimeVariables,
  ));
  const livePage = useMemo(
    () => page ? liveEventPage(page, editableEntries, developerTextOverrides, gameState.protagonist.name, runtimeVariables) : null,
    [developerTextOverrides, editableEntries, gameState.protagonist.name, page, runtimeVariables],
  );
  const narrative = specialEvent && event.specialEventStyle === "narrative";
  const scene = getScene(runtime.dateScene?.sceneId ?? node.sceneId ?? event.defaultSceneId);
  const translatedSpeaker = livePage?.speaker
    ? liveValue(
        developerTextOverrides,
        `event:${event.id}:${node.id}:${sourcePageIndex}:speaker`,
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
          hideMessageFrame={event.id.startsWith("date-third-person:") && node.id === "unknown" && choicesReady
            && !!livePage && livePage.lines.every(line => line.every(run => !run.text.trim()))}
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
            <DialogueChoices choices={choices} labels={liveChoiceLabels} onChoose={onChoose} />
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
