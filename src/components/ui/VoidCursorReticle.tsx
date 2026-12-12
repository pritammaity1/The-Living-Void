import { useEffect, useRef } from "react";

export interface VoidCursorReticleProps {
  enabled: boolean;
}

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, select, textarea, [data-ui-interactive="true"]';
const CHARGE_RADIUS = 16;
const CHARGE_CIRCUMFERENCE = 2 * Math.PI * CHARGE_RADIUS;

/**
 * Context-morphing optical magnetic cursor with live SVG radial hold-charge gauge.
 * Runs exclusively via DOM refs & RAF to keep frame timings under 0.1ms.
 */
export function VoidCursorReticle({ enabled }: VoidCursorReticleProps) {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const chargeArcRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return;
    }

    const dot = dotRef.current;
    const ring = ringRef.current;
    const tag = tagRef.current;
    const chargeArc = chargeArcRef.current;
    if (!dot || !ring || !tag || !chargeArc) {
      return;
    }

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.5;
    let ringX = targetX;
    let ringY = targetY;
    let ringScale = 1;
    let targetScale = 1;
    let isVisible = false;
    let isHoverInteractive = false;
    let hoverElement: Element | null = null;
    let isPressed = false;
    let pressStartMs = 0;
    let chargeVisual = 0;
    let lastEventTarget: EventTarget | null = null;
    let lastTagText = "";
    let pulseScale = 0;
    let rafId = 0;

    const applyVisibility = (visible: boolean) => {
      isVisible = visible;
      const value = visible ? "1" : "0";
      dot.style.opacity = value;
      ring.style.opacity = value;
      if (!visible) {
        tag.style.opacity = "0";
      }
    };

    const setTagText = (nextText: string) => {
      if (nextText !== lastTagText) {
        lastTagText = nextText;
        tag.textContent = nextText;
      }
      tag.style.opacity = isVisible && nextText ? "1" : "0";
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        applyVisibility(false);
        return;
      }

      targetX = event.clientX;
      targetY = event.clientY;

      if (event.target !== lastEventTarget) {
        lastEventTarget = event.target;
        const target = event.target as Element | null;
        const matched = target?.closest(INTERACTIVE_SELECTOR) ?? null;
        hoverElement = matched;
        const hovering = Boolean(matched);
        if (hovering !== isHoverInteractive) {
          isHoverInteractive = hovering;
          targetScale = hovering ? 1.44 : 1;
          ring.dataset.hover = hovering ? "true" : "false";
          dot.dataset.hover = hovering ? "true" : "false";
        }
      }

      if (!isVisible) {
        ringX = targetX;
        ringY = targetY;
        applyVisibility(true);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        return;
      }
      isPressed = true;
      pressStartMs = performance.now();
      pulseScale = 0.62;
      ring.dataset.pressed = "true";
    };

    const handlePointerUp = () => {
      isPressed = false;
      ring.dataset.pressed = "false";
      ring.dataset.charging = "false";
    };

    const handlePointerLeave = () => {
      isPressed = false;
      ring.dataset.pressed = "false";
      ring.dataset.charging = "false";
      applyVisibility(false);
    };

    const tick = (now: number) => {
      let goalRingX = targetX;
      let goalRingY = targetY;

      if (isHoverInteractive && hoverElement?.isConnected) {
        const rect = hoverElement.getBoundingClientRect();
        if (rect.width > 0 && rect.width < 260 && rect.height < 120) {
          const cx = rect.left + rect.width * 0.5;
          const cy = rect.top + rect.height * 0.5;
          goalRingX = targetX + (cx - targetX) * 0.22;
          goalRingY = targetY + (cy - targetY) * 0.22;
        }
      }

      ringX += (goalRingX - ringX) * 0.22;
      ringY += (goalRingY - ringY) * 0.22;
      pulseScale *= 0.84;

      const isHoldingField =
        isPressed && !isHoverInteractive && now - pressStartMs > 150;
      ring.dataset.charging = isHoldingField ? "true" : "false";

      const targetCharge = isHoldingField
        ? Math.min(1, Math.max(0, (now - pressStartMs - 150) / 880))
        : 0;
      chargeVisual += (targetCharge - chargeVisual) * (isHoldingField ? 0.25 : 0.35);

      const offset = CHARGE_CIRCUMFERENCE * (1 - chargeVisual);
      chargeArc.style.strokeDashoffset = offset.toFixed(2);
      chargeArc.style.opacity = chargeVisual > 0.02 ? "1" : "0";

      const chargeScale = isHoldingField ? 0.16 + chargeVisual * 0.22 : 0;
      const desiredScale = targetScale + pulseScale + chargeScale;
      ringScale += (desiredScale - ringScale) * 0.24;

      // Never render cursor tag badges over buttons/controls so labels remain unobstructed
      if (isVisible) {
        if (isHoverInteractive) {
          setTagText("");
        } else if (isHoldingField) {
          setTagText("CHARGING · RELEASE");
        } else {
          const minDim = Math.min(window.innerWidth, window.innerHeight);
          const distCore = Math.hypot(
            targetX - window.innerWidth * 0.54,
            targetY - window.innerHeight * 0.48,
          );
          setTagText(distCore < minDim * 0.24 ? "HOLD · DRAG" : "");
        }
      }

      dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${ringScale.toFixed(3)})`;
      tag.style.transform = `translate3d(${ringX + 18}px, ${ringY - 12}px, 0)`;

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave, {
      passive: true,
    });

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [enabled]);

  if (!enabled) {
    return null;
  }

  return (
    <div className="void-cursor" aria-hidden="true">
      <div ref={ringRef} className="void-cursor__ring">
        <svg className="void-cursor__charge" viewBox="0 0 36 36" fill="none">
          <circle
            ref={chargeArcRef}
            className="void-cursor__charge-arc"
            cx="18"
            cy="18"
            r={CHARGE_RADIUS}
            strokeDasharray={CHARGE_CIRCUMFERENCE}
            strokeDashoffset={CHARGE_CIRCUMFERENCE}
          />
        </svg>
      </div>
      <div ref={dotRef} className="void-cursor__dot" />
      <div ref={tagRef} className="void-cursor__tag" />
    </div>
  );
}
