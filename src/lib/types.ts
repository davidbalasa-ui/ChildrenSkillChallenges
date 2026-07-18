export type ChallengeCategory = "Room" | "Everyday Skill";
export type ChallengeStatus = "Available" | "Submitted" | "Approved" | "Failed";
export type ActivityEventType =
  | "Challenge Approved"
  | "Challenge Submitted"
  | "Challenge Failed"
  | "Behavior Note"
  | "Quest Started"
  | "Quest Completed";
export type ActivityTone = "positive" | "neutral" | "attention";

export interface Household {
  id: string;
  family_name: string;
  created_at: string;
}

export interface Child {
  id: string;
  household_id: string;
  name: string;
  avatar_emoji: string;
  level: number;
}

export interface Goal {
  id: string;
  child_id: string;
  item_name: string;
  required_approved_challenges: number;
  created_at: string;
}

export interface Challenge {
  id: string;
  child_id: string;
  goal_id: string;
  title: string;
  category: ChallengeCategory;
  description: string;
  success_condition: string;
  time_target: string | null;
  status: ChallengeStatus;
  badge_icon: string;
  created_at: string;
  updated_at: string;
}

export interface ActivityEvent {
  id: string;
  child_id: string;
  challenge_id: string | null;
  type: ActivityEventType;
  title: string;
  detail: string | null;
  tone: ActivityTone;
  created_at: string;
}

export interface BoardState {
  household: Household;
  child: Child;
  goal: Goal;
  challenges: Challenge[];
  activity: ActivityEvent[];
  approvedCount: number;
  questComplete: boolean;
  parentUnlocked: boolean;
}

export type ActionResult<T = void> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; code?: "UNAUTHORIZED" | "INVALID" | "CONFLICT" | "DB" | "RATE_LIMIT" };

export const BEHAVIOR_NOTE_OPTIONS = [
  "Chore not completed",
  "Did not follow an instruction",
  "Unsafe throwing",
  "Not ready to leave on time",
  "Took an item without permission",
] as const;

export type BehaviorNoteOption = (typeof BEHAVIOR_NOTE_OPTIONS)[number];

export const CHALLENGE_CATEGORIES: ChallengeCategory[] = ["Room", "Everyday Skill"];
export const CHALLENGE_STATUSES: ChallengeStatus[] = [
  "Available",
  "Submitted",
  "Approved",
  "Failed",
];
