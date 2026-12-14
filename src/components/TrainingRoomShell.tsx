import { characterCatalog } from "../game/characterCatalog";
import type { CharacterRuntimeState, GameState } from "../game/state";
import type { LocationDefinition } from "../game/locations";
import { trainingChoice, trainingRoomPortrait, trainingText } from "../game/quickTrainingFlow";
import { dialoguePortraitImage, portraitEditorEntryId } from "../game/dialoguePortrait";
import { choiceTextEntries, choiceTextEntryId, conversationTextEntries } from "../developer-text/entries";
import { liveChoiceLabel, liveConversationPage } from "../developer-text/live";
import { useDeveloperTextOverrides } from "../developer-text/registry";
import DialogueChoices from "./DialogueChoices";
import DialogueLayout from "./DialogueLayout";
import DialoguePageContent from "./DialoguePageContent";
import GameHud from "./GameHud";

interface TrainingRoomShellProps {
  location: LocationDefinition;
  gameState: GameState;
  day: number;
  time: string;
  mp: number;
  occupant?: CharacterRuntimeState;
  releasedCharacterId?: string;
  onAdvance: () => void;
  onChoice: (id: string) => void;
}

export default function TrainingRoomShell({ location, gameState, day, time, mp, occupant, releasedCharacterId, onAdvance, onChoice }: TrainingRoomShellProps) {
  const scopeId = "trainingRoom";
  const overrides = useDeveloperTextOverrides();
  const characterId = releasedCharacterId ?? occupant?.characterId;
  const variables = {
    targetName: characterId ? characterCatalog[characterId].name : "",
    timeGreeting: "", locationName: location.name,
  };
  const portrait = occupant && trainingRoomPortrait(occupant);
  const savedExpression = portrait && overrides[portraitEditorEntryId(portrait.source)];
  const page = trainingText(releasedCharacterId ? "roomReleased" : occupant ? "roomOccupied" : "roomEmpty", gameState, variables);
  const choices = releasedCharacterId ? [] : occupant
    ? [trainingChoice("train", occupant.daily.trained), trainingChoice("release"), trainingChoice("leave")]
    : [trainingChoice("leave")];
  const pageEntries = conversationTextEntries([page], gameState.protagonist.name);
  const entries = [...pageEntries, ...choiceTextEntries(choices, scopeId, () => {
    throw new Error("Training room choice needs a formal source.");
  })];
  const visiblePage = liveConversationPage(page, pageEntries, overrides, gameState.protagonist.name, variables);
  return <>
    <GameHud location={location} gameState={gameState} day={day} time={time} mp={mp} />
    <DialogueLayout className="conversation-dialogue system-message system-message-center"
      developerText={{ scopeId, entries }}
      portrait={portrait && occupant && (
        <img className="dialogue-portrait-face" alt={variables.targetName}
          src={dialoguePortraitImage(occupant.characterId, portrait.variant, savedExpression === undefined ? portrait.expression : Number(savedExpression))} />
      )}
      advanceDisabled={choices.length > 0} onAdvance={onAdvance}
      message={<DialoguePageContent lines={visiblePage.lines}
        renderRun={(run, _line, index) => <span key={index}>{run.text}</span>} />}
      choices={choices.length > 0 ? <DialogueChoices choices={choices} onChoose={onChoice} labels={choices.map(choice =>
        liveChoiceLabel(overrides, choiceTextEntryId(scopeId, choice.id), choice.label, gameState.protagonist.name))} /> : undefined}
    />
  </>;
}
