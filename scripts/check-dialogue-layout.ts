import { readFileSync } from "node:fs";
import { getDialogueLayoutCheckEvents } from "../src/game/encounters";
import { validateEventDefinition } from "../src/game/eventEngine";

const events = getDialogueLayoutCheckEvents();
const dialogueLayoutSource = readFileSync(new URL("../src/components/DialogueLayout.tsx", import.meta.url), "utf8");
const stylesSource = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

const errors = events
  .map((event) => validateEventDefinition(event))
  .filter((error): error is string => error !== null);

if (!dialogueLayoutSource.includes('advanceDisabled ? "is-advance-disabled" : "is-advance-enabled"')) {
  errors.push("DialogueLayout must expose whether blank-area advance is currently enabled.");
}
if (!stylesSource.includes(".dialogue-screen.is-advance-enabled") || !stylesSource.includes("cursor: inherit;")) {
  errors.push("Dialogue cursor styling must show a pointer only while blank-area advance is enabled.");
}
if (!/\.dialogue-text \.event-page-line\s*\{[^}]*overflow-wrap:\s*normal;[^}]*white-space:\s*nowrap;[^}]*word-break:\s*keep-all;/su.test(stylesSource)) {
  errors.push("Formal dialogue lines must preserve authored line breaks without browser wrapping.");
}

if (errors.length > 0) {
  console.error("Dialogue layout validation failed:\n" + errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Dialogue layout validation passed for ${events.length} event(s).`);
}
