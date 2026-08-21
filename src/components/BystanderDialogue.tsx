import type { BystanderConversation } from "../game/bystanders";
import { useI18n } from "../i18n";

interface BystanderDialogueProps {
  conversation: BystanderConversation;
}

export default function BystanderDialogue({ conversation }: BystanderDialogueProps) {
  const { t } = useI18n();

  return (
    <div className="bystander-dialogue" aria-live="polite">
      {conversation.turns.map((turn, index) => (
        <div className="bystander-turn" key={`${turn.speaker}-${index}`}>
          <strong>{t(turn.speakerKey, turn.speaker)}</strong>
          <p>{t(turn.textKey, turn.text)}</p>
        </div>
      ))}
    </div>
  );
}
