"use client";

import { useState } from "react";
import { setupHousehold } from "@/app/actions/auth";
import { fieldClass, primaryButtonClass } from "./ui";

export function SetupScreen({
  onComplete,
  onToast,
}: {
  onComplete: () => void;
  onToast: (text: string, tone?: "success" | "error" | "info") => void;
}) {
  const [secret, setSecret] = useState("");
  const [familyName, setFamilyName] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const result = await setupHousehold({ secret, familyName, pin });
      if (!result.ok) {
        onToast(result.error, "error");
        return;
      }
      onToast(result.message ?? "Ready!", "success");
      onComplete();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-8"
      style={{
        paddingTop: "calc(1.5rem + var(--safe-top))",
        paddingBottom: "calc(1.5rem + var(--safe-bottom))",
      }}
    >
      <div className="animate-fade-up rounded-3xl border border-card-border bg-card p-5 shadow-[var(--shadow)]">
        <p className="font-display text-3xl font-bold text-ink">Skill Challenges</p>
        <p className="mt-2 text-base leading-relaxed text-ink-soft">
          First-run setup for your household. Avery will work through skill challenges to earn
          Ziggy back.
        </p>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
            Setup secret
            <input
              type="password"
              autoComplete="off"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              className={fieldClass}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
            Family name
            <input
              type="text"
              autoComplete="organization"
              value={familyName}
              onChange={(e) => setFamilyName(e.target.value)}
              maxLength={60}
              className={fieldClass}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5 text-base font-semibold text-ink">
            Parent PIN (6 digits)
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              maxLength={6}
              className={`${fieldClass} tracking-[0.3em]`}
              required
            />
          </label>
          <button type="submit" disabled={busy} className={primaryButtonClass}>
            {busy ? "Creating household…" : "Start Ziggy quest"}
          </button>
        </form>
      </div>
    </main>
  );
}
