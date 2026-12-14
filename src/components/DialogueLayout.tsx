import type { ReactNode } from "react";
import type { EditableTextEntry } from "../developer-text/types";
import { DeveloperTextScope } from "../developer-text/registry";

interface DialogueLayoutProps {
  className?: string;
  variant?: "standard" | "specialNarration";
  ariaLabel?: string;
  portrait?: ReactNode;
  speaker?: ReactNode;
  message: ReactNode;
  hideMessageFrame?: boolean;
  choices?: ReactNode;
  onAdvance: () => void;
  advanceDisabled?: boolean;
  developerText?: { scopeId: string; entries: EditableTextEntry[] };
}

export default function DialogueLayout({
  className = "",
  variant = "standard",
  ariaLabel,
  portrait,
  speaker,
  message,
  hideMessageFrame = false,
  choices,
  onAdvance,
  advanceDisabled = false,
  developerText,
}: DialogueLayoutProps) {
  return (
    <section
      className={`dialogue-screen ${advanceDisabled ? "is-advance-disabled" : "is-advance-enabled"} ${variant === "specialNarration" ? "special-narration-dialogue" : ""} ${className}`.trim()}
      aria-label={ariaLabel}
      onClick={() => !advanceDisabled && onAdvance()}
    >
      {developerText && <DeveloperTextScope scopeId={developerText.scopeId} entries={developerText.entries} />}
      <div className="dialogue-stage">
        {portrait && <div className="dialogue-portrait">{portrait}</div>}
        {speaker && <span className="dialogue-speaker">{speaker}</span>}
        <div
          className={`dialogue-box${hideMessageFrame ? " dialogue-box-inert" : ""}`}
          aria-hidden={hideMessageFrame || undefined}
          onClick={(event) => {
            event.stopPropagation();
            if (!advanceDisabled) onAdvance();
          }}
        >
          <span className="dialogue-text">{message}</span>
        </div>
      </div>

      <div
        className="dialogue-choices"
        onClick={(event) => {
          event.stopPropagation();
          if (!choices) onAdvance();
        }}
      >
        {choices}
      </div>
    </section>
  );
}
