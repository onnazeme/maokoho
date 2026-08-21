import { getDialogueLayoutCheckEvents } from "../src/game/encounters";
import { PROLOGUE_EVENT_ID, getOpeningEventDefinition } from "../src/content/story/opening";
import { validateEventDefinition } from "../src/game/eventEngine";

const events = [
  ...getDialogueLayoutCheckEvents(),
  getOpeningEventDefinition(PROLOGUE_EVENT_ID, "あいうえおかき"),
].filter((event): event is NonNullable<typeof event> => event !== null);

const errors = events
  .map((event) => validateEventDefinition(event))
  .filter((error): error is string => error !== null);

if (errors.length > 0) {
  console.error("Dialogue layout validation failed:\n" + errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Dialogue layout validation passed for ${events.length} event(s).`);
}
