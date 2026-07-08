"use server";

import { sql } from "@/lib/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

interface UpdateLineProgressArgs {
  lineId: string;
  rating: number; // 1 = Again, 3 = Good
}

export async function updateLineProgressAction({ lineId, rating }: UpdateLineProgressArgs) {
  try {
    // 1. Authenticate the user server-side to satisfy the database constraint
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      throw new Error("Unauthorized access. Active session not found.");
    }

    // 2. Fetch the current FSRS metrics for this specific line and user
    const progressRecords = await sql<any>(
      `SELECT * FROM user_line_progress WHERE user_id = $1 AND line_id = $2`,
      [userId, lineId]
    );
    
    const existingProgress = progressRecords[0];

    // Default FSRS baseline state markers (New state = 0)
    let stability = 1.0;
    let difficulty = 5.0;
    let scheduled_days = 1;
    let state = 1; // Transition from 0 (New) to 1 (Learning)

    if (existingProgress) {
      // 3. FSRS Memory State Transitions
      if (rating === 1) {
        // Failed / "Again" response
        stability = Math.max(0.5, existingProgress.stability * 0.5);
        scheduled_days = 1;
        state = 1; // Keep or move back to Learning state
      } else {
        // Successful / "Good" response
        stability = existingProgress.stability * 2.5; // Memory stability scale multiplier
        scheduled_days = Math.ceil(stability);
        state = 2; // Transition into Review state
      }

      // Readjust item difficulty metrics slightly based on response
      difficulty = Math.max(1.0, Math.min(10.0, existingProgress.difficulty + (rating === 3 ? -0.2 : 1.5)));

      // 4. Update row matching your schema parameters
      await sql(
        `UPDATE user_line_progress 
         SET stability = $1, 
             difficulty = $2, 
             scheduled_days = $3, 
             state = $4,
             due = NOW() + make_interval(days => $3::int)
         WHERE user_id = $5 AND line_id = $6`,
        [stability, difficulty, scheduled_days, state, userId, lineId]
      );
    } else {
      // First time drilling this variant sequence
      if (rating === 3) {
        scheduled_days = 3; // Give a clear 3-day buffer for a first-pass pass
        state = 2;
      }

      // 5. Insert new row passing the structural user_id foreign key reference
      await sql(
        `INSERT INTO user_line_progress (user_id, line_id, stability, difficulty, scheduled_days, state, due)
         VALUES ($1, $2, $3, $4, $5, $6, NOW() + make_interval(days => $5::int))`,
        [userId, lineId, stability, difficulty, scheduled_days, state]
      );
    }

    // Commented out to eliminate race conditions / high-frequency resource load drops
    // revalidatePath("/learn");
    
    return { success: true };

  } catch (error) {
    console.error("CRITICAL DATABASE FAULT:", error);
    throw new Error("Failed to save SRS interval updates.");
  }
}