import "server-only";
import type { NeonQueryFunction } from "@neondatabase/serverless";
import { hashPin } from "./pin";
import type {
  ActivityEvent,
  BoardState,
  Challenge,
  Child,
  Goal,
  Household,
} from "./types";
import { AppError, DbUnavailableError, withDb } from "./db";
import { isParentUnlocked } from "./auth";

export async function ensureSchema(): Promise<void> {
  await withDb(async (sql) => {
    await sql`
      CREATE TABLE IF NOT EXISTS household (
        id uuid PRIMARY KEY,
        family_name text NOT NULL,
        parent_pin_hash text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `;
    // Enforce single-household POC even under concurrent first-run setup
    await sql`
      CREATE UNIQUE INDEX IF NOT EXISTS household_singleton ON household ((true))
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS child (
        id uuid PRIMARY KEY,
        household_id uuid NOT NULL REFERENCES household(id) ON DELETE CASCADE,
        name text NOT NULL,
        avatar_emoji text NOT NULL DEFAULT '🧒',
        level integer NOT NULL DEFAULT 1
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS goal (
        id uuid PRIMARY KEY,
        child_id uuid NOT NULL REFERENCES child(id) ON DELETE CASCADE,
        item_name text NOT NULL,
        required_approved_challenges integer NOT NULL DEFAULT 3,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS challenge (
        id uuid PRIMARY KEY,
        child_id uuid NOT NULL REFERENCES child(id) ON DELETE CASCADE,
        goal_id uuid NOT NULL REFERENCES goal(id) ON DELETE CASCADE,
        title text NOT NULL,
        category text NOT NULL,
        description text NOT NULL DEFAULT '',
        success_condition text NOT NULL,
        time_target text,
        status text NOT NULL DEFAULT 'Available',
        badge_icon text NOT NULL DEFAULT '🎯',
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS activity_event (
        id uuid PRIMARY KEY,
        child_id uuid NOT NULL REFERENCES child(id) ON DELETE CASCADE,
        challenge_id uuid REFERENCES challenge(id) ON DELETE SET NULL,
        type text NOT NULL,
        title text NOT NULL,
        detail text,
        tone text NOT NULL DEFAULT 'neutral',
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `;
  });
}

export async function householdExists(): Promise<boolean> {
  return withDb(async (sql) => {
    const rows = await sql`SELECT id FROM household LIMIT 1`;
    return rows.length > 0;
  });
}

export async function createHouseholdSeed(input: {
  familyName: string;
  pin: string;
}): Promise<{ householdId: string }> {
  return withDb(async (sql) => {
    const existing = await sql`SELECT id FROM household LIMIT 1`;
    if (existing.length > 0) {
      throw new AppError("Household already exists", "CONFLICT");
    }

    const householdId = crypto.randomUUID();
    const childId = crypto.randomUUID();
    const goalId = crypto.randomUUID();
    const challengeIds = [
      crypto.randomUUID(),
      crypto.randomUUID(),
      crypto.randomUUID(),
    ];
    const activityId = crypto.randomUUID();
    const pinHash = hashPin(input.pin);

    const starters = [
      {
        id: challengeIds[0],
        title: "Put Away Clothes Quickly",
        category: "Room",
        description: "Put all clothing into its proper place.",
        success: "All clothes are put away within S minutes.",
        timeTarget: "S minutes",
        badge: "👕",
      },
      {
        id: challengeIds[1],
        title: "Room Reset Challenge",
        category: "Room",
        description: "Reset the important parts of the room.",
        success: "Clean X, Y, and Z within S minutes.",
        timeTarget: "S minutes",
        badge: "✨",
      },
      {
        id: challengeIds[2],
        title: "Morning Hair Routine",
        category: "Everyday Skill",
        description: "Practice getting ready independently.",
        success: "Brush hair each morning 3 times within one week.",
        timeTarget: "3 times this week",
        badge: "🪮",
      },
    ] as const;

    try {
      await sql.transaction((tx) => [
        tx`
          INSERT INTO household (id, family_name, parent_pin_hash)
          VALUES (${householdId}, ${input.familyName}, ${pinHash})
        `,
        tx`
          INSERT INTO child (id, household_id, name, avatar_emoji, level)
          VALUES (${childId}, ${householdId}, ${"Avery"}, ${"🧒"}, ${1})
        `,
        tx`
          INSERT INTO goal (id, child_id, item_name, required_approved_challenges)
          VALUES (${goalId}, ${childId}, ${"Ziggy"}, ${3})
        `,
        ...starters.map(
          (starter) => tx`
            INSERT INTO challenge (
              id, child_id, goal_id, title, category, description,
              success_condition, time_target, status, badge_icon
            ) VALUES (
              ${starter.id}, ${childId}, ${goalId}, ${starter.title}, ${starter.category},
              ${starter.description}, ${starter.success}, ${starter.timeTarget},
              ${"Available"}, ${starter.badge}
            )
          `,
        ),
        tx`
          INSERT INTO activity_event (id, child_id, challenge_id, type, title, detail, tone)
          VALUES (
            ${activityId},
            ${childId},
            ${null},
            ${"Quest Started"},
            ${"Ziggy quest started."},
            ${"Avery is working to earn Ziggy back."},
            ${"positive"}
          )
        `,
      ]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (/unique|duplicate|household_singleton/i.test(message)) {
        throw new AppError("Household already exists", "CONFLICT");
      }
      throw error;
    }

    return { householdId };
  });
}

function mapHousehold(row: Record<string, unknown>): Household {
  return {
    id: String(row.id),
    family_name: String(row.family_name),
    created_at: new Date(String(row.created_at)).toISOString(),
  };
}

function mapChild(row: Record<string, unknown>): Child {
  return {
    id: String(row.id),
    household_id: String(row.household_id),
    name: String(row.name),
    avatar_emoji: String(row.avatar_emoji),
    level: Number(row.level),
  };
}

function mapGoal(row: Record<string, unknown>): Goal {
  return {
    id: String(row.id),
    child_id: String(row.child_id),
    item_name: String(row.item_name),
    required_approved_challenges: Number(row.required_approved_challenges),
    created_at: new Date(String(row.created_at)).toISOString(),
  };
}

function mapChallenge(row: Record<string, unknown>): Challenge {
  return {
    id: String(row.id),
    child_id: String(row.child_id),
    goal_id: String(row.goal_id),
    title: String(row.title),
    category: row.category as Challenge["category"],
    description: String(row.description ?? ""),
    success_condition: String(row.success_condition),
    time_target: row.time_target == null ? null : String(row.time_target),
    status: row.status as Challenge["status"],
    badge_icon: String(row.badge_icon),
    created_at: new Date(String(row.created_at)).toISOString(),
    updated_at: new Date(String(row.updated_at)).toISOString(),
  };
}

function mapActivity(row: Record<string, unknown>): ActivityEvent {
  return {
    id: String(row.id),
    child_id: String(row.child_id),
    challenge_id: row.challenge_id == null ? null : String(row.challenge_id),
    type: row.type as ActivityEvent["type"],
    title: String(row.title),
    detail: row.detail == null ? null : String(row.detail),
    tone: row.tone as ActivityEvent["tone"],
    created_at: new Date(String(row.created_at)).toISOString(),
  };
}

export async function getHouseholdPinHash(): Promise<{
  id: string;
  parent_pin_hash: string;
} | null> {
  return withDb(async (sql) => {
    const rows = await sql`SELECT id, parent_pin_hash FROM household LIMIT 1`;
    if (rows.length === 0) return null;
    return {
      id: String(rows[0].id),
      parent_pin_hash: String(rows[0].parent_pin_hash),
    };
  });
}

export async function countApprovedChallenges(
  sql: NeonQueryFunction<false, false>,
  childId: string,
  goalId: string,
): Promise<number> {
  const rows = await sql`
    SELECT COUNT(*)::int AS count
    FROM challenge
    WHERE child_id = ${childId}
      AND goal_id = ${goalId}
      AND status = ${"Approved"}
  `;
  return Number(rows[0]?.count ?? 0);
}

export async function loadBoardState(): Promise<BoardState | null> {
  return withDb(async (sql) => {
    const households = await sql`SELECT * FROM household LIMIT 1`;
    if (households.length === 0) return null;

    const household = mapHousehold(households[0] as Record<string, unknown>);
    const children = await sql`
      SELECT * FROM child WHERE household_id = ${household.id} LIMIT 1
    `;
    if (children.length === 0) {
      throw new DbUnavailableError("Household data is incomplete");
    }
    const child = mapChild(children[0] as Record<string, unknown>);

    const goals = await sql`
      SELECT * FROM goal WHERE child_id = ${child.id} LIMIT 1
    `;
    if (goals.length === 0) {
      throw new DbUnavailableError("Household data is incomplete");
    }
    const goal = mapGoal(goals[0] as Record<string, unknown>);

    const challengeRows = await sql`
      SELECT * FROM challenge
      WHERE child_id = ${child.id}
      ORDER BY created_at ASC
    `;
    const challenges = challengeRows.map((row) =>
      mapChallenge(row as Record<string, unknown>),
    );

    const activityRows = await sql`
      SELECT * FROM activity_event
      WHERE child_id = ${child.id}
      ORDER BY created_at DESC
      LIMIT 5
    `;
    const activity = activityRows.map((row) =>
      mapActivity(row as Record<string, unknown>),
    );

    const approvedCount = challenges.filter((c) => c.status === "Approved").length;
    const questComplete = approvedCount >= goal.required_approved_challenges;
    const parentUnlocked = await isParentUnlocked(household.id);

    return {
      household,
      child,
      goal,
      challenges,
      activity,
      approvedCount,
      questComplete,
      parentUnlocked,
    };
  });
}

export async function insertActivityEvent(
  sql: NeonQueryFunction<false, false>,
  event: {
    childId: string;
    challengeId?: string | null;
    type: ActivityEvent["type"];
    title: string;
    detail?: string | null;
    tone: ActivityEvent["tone"];
  },
): Promise<void> {
  await sql`
    INSERT INTO activity_event (id, child_id, challenge_id, type, title, detail, tone)
    VALUES (
      ${crypto.randomUUID()},
      ${event.childId},
      ${event.challengeId ?? null},
      ${event.type},
      ${event.title},
      ${event.detail ?? null},
      ${event.tone}
    )
  `;
}

export async function updateFamilyName(
  householdId: string,
  familyName: string,
): Promise<void> {
  await withDb(async (sql) => {
    await sql`
      UPDATE household SET family_name = ${familyName} WHERE id = ${householdId}
    `;
  });
}

export async function updateParentPinHash(
  householdId: string,
  pinHash: string,
): Promise<void> {
  await withDb(async (sql) => {
    await sql`
      UPDATE household SET parent_pin_hash = ${pinHash} WHERE id = ${householdId}
    `;
  });
}
