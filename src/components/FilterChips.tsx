"use client";

import type { ChallengeCategory } from "@/lib/types";

export type ChallengeFilter = "All" | ChallengeCategory;

const FILTERS: ChallengeFilter[] = ["All", "Room", "Everyday Skill"];

export function FilterChips({
  value,
  onChange,
}: {
  value: ChallengeFilter;
  onChange: (next: ChallengeFilter) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter challenges">
      {FILTERS.map((filter) => {
        const active = value === filter;
        return (
          <button
            key={filter}
            type="button"
            onClick={() => onChange(filter)}
            className={`inline-flex min-h-11 items-center justify-center rounded-2xl px-4 text-base font-semibold ${
              active
                ? "bg-ink text-[#f7f0e6]"
                : "border border-card-border bg-card text-ink-soft"
            }`}
            aria-pressed={active}
          >
            {filter}
          </button>
        );
      })}
    </div>
  );
}
