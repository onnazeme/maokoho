import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { assetUrl } from "../game/assets";
import {
  PORTRAIT_LONG_PRESS_MS,
  longPressActionForRegion,
  mapPointerToMaskPixel,
  pointerDistance,
  pointerReleaseTapAction,
  portraitTouchMaskAssetPath,
  replacePendingTouchAction,
  touchRegionFromMaskPixel,
  type PortraitTouchAction,
  type TouchRegion,
} from "../game/portraitTouch";

interface InteractiveConversationPortraitProps {
  readonly characterId: string;
  readonly portraitVariant: string;
  readonly portraitImage?: string;
  readonly portraitLabel: string;
  readonly portraitStyle: CSSProperties;
  readonly enabled: boolean;
  readonly pendingAction: PortraitTouchAction | null;
  readonly pendingActionLabel: string | null;
  readonly subtleActionLabel: string;
  readonly actionAvailability: Readonly<Record<PortraitTouchAction, boolean>>;
  readonly onPendingActionChange: (action: PortraitTouchAction | null) => void;
  readonly onAction: (action: PortraitTouchAction) => void;
}

interface ActivePortraitPointer {
  readonly pointerId: number;
  readonly startedAt: number;
  readonly startX: number;
  readonly startY: number;
  readonly startRegion: TouchRegion | null;
  currentX: number;
  currentY: number;
  longPressEstablished: boolean;
}

function regionAtPointer(
  imageData: ImageData | null,
  element: HTMLElement,
  clientX: number,
  clientY: number,
): TouchRegion | null {
  if (!imageData) return null;
  const point = mapPointerToMaskPixel({
    clientX,
    clientY,
    rect: element.getBoundingClientRect(),
    maskWidth: imageData.width,
    maskHeight: imageData.height,
  });
  if (!point) return null;
  const offset = (point.y * imageData.width + point.x) * 4;
  return touchRegionFromMaskPixel(
    imageData.data[offset] ?? 0,
    imageData.data[offset + 1] ?? 0,
    imageData.data[offset + 2] ?? 0,
    imageData.data[offset + 3] ?? 0,
  );
}

export default function InteractiveConversationPortrait({
  characterId,
  portraitVariant,
  portraitImage,
  portraitLabel,
  portraitStyle,
  enabled,
  pendingAction,
  pendingActionLabel,
  subtleActionLabel,
  actionAvailability,
  onPendingActionChange,
  onAction,
}: InteractiveConversationPortraitProps) {
  const [maskImageData, setMaskImageData] = useState<ImageData | null>(null);
  const activePointerRef = useRef<ActivePortraitPointer | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const clearActivePointer = () => {
    clearLongPressTimer();
    activePointerRef.current = null;
  };

  const proposeLongPressAction = (pointer: ActivePortraitPointer) => {
    const action = longPressActionForRegion(
      pointer.startRegion,
      pointerDistance(pointer.startX, pointer.startY, pointer.currentX, pointer.currentY),
    );
    if (action) onPendingActionChange(replacePendingTouchAction(pendingAction, action));
  };

  useEffect(() => {
    setMaskImageData(null);
    if (!enabled) return;
    let cancelled = false;
    const maskImage = new Image();
    maskImage.onload = () => {
      if (cancelled || maskImage.naturalWidth <= 0 || maskImage.naturalHeight <= 0) return;
      const canvas = document.createElement("canvas");
      canvas.width = maskImage.naturalWidth;
      canvas.height = maskImage.naturalHeight;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      context.drawImage(maskImage, 0, 0);
      setMaskImageData(context.getImageData(0, 0, canvas.width, canvas.height));
    };
    maskImage.onerror = () => {
      if (!cancelled) setMaskImageData(null);
    };
    maskImage.src = assetUrl(portraitTouchMaskAssetPath(characterId, portraitVariant));
    return () => {
      cancelled = true;
      maskImage.onload = null;
      maskImage.onerror = null;
    };
  }, [characterId, enabled, portraitVariant]);

  useEffect(() => {
    if (enabled) return;
    clearActivePointer();
  }, [enabled]);

  useEffect(() => () => clearActivePointer(), []);

  const handlePointerDown = (event: PointerEvent<HTMLSpanElement>) => {
    event.stopPropagation();
    if (!enabled || !event.isPrimary || activePointerRef.current !== null) return;
    event.preventDefault();
    const pointer: ActivePortraitPointer = {
      pointerId: event.pointerId,
      startedAt: performance.now(),
      startX: event.clientX,
      startY: event.clientY,
      currentX: event.clientX,
      currentY: event.clientY,
      startRegion: regionAtPointer(maskImageData, event.currentTarget, event.clientX, event.clientY),
      longPressEstablished: false,
    };
    activePointerRef.current = pointer;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture may be unavailable for a pointer that ended immediately.
    }
    clearLongPressTimer();
    longPressTimerRef.current = window.setTimeout(() => {
      const activePointer = activePointerRef.current;
      if (!activePointer || activePointer.pointerId !== pointer.pointerId) return;
      activePointer.longPressEstablished = true;
      proposeLongPressAction(activePointer);
      longPressTimerRef.current = null;
    }, PORTRAIT_LONG_PRESS_MS);
  };

  const handlePointerMove = (event: PointerEvent<HTMLSpanElement>) => {
    const pointer = activePointerRef.current;
    if (!pointer || pointer.pointerId !== event.pointerId || !event.isPrimary) return;
    event.stopPropagation();
    event.preventDefault();
    pointer.currentX = event.clientX;
    pointer.currentY = event.clientY;
    if (pointer.longPressEstablished && pointer.startRegion === "body") {
      proposeLongPressAction(pointer);
    }
  };

  const handlePointerUp = (event: PointerEvent<HTMLSpanElement>) => {
    const pointer = activePointerRef.current;
    event.stopPropagation();
    if (!pointer || pointer.pointerId !== event.pointerId || !event.isPrimary) return;
    event.preventDefault();
    pointer.currentX = event.clientX;
    pointer.currentY = event.clientY;
    const elapsedMs = performance.now() - pointer.startedAt;
    const movementDistance = pointerDistance(pointer.startX, pointer.startY, pointer.currentX, pointer.currentY);
    clearLongPressTimer();
    if (!pointer.longPressEstablished && elapsedMs >= PORTRAIT_LONG_PRESS_MS) {
      pointer.longPressEstablished = true;
      proposeLongPressAction(pointer);
    }
    const tapAction = pointerReleaseTapAction({
      elapsedMs,
      movementDistance,
      longPressEstablished: pointer.longPressEstablished,
    });
    activePointerRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // The browser may already have released capture.
    }
    if (tapAction) {
      onPendingActionChange(null);
      if (actionAvailability[tapAction]) onAction(tapAction);
    }
  };

  const handlePointerCancel = (event: PointerEvent<HTMLSpanElement>) => {
    event.stopPropagation();
    if (activePointerRef.current?.pointerId === event.pointerId) clearActivePointer();
  };

  const handleKeyboardAction = (event: KeyboardEvent<HTMLSpanElement>) => {
    if (!enabled || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    event.stopPropagation();
    onPendingActionChange(null);
    if (actionAvailability["touch-subtle"]) onAction("touch-subtle");
  };

  const candidateDisabled = pendingAction === null || !actionAvailability[pendingAction];

  return (
    <span
      className={`dialogue-portrait-face interactive-conversation-portrait ${portraitImage ? "has-image" : ""} ${enabled ? "is-touch-enabled" : ""} ${pendingAction ? "has-pending-touch" : ""}`}
      style={portraitStyle}
      role={enabled ? "button" : undefined}
      aria-label={enabled ? subtleActionLabel : undefined}
      aria-disabled={enabled ? !actionAvailability["touch-subtle"] : undefined}
      tabIndex={enabled ? 0 : -1}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onLostPointerCapture={(event) => {
        if (activePointerRef.current?.pointerId === event.pointerId) clearActivePointer();
      }}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onKeyDown={handleKeyboardAction}
      onDragStart={(event) => event.preventDefault()}
    >
      {!portraitImage && portraitLabel}
      {pendingAction && pendingActionLabel && (
        <button
          type="button"
          className="portrait-touch-candidate"
          disabled={candidateDisabled}
          onPointerDown={(event) => event.stopPropagation()}
          onPointerMove={(event) => event.stopPropagation()}
          onPointerUp={(event) => event.stopPropagation()}
          onPointerCancel={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (candidateDisabled) return;
            const action = pendingAction;
            onPendingActionChange(null);
            onAction(action);
          }}
        >
          {pendingActionLabel}
        </button>
      )}
    </span>
  );
}
