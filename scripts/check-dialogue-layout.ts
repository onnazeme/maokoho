import { getDialogueLayoutCheckEvents } from "../src/game/encounters";
import { validateEventDefinition } from "../src/game/eventEngine";

const events = getDialogueLayoutCheckEvents();

const errors = events
  .map((event) => validateEventDefinition(event))
  .filter((error): error is string => error !== null);

if (errors.length > 0) {
  console.error("Dialogue layout validation failed:\n" + errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Dialogue layout validation passed for ${events.length} event(s).`);
}
