import type { BehaviorNoteOption, ChallengeCategory } from "./types";
import { BEHAVIOR_NOTE_OPTIONS, CHALLENGE_CATEGORIES } from "./types";

const EMOJI_ONLY = /^[\p{Extended_Pictographic}\p{Emoji_Component}\s]+$/u;

export function trim(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function isSixDigitPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

export function firstGrapheme(value: string, fallback = "🎯"): string {
  const cleaned = value.trim();
  if (!cleaned) return fallback;
  try {
    const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
    const first = Array.from(segmenter.segment(cleaned))[0];
    return first?.segment?.trim() || fallback;
  } catch {
    // Fallback for environments without Segmenter
    const match = cleaned.match(
      /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/u,
    );
    return match?.[0] ?? fallback;
  }
}

export function validateChallengeInput(input: {
  title?: unknown;
  category?: unknown;
  description?: unknown;
  successCondition?: unknown;
  timeTarget?: unknown;
  badgeIcon?: unknown;
}):
  | {
      ok: true;
      value: {
        title: string;
        category: ChallengeCategory;
        description: string;
        successCondition: string;
        timeTarget: string | null;
        badgeIcon: string;
      };
    }
  | { ok: false; error: string } {
  const title = trim(input.title);
  const description = trim(input.description);
  const successCondition = trim(input.successCondition);
  const timeTargetRaw = trim(input.timeTarget);
  const category = trim(input.category) as ChallengeCategory;
  const badgeIcon = firstGrapheme(trim(input.badgeIcon), "🎯");

  if (!title) return { ok: false, error: "Title is required." };
  if (title.length > 80) return { ok: false, error: "Title must be 80 characters or fewer." };
  if (EMOJI_ONLY.test(title)) {
    return { ok: false, error: "Title needs at least one letter or number." };
  }
  if (!CHALLENGE_CATEGORIES.includes(category)) {
    return { ok: false, error: "Choose a valid category." };
  }
  if (description.length > 500) {
    return { ok: false, error: "Description must be 500 characters or fewer." };
  }
  if (!successCondition) {
    return { ok: false, error: "Success condition is required." };
  }
  if (successCondition.length > 300) {
    return { ok: false, error: "Success condition must be 300 characters or fewer." };
  }
  if (timeTargetRaw.length > 80) {
    return { ok: false, error: "Time target must be 80 characters or fewer." };
  }

  return {
    ok: true,
    value: {
      title,
      category,
      description,
      successCondition,
      timeTarget: timeTargetRaw || null,
      badgeIcon,
    },
  };
}

export function validateBehaviorNote(input: {
  option?: unknown;
  note?: unknown;
}):
  | { ok: true; value: { option: BehaviorNoteOption; note: string | null } }
  | { ok: false; error: string } {
  const option = trim(input.option) as BehaviorNoteOption;
  const note = trim(input.note);

  if (!BEHAVIOR_NOTE_OPTIONS.includes(option)) {
    return { ok: false, error: "Choose a behavior note from the list." };
  }
  if (note.length > 300) {
    return { ok: false, error: "Note must be 300 characters or fewer." };
  }

  return { ok: true, value: { option, note: note || null } };
}

export function validateFamilyName(name: unknown):
  | { ok: true; value: string }
  | { ok: false; error: string } {
  const familyName = trim(name);
  if (!familyName) return { ok: false, error: "Family name is required." };
  if (familyName.length > 60) {
    return { ok: false, error: "Family name must be 60 characters or fewer." };
  }
  return { ok: true, value: familyName };
}
