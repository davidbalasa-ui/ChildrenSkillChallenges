"use client";

import { useEffect } from "react";

export type ToastMessage = {
  id: string;
  text: string;
  tone?: "success" | "error" | "info";
};

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[80] flex flex-col items-center gap-2 px-4"
      style={{ bottom: "calc(1rem + var(--safe-bottom))" }}
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    const t = window.setTimeout(() => onDismiss(toast.id), 3200);
    return () => window.clearTimeout(t);
  }, [toast.id, onDismiss]);

  const colors =
    toast.tone === "error"
      ? "bg-[#5c2b1d] text-[#fff6ef]"
      : toast.tone === "success"
        ? "bg-forest text-white"
        : "bg-ink text-[#f7f0e6]";

  return (
    <div
      className={`animate-toast pointer-events-auto max-w-md rounded-2xl px-4 py-3 text-center text-base font-medium shadow-lg ${colors}`}
      role="status"
    >
      {toast.text}
    </div>
  );
}
