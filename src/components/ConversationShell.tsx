import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { CharacterPresence, LocationDefinition } from "../game/locations";
import type { ConversationRuntime } from "../game/runtime";
import type { GameState } from "../game/state";
import { isConversationCommandAvailable, type ConversationCommandId } from "../game/conversation";
import { areDialoguePagesIdentical, resolveCharacterTimeGreeting, type DialoguePageContent as DialoguePage } from "../game/dialogue";
import GameHud from "./GameHud";
import DialoguePageContent from "./DialoguePageContent";
import DialogueLayout from "./DialogueLayout";
import { useI18n } from "../i18n";
import { dialoguePortraitImage, portraitEditorEntryId } from "../game/dialoguePortrait";
import { characterNameEntry, choiceTextEntries, choiceTextEntryId, conversationTextEntries, uiLabelEntry } from "../developer-text/entries";
import { isDeveloperPortraitEditorAvailable, useDeveloperTextOverrides } from "../developer-text/registry";
import { liveChoiceLabel, liveConversationPage, liveValue } from "../developer-text/live";
import {
  conversationCommandsForLayer,
  departureConversationCommands,
  finalDepartureConversationCommands,
  angryDepartureConversationCommands,
  dateInvitationReplyCommands,
  privateInvitationReplyCommands,
} from "../game/conversationMenu";
import {
  isPortraitTouchEnabled,
  portraitTouchActionMetadata,
  type PortraitTouchAction,
} from "../game/portraitTouch";
import InteractiveConversationPortrait from "./InteractiveConversationPortrait";
import { initiativeChoiceDefinitions } from "../game/characterInitiative";
import { resolveCharacterFirstPerson } from "../game/characterCatalog";
import DialogueChoices from "./DialogueChoices";
import { magicRequestForCommand, characterMagicUnavailableReason } from "../game/characterMagic";
import { DATE_FLOW_IMPLEMENTATION_READY } from "../game/dateFlowGate";
import { interactionLocationName, type InteractionPosition } from "../game/interactionPositions";
import type { ChoiceDefinition } from "../game/choice";
import type { RuntimeDialogueVariables } from "../developer-text/live";

interface ConversationShellProps {
  location: LocationDefinition;
  position?: InteractionPosition;
  gameState: GameState;
  day: number;
  time: string;
  mp: number;
  character: CharacterPresence;
  conversation: ConversationRuntime;
  escorted?: boolean;
  canInviteDate?: boolean;
  choicesOverride?: readonly ChoiceDefinition[];
  dialogueVariables?: RuntimeDialogueVariables;
  onAdvance: () => void;
  onCommand: (commandId: string) => void;
}

const IDENTICAL_PAGE_CLEAR_MS = 50;

function portraitImageForPage(character: CharacterPresence, expression: number | undefined): string | undefined {
  if (!character.portraitImage || expression === undefined) return character.portraitImage;
  return dialoguePortraitImage(character.id, character.portraitVariant ?? "0", expression);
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
  position,
  gameState,
  day,
  time,
  mp,
  character,
  conversation,
  escorted = false,
  canInviteDate = false,
  choicesOverride,
  dialogueVariables,
  onAdvance,
  onCommand,
}: ConversationShellProps) {
  const { t } = useI18n();
  const page = conversation.pages[conversation.pageIndex];
  const developerTextOverrides = useDeveloperTextOverrides();
  const portraitEntry = isDeveloperPortraitEditorAvailable() && character.portraitImage
    && page?.portraitExpression !== undefined && page.developerPortrait?.source.characterId === character.id ? page.developerPortrait : null;
  const savedPortrait = portraitEntry ? developerTextOverrides[portraitEditorEntryId(portraitEntry.source)] : undefined;
  const portraitExpression = savedPortrait === undefined ? page?.portraitExpression : Number(savedPortrait);
  const portraitImage = portraitImageForPage(character, portraitExpression);
  const portraitVariant = character.portraitVariant ?? "0";
  const portraitTouchEnabled = !choicesOverride && !conversation.initiative && !conversation.pendingDateInvitation && !conversation.pendingPrivateInvitation && !conversation.privateStart && !conversation.dateStart && isPortraitTouchEnabled(conversation);
  const [pendingTouchAction, setPendingTouchAction] = useState<PortraitTouchAction | null>(null);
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
  const commands = choicesOverride ?? (conversation.pendingPrivateInvitation
    ? privateInvitationReplyCommands
    : conversation.pendingDateInvitation
    ? dateInvitationReplyCommands
    : conversation.initiative
    ? conversation.initiativeChoices ?? []
    : conversation.departure === "angry"
    ? angryDepartureConversationCommands.filter((command) => command.id !== "angry-departure-force"
      || ((position?.privateSpace ?? gameState.world.locationPrivacy === "secluded") && runtimeCharacter?.daily.trained === false))
    : conversation.departure === "offer"
    ? departureConversationCommands
    : conversation.departure === "finalChoice"
      ? finalDepartureConversationCommands.filter((command) =>
          command.id !== "departure-force"
          || ((position?.privateSpace ?? gameState.world.locationPrivacy === "secluded") && runtimeCharacter?.daily.trained === false))
      : conversationCommandsForLayer(conversation.commandLayer));
  useEffect(() => {
    setPendingTouchAction(null);
  }, [character.id]);
  useEffect(() => {
    if (!portraitTouchEnabled) setPendingTouchAction(null);
  }, [portraitTouchEnabled]);
  const touchActionAvailability = useMemo(() => Object.fromEntries(
    (Object.keys(portraitTouchActionMetadata) as PortraitTouchAction[]).map((action) => {
      const commandId = portraitTouchActionMetadata[action].commandId;
      return [action, commandId !== null && runtimeCharacter !== undefined && isConversationCommandAvailable(runtimeCharacter, commandId)];
    }),
  ) as Record<PortraitTouchAction, boolean>, [runtimeCharacter]);
  const loveCount = runtimeCharacter
    ? (["hint", "joking", "pressure", "straight", "passionate"] as const).reduce((sum, id) => sum + (runtimeCharacter.daily.commandCounts[`love:${id}`] ?? 0), 0)
    : 0;
  const initiativeChoiceGroup = conversation.initiative?.choiceGroup;
  const choiceScopeId = initiativeChoiceGroup
    ? `conversation:initiative:${initiativeChoiceGroup}`
    : choicesOverride ? "quickTraining" : "conversation";
  const choiceEntries = useMemo(() => {
    if (!conversation.commandReady) return [];
    if (initiativeChoiceGroup) {
      return choiceTextEntries(
        initiativeChoiceDefinitions(initiativeChoiceGroup),
        choiceScopeId,
        (_choice, index) => ({
          kind: "conversation",
          source: "common",
          field: "choice",
          exportName: "CommonConversationDialogue",
          path: ["initiative", "choices", initiativeChoiceGroup, index],
        }),
      );
    }
    return choiceTextEntries(
      commands,
      choiceScopeId,
      (choice) => ({ kind: "ui", source: "conversation", key: `conversation.${choice.id}` }),
    );
  }, [choiceScopeId, commands, conversation.commandReady, initiativeChoiceGroup]);
  const editableEntries = useMemo(() => [
    characterNameEntry(character.id, character.name),
    ...conversationTextEntries(page ? [page] : [], gameState.protagonist.name).map(entry => {
      const source = portraitEntry?.source;
      const descriptor = entry.descriptor;
      return portraitEntry && source && portraitExpression !== undefined && descriptor.kind === "conversation" && descriptor.source === "character"
        && descriptor.characterId === source.characterId && descriptor.exportName === source.exportName
        && descriptor.path.length === source.path.length && descriptor.path.every((part, i) => part === source.path[i])
        ? { ...entry, portrait: { ...portraitEntry, stored: savedPortrait === undefined ? portraitEntry.stored : Number(savedPortrait),
          variant: portraitVariant, expression: portraitExpression } }
        : entry;
    }),
    ...conversationTextEntries(page?.developerSpeakerSource
      ? [{ lines: page.lines, developerTextSources: [page.developerSpeakerSource] }] : [], gameState.protagonist.name),
    ...choiceEntries,
    ...(portraitTouchEnabled ? [
      uiLabelEntry(
        "conversation",
        "conversation.touch-subtle",
        portraitTouchActionMetadata["touch-subtle"].label,
        "頭像操作：touch-subtle",
      ),
    ] : []),
    ...(pendingTouchAction ? [
      uiLabelEntry(
        "conversation",
        `conversation.${pendingTouchAction}`,
        portraitTouchActionMetadata[pendingTouchAction].label,
        `頭像操作：${pendingTouchAction}`,
      ),
    ] : []),
  ], [character.id, character.name, page, choiceEntries, gameState.protagonist.name, pendingTouchAction,
    portraitTouchEnabled, portraitEntry, portraitExpression, portraitVariant, savedPortrait]);
  const livePage = useMemo(() => liveConversationPage(
    page,
    editableEntries,
    developerTextOverrides,
    gameState.protagonist.name,
    {
      ...dialogueVariables,
      targetName: character.name,
      protagonistAddress: gameState.characters[character.id]?.protagonistAddress,
      firstPerson: resolveCharacterFirstPerson(character.id),
      timeGreeting: resolveCharacterTimeGreeting(gameState, character.id),
      locationName: interactionLocationName(gameState, location.id, position),
    },
  ), [character.id, developerTextOverrides, dialogueVariables, editableEntries, gameState, location.id, position, page]);
  const liveCharacterName = liveValue(
    developerTextOverrides,
    `character:${character.id}:name`,
    character.name,
  );
  const speakerEntry = page?.developerSpeakerSource
    ? conversationTextEntries([{ lines: page.lines, developerTextSources: [page.developerSpeakerSource] }], gameState.protagonist.name)[0]
    : undefined;
  const handleNormalCommand = (commandId: string) => {
    setPendingTouchAction(null);
    onCommand(commandId);
  };
  const handlePortraitTouchAction = (action: PortraitTouchAction) => {
    setPendingTouchAction(null);
    if (!touchActionAvailability[action]) return;
    onCommand(action);
  };
  const subtleActionLabel = liveValue(
    developerTextOverrides,
    "ui:conversation:conversation.touch-subtle",
    portraitTouchActionMetadata["touch-subtle"].label,
  );
  const pendingTouchActionLabel = pendingTouchAction
    ? liveValue(
        developerTextOverrides,
        `ui:conversation:conversation.${pendingTouchAction}`,
        portraitTouchActionMetadata[pendingTouchAction].label,
      )
    : null;
  const liveChoiceLabels = commands.map((command) => liveChoiceLabel(
    developerTextOverrides,
    choiceTextEntryId(choiceScopeId, command.id),
    command.label,
    gameState.protagonist.name,
    {
      targetName: character.name,
      firstPerson: resolveCharacterFirstPerson(character.id),
      timeGreeting: resolveCharacterTimeGreeting(gameState, character.id),
      locationName: interactionLocationName(gameState, location.id, position),
    },
  ));
  return (
    <>
      <GameHud location={location} gameState={gameState} day={day} time={time} mp={mp} position={position} />
      <DialogueLayout
        developerText={{ scopeId: "conversation", entries: editableEntries }}
        className={`conversation-dialogue${livePage.systemMessageAlign ? ` system-message system-message-${livePage.systemMessageAlign}` : ""}`}
        ariaLabel={t("conversation.screen", "会話")}
        onAdvance={onAdvance}
        advanceDisabled={conversation.commandReady}
        portrait={conversation.dateEnding && portraitImage ? (
          <img
            className="dialogue-portrait-face conversation-ending-portrait"
            src={portraitImage}
            alt={liveCharacterName}
            draggable={false}
          />
        ) : (
          <InteractiveConversationPortrait
            characterId={character.id}
            portraitVariant={portraitVariant}
            portraitImage={portraitImage}
            portraitLabel={character.portraitLabel}
            portraitStyle={portraitStyle(portraitImage)}
            enabled={portraitTouchEnabled}
            pendingAction={pendingTouchAction}
            pendingActionLabel={pendingTouchActionLabel}
            subtleActionLabel={subtleActionLabel}
            actionAvailability={touchActionAvailability}
            onPendingActionChange={setPendingTouchAction}
            onAction={handlePortraitTouchAction}
          />
        )}
        speaker={
          livePage.speaker === "" ? "" : <>{speakerEntry ? liveValue(developerTextOverrides, speakerEntry.id, speakerEntry.value) : liveCharacterName}</>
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
          <DialogueChoices
            choices={commands}
            labels={liveChoiceLabels}
            isDisabled={(command) => {
              const stableCommandId = commandIdForMenuItem(command.id);
              const magicRequest = magicRequestForCommand(command.id, character.id);
              return command.disabled === true
                || (command.id === "invite" && escorted && !canInviteDate)
                || (command.id === "invite-date" && (!DATE_FLOW_IMPLEMENTATION_READY || !canInviteDate))
                || (command.id === "invite-private" && (!DATE_FLOW_IMPLEMENTATION_READY || escorted || (position?.privateSpace ?? gameState.world.locationPrivacy === "secluded")))
                || (command.id === "private-invitation-force" && runtimeCharacter?.daily.trained !== false)
                || (command.id === "approach-undress-hold" && (runtimeCharacter?.daily.trained !== false
                  || !(position?.privateSpace ?? gameState.world.locationPrivacy === "secluded")))
                || (magicRequest !== null && characterMagicUnavailableReason(gameState, magicRequest) !== null)
                || (command.id === "love" && loveCount >= 3)
                || (stableCommandId !== null && runtimeCharacter !== undefined && !isConversationCommandAvailable(runtimeCharacter, stableCommandId))
                // CE24 V28=112: player cannot select the same love expression consecutively.
                || (stableCommandId?.startsWith("love:") === true && conversation.previousCommandId === stableCommandId);
            }}
            onChoose={handleNormalCommand}
          />
        ) : undefined}
      />
    </>
  );
}
