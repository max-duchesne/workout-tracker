"use client";

import { useEffect } from "react";

const MIN_MS = 100; // keep a quick tap visible for at least this long
const SLOP_PX = 8; // moved further than this: scrolling or swiping, not pressing
const SINK_PX = 10; // how much narrower a pressed button gets
const SPRING_MS = 350; // a little longer than the spring back in globals.css

/**
 * Marks the button or link under the finger with `data-pressed`, which globals.css and
 * the `pressed:` variant style. Unlike `:active`, it starts the moment the finger lands,
 * lasts long enough to see, and lets go as soon as the touch turns into a scroll.
 * `data-touched` stays on until the button is back to full size.
 */
export function PressFeedback() {
  useEffect(() => {
    let current: { el: HTMLElement; x: number; y: number; at: number } | null = null;
    const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

    function release(delay: number) {
      if (!current) return;
      const { el } = current;
      current = null;
      const letGo = () => {
        el.removeAttribute("data-pressed");
        timers.set(el, setTimeout(() => el.removeAttribute("data-touched"), SPRING_MS));
      };
      timers.set(el, setTimeout(letGo, Math.max(0, delay)));
    }
    function onDown(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0 || !(e.target instanceof Element)) return;
      const el = e.target.closest<HTMLElement>("button:enabled, a[href]");
      if (!el) return;
      clearTimeout(timers.get(el));
      // Sink by a fixed depth, so wide and small buttons feel alike.
      el.style.setProperty("--press", String(Math.max(0.9, 1 - SINK_PX / el.offsetWidth)));
      el.setAttribute("data-touched", "");
      el.setAttribute("data-pressed", "");
      current = { el, x: e.clientX, y: e.clientY, at: performance.now() };
    }
    function onMove(e: PointerEvent) {
      if (current && Math.hypot(e.clientX - current.x, e.clientY - current.y) > SLOP_PX) release(0);
    }
    function onUp() {
      if (current) release(MIN_MS - (performance.now() - current.at));
    }
    const onCancel = () => release(0);

    const options = { capture: true, passive: true };
    document.addEventListener("pointerdown", onDown, options);
    document.addEventListener("pointermove", onMove, options);
    document.addEventListener("pointerup", onUp, options);
    document.addEventListener("pointercancel", onCancel, options);
    return () => {
      document.removeEventListener("pointerdown", onDown, options);
      document.removeEventListener("pointermove", onMove, options);
      document.removeEventListener("pointerup", onUp, options);
      document.removeEventListener("pointercancel", onCancel, options);
    };
  }, []);
  return null;
}
