import type { ChallengeStatus } from "./types";

/** Valid parent-driven status transitions for the POC. */
export function canTransition(
  from: ChallengeStatus,
  to: ChallengeStatus,
): boolean {
  if (from === to) return false;

  switch (to) {
    case "Submitted":
      return from === "Available";
    case "Approved":
      return from === "Submitted";
    case "Failed":
      // Needs Retry from Submitted, or un-approve / mark failed from Approved
      return from === "Submitted" || from === "Approved";
    case "Available":
      // Try Again after Failed
      return from === "Failed";
    default:
      return false;
  }
}

export function transitionLabel(to: ChallengeStatus): string {
  switch (to) {
    case "Submitted":
      return "Marked submitted";
    case "Approved":
      return "Approved";
    case "Failed":
      return "Needs retry";
    case "Available":
      return "Ready to try again";
    default:
      return "Updated";
  }
}
