import type { ConversationCommandId } from "./conversation";
import type { ConversationRuntime } from "./runtime";

export type TouchRegion = "head" | "mouth" | "body";
export type PortraitTouchAction = "touch-subtle" | "touch-gentle" | "touch-hug" | "touch-kiss" | "touch-erotic";

export const PORTRAIT_LONG_PRESS_MS = 450;
export const PORTRAIT_TAP_MOVEMENT_TOLERANCE_PX = 12;
export const PORTRAIT_EROTIC_DRAG_THRESHOLD_PX = 28;

/** Temporary shared geometry until character-specific final portraits are produced. */
export const PROTOTYPE_PORTRAIT_TOUCH_MASK_PATH = "assets/characters/03/portraits/0/touch-mask.png";

export function portraitTouchMaskAssetPath(_characterId: string, _portraitVariant: string) {
  return PROTOTYPE_PORTRAIT_TOUCH_MASK_PATH;
}

export const portraitTouchActionMetadata: Readonly<Record<PortraitTouchAction, {
  readonly label: string;
  readonly commandId: ConversationCommandId | null;
}>> = {
  "touch-subtle": { label: "さりげなく触れる", commandId: "touch:subtle" },
  "touch-gentle": { label: "やさしく触れる", commandId: "touch:gentle" },
  "touch-hug": { label: "抱きしめる", commandId: "touch:hug" },
  "touch-kiss": { label: "キス", commandId: "touch:kiss" },
  // The replacement gameplay result is intentionally not implemented yet.
  "touch-erotic": { label: "いやらしく\n触れる", commandId: null },
};

const portraitTouchLayers = new Set(["approach", "talk", "compliment", "love", "tease"]);

export function isPortraitTouchLayer(commandLayer: ConversationRuntime["commandLayer"]): boolean {
  return commandLayer !== undefined && portraitTouchLayers.has(commandLayer);
}

export function isPortraitTouchEnabled(conversation: Pick<ConversationRuntime, "commandLayer" | "commandReady" | "departure">): boolean {
  return conversation.commandReady
    && (conversation.departure === undefined || conversation.departure === "extended")
    && isPortraitTouchLayer(conversation.commandLayer);
}

export function pointerDistance(startX: number, startY: number, currentX: number, currentY: number): number {
  return Math.hypot(currentX - startX, currentY - startY);
}

export function touchRegionFromMaskPixel(red: number, green: number, blue: number, alpha: number): TouchRegion | null {
  if (alpha < 32) return null;
  // Mouth is intentionally checked first so a red mouth pixel can never be
  // swallowed by a broader conceptual head region.
  if (red >= 200 && green < 80 && blue < 80) return "mouth";
  if (green >= 200 && red < 80 && blue < 80) return "head";
  if (red >= 200 && green >= 200 && blue < 80) return "body";
  return null;
}

export interface MaskCoordinateInput {
  readonly clientX: number;
  readonly clientY: number;
  readonly rect: Pick<DOMRect, "left" | "top" | "width" | "height">;
  readonly maskWidth: number;
  readonly maskHeight: number;
}

export function mapPointerToMaskPixel({
  clientX,
  clientY,
  rect,
  maskWidth,
  maskHeight,
}: MaskCoordinateInput): { x: number; y: number } | null {
  if (rect.width <= 0 || rect.height <= 0 || maskWidth <= 0 || maskHeight <= 0) return null;
  const normalizedX = (clientX - rect.left) / rect.width;
  const normalizedY = (clientY - rect.top) / rect.height;
  if (normalizedX < 0 || normalizedX > 1 || normalizedY < 0 || normalizedY > 1) return null;
  return {
    x: Math.min(maskWidth - 1, Math.floor(normalizedX * maskWidth)),
    y: Math.min(maskHeight - 1, Math.floor(normalizedY * maskHeight)),
  };
}

export function longPressActionForRegion(
  region: TouchRegion | null,
  movementDistance: number,
): PortraitTouchAction | null {
  if (region === "mouth") return "touch-kiss";
  if (region === "head") return "touch-gentle";
  if (region === "body") {
    return movementDistance >= PORTRAIT_EROTIC_DRAG_THRESHOLD_PX
      ? "touch-erotic"
      : "touch-hug";
  }
  return null;
}

export function replacePendingTouchAction(
  _current: PortraitTouchAction | null,
  next: PortraitTouchAction,
): PortraitTouchAction {
  return next;
}

export function pointerReleaseTapAction(input: {
  readonly elapsedMs: number;
  readonly movementDistance: number;
  readonly longPressEstablished: boolean;
}): PortraitTouchAction | null {
  if (input.longPressEstablished || input.elapsedMs >= PORTRAIT_LONG_PRESS_MS) return null;
  return input.movementDistance <= PORTRAIT_TAP_MOVEMENT_TOLERANCE_PX
    ? "touch-subtle"
    : null;
}
