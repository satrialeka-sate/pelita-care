import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE = "input:not([disabled]), button:not([disabled])";

/**
 * Keyboard behaviour of a modal dialog: focus moves to its first button,
 * Tab stays inside, Escape calls onEscape. With nested dialogs only the
 * active (topmost) one listens.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, onEscape: () => void, active = true) {
  const escape = useRef(onEscape);
  useEffect(() => {
    escape.current = onEscape;
  });

  useEffect(() => {
    if (!active) return;
    const dialog = ref.current!;
    dialog.querySelector<HTMLElement>("button:not([disabled])")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") escape.current();
      if (event.key !== "Tab") return;
      const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active, ref]);
}
