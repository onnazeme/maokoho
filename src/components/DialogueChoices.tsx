import type { CSSProperties, ReactNode } from "react";
import type { ChoiceDefinition } from "../game/choice";

interface DialogueChoicesProps {
  choices: readonly ChoiceDefinition[];
  labels?: readonly ReactNode[];
  isDisabled?: (choice: ChoiceDefinition, index: number) => boolean;
  onChoose: (choiceId: string) => void;
}

/** The single rendering skeleton for every player-visible game choice. */
export default function DialogueChoices({ choices, labels, isDisabled, onChoose }: DialogueChoicesProps) {
  return (
    <div className="dialogue-choice-grid">
      {choices.map((choice, index) => {
        const label = labels?.[index] ?? choice.label;
        const fit = choice.fitLabel && typeof label === "string";
        return (
          <button
            key={choice.id}
            type="button"
            className={fit ? "dialogue-choice-fit" : undefined}
            onClick={() => onChoose(choice.id)}
            disabled={choice.disabled === true || isDisabled?.(choice, index) === true}
          >
            {fit ? (
              <span style={{ "--choice-longest-line": Math.max(1, ...label.split("\n").map(line => Array.from(line).length)) } as CSSProperties}>
                {label}
              </span>
            ) : label}
          </button>
        );
      })}
    </div>
  );
}
