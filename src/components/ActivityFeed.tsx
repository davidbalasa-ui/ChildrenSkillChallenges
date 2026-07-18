"use client";

import type { ActivityEvent } from "@/lib/types";

const TONE_STYLES = {
  positive: "border-forest/30 bg-[#e7f2eb]",
  neutral: "border-card-border bg-card",
  attention: "border-attention/30 bg-[#f8ebe4]",
} as const;

export function ActivityFeed({ events }: { events: ActivityEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-card-border bg-card/70 px-4 py-8 text-center">
        <p className="font-display text-lg font-semibold text-ink">No activity yet</p>
        <p className="mt-1 text-base text-ink-soft">
          Approved challenges and notes will show up here.
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {events.map((event) => (
        <li
          key={event.id}
          className={`rounded-2xl border px-4 py-3 ${TONE_STYLES[event.tone]}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-ink-soft">
                {event.type}
              </p>
              <p className="font-display text-lg font-semibold text-ink">{event.title}</p>
              {event.detail ? (
                <p className="mt-1 text-base text-ink-soft">{event.detail}</p>
              ) : null}
            </div>
            <time
              className="shrink-0 text-sm font-medium text-neutral"
              dateTime={event.created_at}
              title={new Date(event.created_at).toLocaleString()}
            >
              {formatLocal(event.created_at)}
            </time>
          </div>
        </li>
      ))}
    </ul>
  );
}

function formatLocal(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}
