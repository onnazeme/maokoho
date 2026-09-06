import type { BystanderConversation } from "../game/bystanders";
import { parseDialogueSource } from "../game/dialogue";
import { useI18n } from "../i18n";
import { bystanderTextEntries } from "../developer-text/entries";
import { DeveloperTextScope, useDeveloperTextOverrides } from "../developer-text/registry";
import { liveValue } from "../developer-text/live";
import { useMemo } from "react";

interface BystanderDialogueProps {
  conversation: BystanderConversation;
}

export default function BystanderDialogue({ conversation }: BystanderDialogueProps) {
  const { t } = useI18n();
  const editableEntries = useMemo(() => bystanderTextEntries(conversation), [conversation]);
  const developerTextOverrides = useDeveloperTextOverrides();

  return (
    <div className="bystander-dialogue" aria-live="polite">
      <DeveloperTextScope scopeId={`bystander:${conversation.id}`} entries={editableEntries} />
      {conversation.turns.map((turn, index) => (
        <div className="bystander-turn" key={`${turn.speaker}-${index}`}>
          <strong>{liveValue(
            developerTextOverrides,
            `bystander:${conversation.id}:${index}:speaker`,
            t(turn.speakerKey, turn.speaker),
          )}</strong>
          <p>
            {parseDialogueSource(liveValue(
              developerTextOverrides,
              `bystander:${conversation.id}:${index}:text`,
              t(turn.textKey, turn.text),
            )).map((run, runIndex) => (
              <span className={run.emphasis === "redBold" ? "event-text-red-bold" : run.emphasis === "narration" ? "event-text-narration" : undefined} style={run.scale ? { fontSize: `${run.scale}em` } : undefined} key={runIndex}>
                {run.text}
              </span>
            ))}
          </p>
        </div>
      ))}
    </div>
  );
}
