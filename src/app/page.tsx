import { AppBoard } from "@/components/AppBoard";
import { DbUnavailableError, friendlyDbMessage } from "@/lib/db";
import { ensureSchema, loadBoardState } from "@/lib/schema";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let initialBoard = null;
  let initialNeedsSetup = false;
  let initialError: string | null = null;

  try {
    await ensureSchema();
    initialBoard = await loadBoardState();
    initialNeedsSetup = initialBoard === null;
  } catch (error) {
    if (error instanceof DbUnavailableError) {
      initialError = friendlyDbMessage();
    } else {
      console.error("HomePage load failed");
      initialError = friendlyDbMessage();
    }
  }

  return (
    <AppBoard
      initialBoard={initialBoard}
      initialNeedsSetup={initialNeedsSetup}
      initialError={initialError}
    />
  );
}
