"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "./button";

type TriggerProps = { className?: string; children: ReactNode };

/**
 * Menu row button that opens the "Under Construction" modal (PRD 3, 4).
 * Owns its own open state so the surrounding MenuList can stay a Server
 * Component; only this small piece ships JavaScript to the browser.
 */
export function UnderConstructionTrigger({ className, children }: TriggerProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={className}
      >
        {children}
      </button>
      {open && <UnderConstructionModal onClose={close} />}
    </>
  );
}

function UnderConstructionModal({ onClose }: { onClose: () => void }) {
  const titleId = useId();
  const descriptionId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      // Tutup is the only focusable element, so Tab/Shift+Tab stay on it.
      if (event.key === "Tab") {
        event.preventDefault();
        closeRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      data-testid="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-8"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="flex w-full max-w-80 flex-col items-center gap-3 rounded-3xl bg-surface p-6 text-center shadow-xl"
      >
        <span
          aria-hidden
          className="flex size-[76px] items-center justify-center rounded-full bg-p3-bg text-p3-fill"
        >
          <TriangleAlert className="size-9" />
        </span>
        <h2 id={titleId} className="text-h2 text-navy uppercase">
          Under Construction
        </h2>
        <p id={descriptionId} className="text-body text-text-2">
          Menu ini sedang dibuat.
        </p>
        <Button ref={closeRef} fullWidth onClick={onClose}>
          Tutup
        </Button>
      </div>
    </div>
  );
}
