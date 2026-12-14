import React, { useEffect, useState } from "react";

type ToastKind = "default" | "success" | "error";

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

type Listener = (items: ToastItem[]) => void;

let nextId = 1;
let items: ToastItem[] = [];
const listeners = new Set<Listener>();

function emit() {
  const snapshot = [...items];
  listeners.forEach((fn) => fn(snapshot));
}

function push(message: string, kind: ToastKind = "default") {
  const id = nextId++;
  items = [...items, { id, message, kind }].slice(-5);
  emit();
  setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    emit();
  }, 3200);
}

type ToastFn = ((message: string) => void) & {
  success: (message: string) => void;
  error: (message: string) => void;
};

export const toast: ToastFn = Object.assign(
  (message: string) => push(message, "default"),
  {
    success: (message: string) => push(message, "success"),
    error: (message: string) => push(message, "error"),
  }
);

export function Toaster({
  position = "bottom-left",
  toastOptions,
}: {
  position?: string;
  toastOptions?: { unstyled?: boolean; className?: string };
}) {
  const [list, setList] = useState<ToastItem[]>(items);

  useEffect(() => {
    listeners.add(setList);
    return () => {
      listeners.delete(setList);
    };
  }, []);

  if (!list.length) return null;

  const isRight = position.includes("right");
  const isTop = position.includes("top");

  return (
    <div
      style={{
        position: "fixed",
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        pointerEvents: "none",
        left: isRight ? undefined : "16px",
        right: isRight ? "16px" : undefined,
        top: isTop ? "16px" : undefined,
        bottom: isTop ? undefined : "16px",
        maxWidth: "360px",
      }}
      aria-live="polite"
    >
      {list.map((t) => (
        <div
          key={t.id}
          className={`${toastOptions?.className || "eb-toast"} ${
            t.kind === "error" ? "eb-err" : t.kind === "success" ? "eb-ok" : ""
          }`}
          style={{
            pointerEvents: "auto",
            padding: "10px 14px",
            background: "var(--surface, #141418)",
            border: "1px solid var(--border, #2e2e38)",
            color:
              t.kind === "error"
                ? "#ff5566"
                : t.kind === "success"
                ? "var(--accent, #b6ff00)"
                : "var(--text, #f5f5f5)",
            fontFamily: "var(--mono, monospace)",
            fontSize: "12px",
            borderRadius: "var(--radius, 4px)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
          }}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
