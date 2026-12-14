import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  approachConversationCommands,
  conversationCommandsForLayer,
  parentConversationLayer,
  rootConversationCommands,
} from "../src/game/conversationMenu";
import {
  PORTRAIT_EROTIC_DRAG_THRESHOLD_PX,
  PORTRAIT_LONG_PRESS_MS,
  PORTRAIT_TAP_MOVEMENT_TOLERANCE_PX,
  PROTOTYPE_PORTRAIT_TOUCH_MASK_PATH,
  isPortraitTouchEnabled,
  isPortraitTouchLayer,
  longPressActionForRegion,
  mapPointerToMaskPixel,
  pointerReleaseTapAction,
  portraitTouchActionMetadata,
  portraitTouchMaskAssetPath,
  replacePendingTouchAction,
  touchRegionFromMaskPixel,
} from "../src/game/portraitTouch";
import { isConversationCommandAvailable } from "../src/game/conversation";
import { createInitialGameState } from "../src/game/state";

assert.deepEqual(
  rootConversationCommands.map(({ id, label }) => [id, label]),
  [
    ["approach", "口説く"],
    ["invite", "誘う"],
    ["reveal", "正体を明かす"],
    ["magic", "魔力"],
    ["end", "‐ やめる ‐"],
  ],
  "root command hierarchy must expose 口説く and must not expose おしゃべり",
);
assert.deepEqual(
  approachConversationCommands.map(({ id, label }) => [id, label]),
  [
    ["talk", "おしゃべり"],
    ["compliment", "褒める"],
    ["love", "愛を伝える"],
    ["tease", "イジワル"],
    ["approach-undress-hold", "調教する"],
    ["back", "戻る"],
  ],
  "口説く must own the fixed six-command hierarchy without a visible 触れる menu",
);
assert.equal(conversationCommandsForLayer("root"), rootConversationCommands);
assert.equal(conversationCommandsForLayer("approach"), approachConversationCommands);
assert.equal(parentConversationLayer("talk"), "approach");
assert.equal(parentConversationLayer("compliment"), "approach");
assert.equal(parentConversationLayer("love"), "approach");
assert.equal(parentConversationLayer("tease"), "approach");
assert.equal(parentConversationLayer("approach"), "root");

for (const layer of ["approach", "talk", "compliment", "love", "tease"] as const) {
  assert.equal(isPortraitTouchLayer(layer), true, `${layer} must remain inside the touch-enabled subtree`);
  assert.equal(
    isPortraitTouchEnabled({ commandLayer: layer, commandReady: true }),
    true,
    `${layer} must accept portrait gestures while command-ready`,
  );
}
assert.equal(isPortraitTouchLayer("root"), false);
assert.equal(isPortraitTouchEnabled({ commandLayer: "root", commandReady: true }), false);
assert.equal(isPortraitTouchEnabled({ commandLayer: "talk", commandReady: false }), false);
assert.equal(isPortraitTouchEnabled({ commandLayer: "talk", commandReady: true, departure: "offer" }), false);
assert.equal(isPortraitTouchEnabled({ commandLayer: "approach", commandReady: true, departure: "extended" }), true);

assert.equal(portraitTouchActionMetadata["touch-subtle"].commandId, "touch:subtle");
const unlimitedTouchState = createInitialGameState();
unlimitedTouchState.characters["03"].daily.commandCounts["touch:subtle"] = 3;
assert.equal(
  isConversationCommandAvailable(unlimitedTouchState.characters["03"], portraitTouchActionMetadata["touch-subtle"].commandId!),
  true,
  "portrait tap must remain available after three subtle touches",
);
assert.equal(portraitTouchActionMetadata["touch-gentle"].commandId, "touch:gentle");
assert.equal(portraitTouchActionMetadata["touch-hug"].commandId, "touch:hug");
assert.equal(portraitTouchActionMetadata["touch-kiss"].commandId, "touch:kiss");
assert.equal(
  portraitTouchActionMetadata["touch-erotic"].commandId,
  null,
  "touch-erotic must remain a disabled UI candidate until its gameplay resolver exists",
);
assert.equal(
  portraitTouchActionMetadata["touch-erotic"].label,
  "いやらしく\n触れる",
  "touch-erotic must keep its authored two-line label",
);

for (const [characterId, variants] of [["03", ["0", "1"]], ["04", ["0", "1", "2"]], ["future-character", ["0"]]] as const) {
  for (const variant of variants) {
    assert.equal(
      portraitTouchMaskAssetPath(characterId, variant),
      PROTOTYPE_PORTRAIT_TOUCH_MASK_PATH,
      `${characterId} variant ${variant} must use the shared prototype mask`,
    );
  }
}

assert.equal(touchRegionFromMaskPixel(255, 0, 0, 255), "mouth");
assert.equal(touchRegionFromMaskPixel(0, 255, 0, 255), "head");
assert.equal(touchRegionFromMaskPixel(255, 255, 0, 255), "body");
assert.equal(touchRegionFromMaskPixel(0, 0, 0, 0), null);

const scaledRect = { left: 100, top: 50, width: 200, height: 200 };
assert.deepEqual(
  mapPointerToMaskPixel({ clientX: 150, clientY: 100, rect: scaledRect, maskWidth: 400, maskHeight: 400 }),
  { x: 100, y: 100 },
  "CSS-scaled pointer coordinates must normalize into mask pixels",
);
assert.deepEqual(
  mapPointerToMaskPixel({ clientX: 300, clientY: 250, rect: scaledRect, maskWidth: 400, maskHeight: 400 }),
  { x: 399, y: 399 },
  "the lower-right edge must clamp to the final mask pixel",
);
assert.deepEqual(
  mapPointerToMaskPixel({ clientX: 88, clientY: 98, rect: { left: 0, top: 10, width: 176, height: 176 }, maskWidth: 400, maskHeight: 400 }),
  { x: 200, y: 200 },
  "the short-viewport portrait size must retain the same normalized mask mapping",
);
assert.equal(
  mapPointerToMaskPixel({ clientX: 99, clientY: 100, rect: scaledRect, maskWidth: 400, maskHeight: 400 }),
  null,
  "captured pointer movement outside the portrait must not sample a mask pixel",
);

assert.equal(longPressActionForRegion("head", 0), "touch-gentle");
assert.equal(longPressActionForRegion("mouth", 0), "touch-kiss");
assert.equal(longPressActionForRegion("body", PORTRAIT_EROTIC_DRAG_THRESHOLD_PX - 1), "touch-hug");
assert.equal(longPressActionForRegion("body", PORTRAIT_EROTIC_DRAG_THRESHOLD_PX), "touch-erotic");
assert.equal(longPressActionForRegion(null, 0), null, "missing masks must not invent a body region");

let pending = replacePendingTouchAction(null, "touch-kiss");
pending = replacePendingTouchAction(pending, "touch-gentle");
assert.equal(pending, "touch-gentle", "a new long-press candidate must replace the previous candidate");
pending = replacePendingTouchAction(pending, "touch-hug");
pending = replacePendingTouchAction(pending, "touch-erotic");
assert.equal(pending, "touch-erotic", "body drag must replace hug rather than stacking candidates");

assert.equal(
  pointerReleaseTapAction({ elapsedMs: PORTRAIT_LONG_PRESS_MS - 1, movementDistance: PORTRAIT_TAP_MOVEMENT_TOLERANCE_PX, longPressEstablished: false }),
  "touch-subtle",
  "tap must execute only when the pointer is released within both thresholds",
);
assert.equal(
  pointerReleaseTapAction({ elapsedMs: PORTRAIT_LONG_PRESS_MS, movementDistance: 0, longPressEstablished: false }),
  null,
  "long-press duration must never fall through into a tap",
);
assert.equal(
  pointerReleaseTapAction({ elapsedMs: 100, movementDistance: PORTRAIT_TAP_MOVEMENT_TOLERANCE_PX + 1, longPressEstablished: false }),
  null,
);
assert.equal(
  pointerReleaseTapAction({ elapsedMs: 100, movementDistance: 0, longPressEstablished: true }),
  null,
  "an established long press must never double-fire as a tap on pointerup",
);

const maskPng = readFileSync(new URL(`../public/${PROTOTYPE_PORTRAIT_TOUCH_MASK_PATH}`, import.meta.url));
assert.equal(maskPng.subarray(1, 4).toString("ascii"), "PNG");
assert.equal(maskPng.readUInt32BE(16), 400);
assert.equal(maskPng.readUInt32BE(20), 400);
const stylesSource = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
assert.match(
  stylesSource,
  /\.portrait-touch-candidate\s*\{[^}]*white-space:\s*pre-line;/su,
  "portrait touch candidates must preserve authored line breaks",
);
const choiceButtonRule = stylesSource.match(/^\.dialogue-choice-grid button\s*\{([^}]*)\}/mu)?.[1] ?? "";
assert.match(choiceButtonRule, /max-height:\s*var\(--dialogue-choice-row-height\);/u);
assert.match(choiceButtonRule, /padding:\s*2px\s+10px;/u, "choice buttons must keep their fixed height while fitting two authored lines");
assert.match(choiceButtonRule, /line-height:\s*1\.2;/u, "choice buttons must keep two authored lines inside the fixed row height");

console.log("Portrait touch validation passed.");
