import type { ReactNode } from "react";
import type { DialogueTextRun } from "../game/dialogue";

interface DialoguePageContentProps {
  lines: DialogueTextRun[][];
  renderRun: (run: DialogueTextRun, lineIndex: number, runIndex: number) => ReactNode;
}

export default function DialoguePageContent({
  lines,
  renderRun,
}: DialoguePageContentProps) {
  return (
    <>
      {lines.map((line, lineIndex) => (
        <span className="event-page-line" key={lineIndex}>
          {line.map((run, runIndex) => renderRun(run, lineIndex, runIndex))}
        </span>
      ))}
    </>
  );
}
