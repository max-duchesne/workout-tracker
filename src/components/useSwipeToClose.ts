"use client";

import { useRef, type MouseEvent, type PointerEvent } from "react";

const START_PX = 8; // movement before a touch counts as a drag, not a tap
const CLOSE_PX = 110; // dragged this far: close on release
const FLICK = 0.5; // or released moving down at least this fast (px/ms)
const CLOSE_MS = 200;
const EASE = "cubic-bezier(.32,.72,0,1)";

type Drag = {
  id: number;
  startX: number;
  startY: number;
  lastY: number;
  lastT: number;
  velocity: number;
  active: boolean;
};

/**
 * Swipe-down-to-close for bottom sheets. Attach `sheetRef` and `backdropRef`, and
 * spread `dragProps` on the area that should respond to the swipe. That area needs
 * `touch-none`, or the browser scrolls the page behind instead. Mark a scrolling list
 * inside it with `data-sheet-scroll` so dragging there scrolls rather than closes.
 */
export function useSwipeToClose(onClose: () => void) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const swallowClick = useRef(false);

  // Styles are set directly so the sheet tracks the finger without re-rendering.
  function moveTo(offset: string, dim: number, transition: string) {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (sheet) {
      sheet.style.animation = "none";
      sheet.style.transition = transition && `transform ${transition}`;
      sheet.style.transform = `translateY(${offset})`;
    }
    if (backdrop) {
      backdrop.style.animation = "none";
      backdrop.style.transition = transition && `opacity ${transition}`;
      backdrop.style.opacity = String(dim);
    }
  }

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    swallowClick.current = false;
    if (e.target instanceof Element && e.target.closest("[data-sheet-scroll]")) return;
    drag.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastY: e.clientY,
      lastT: e.timeStamp,
      velocity: 0,
      active: false,
    };
  }

  function onPointerMove(e: PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    if (e.buttons === 0) {
      drag.current = null; // a mouse let go outside the sheet, so we never saw it
      return;
    }
    const dy = e.clientY - d.startY;
    if (!d.active) {
      const dx = Math.abs(e.clientX - d.startX);
      if (Math.max(dx, Math.abs(dy)) < START_PX) return;
      if (dy < dx) {
        drag.current = null; // sideways or upward: not a close gesture
        return;
      }
      d.active = true;
      swallowClick.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.velocity = (e.clientY - d.lastY) / dt;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    const offset = Math.max(0, dy);
    const height = sheetRef.current?.offsetHeight || 1;
    moveTo(`${offset}px`, Math.max(0, 1 - offset / height), "");
  }

  function onPointerEnd(e: PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    if (!d.active) return;
    const paused = e.timeStamp - d.lastT > 100; // held still before letting go
    const flicked = !paused && d.velocity > FLICK;
    const pulledBack = !paused && d.velocity < -FLICK;
    const far = e.clientY - d.startY > CLOSE_PX;
    if (e.type === "pointerup" && (flicked || (far && !pulledBack))) {
      moveTo("100%", 0, `${CLOSE_MS}ms ease-out`);
      setTimeout(onClose, CLOSE_MS);
    } else {
      moveTo("0", 1, `.28s ${EASE}`);
    }
  }

  /** A drag that began on a button shouldn't also press it. */
  function onClickCapture(e: MouseEvent<HTMLElement>) {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    e.preventDefault();
    e.stopPropagation();
  }

  return {
    sheetRef,
    backdropRef,
    dragProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onClickCapture,
    },
  };
}
