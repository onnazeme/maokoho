import type { ReactNode } from "react";

interface DialogueLayoutProps {
  className?: string;
  ariaLabel?: string;
  portrait?: ReactNode;
  speaker?: ReactNode;
  message: ReactNode;
  choices?: ReactNode;
  onAdvance: () => void;
  advanceDisabled?: boolean;
}

export default function DialogueLayout({
  className = "",
  ariaLabel,
  portrait,
  speaker,
  message,
  choices,
  onAdvance,
  advanceDisabled = false,
}: DialogueLayoutProps) {
  return (
    <section
      className={`dialogue-screen ${className}`.trim()}
      aria-label={ariaLabel}
      onClick={() => !advanceDisabled && onAdvance()}
    >
      <div className="dialogue-stage">
        {portrait && <div className="dialogue-portrait">{portrait}</div>}
        {speaker && <span className="dialogue-speaker">{speaker}</span>}
        <div
          className="dialogue-box"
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
