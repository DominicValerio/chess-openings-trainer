// src/app/learn/[id]/actions.ts
"use server";

import { sql } from "@/lib/db";
import { auth } from "@/auth";
import { updateSchedulingState, SRSData, DEFAULT_DIFFICULTY } from "@/lib/srs";

interface UpdatePositionProgressArgs {
  fen: string;
  correctMoveSan: string;
  wasCorrectFirstTry: boolean;
}

export async function updatePositionProgressAction({
  fen,
  correctMoveSan,
  wasCorrectFirstTry,
}: UpdatePositionProgressArgs) {
  try {
    // 1. Authenticate the user
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      throw new Error("Unauthorized access. Active session not found.");
    }

    // 2. Check for existing SRS card details
    const existingProgressResult = await sql<any>(
      `SELECT count_correct, count_wrong, difficulty, last_review, half_life, next_review
       FROM public.user_srs_data 
       WHERE user_id = $1 AND fen = $2 AND correct_move_san = $3`,
      [userId, fen, correctMoveSan]
    );

    const existingProgress = existingProgressResult[0];

    // Safely map snake_case columns from PostgreSQL to camelCase fields for our HLR engine
    const currentCardState: SRSData = {
      fen,
      correctMoveSan,
      countCorrect: existingProgress && existingProgress.count_correct != null 
        ? Number(existingProgress.count_correct) 
        : 0,
      countWrong: existingProgress && existingProgress.count_wrong != null 
        ? Number(existingProgress.count_wrong) 
        : 0,
      difficulty: existingProgress && existingProgress.difficulty != null 
        ? Number(existingProgress.difficulty) 
        : DEFAULT_DIFFICULTY,
      lastReview: existingProgress ? existingProgress.last_review : null,
      halfLife: existingProgress && existingProgress.half_life != null 
        ? Number(existingProgress.half_life) 
        : 1.0,
      nextReview: existingProgress ? existingProgress.next_review : new Date().toISOString(),
    };

    // 3. Compute next states using the local HLR calculator
    const updates = updateSchedulingState(currentCardState, wasCorrectFirstTry);

    // 4. Save updates back to database (Upsert pattern)
    await sql(
      `INSERT INTO public.user_srs_data (
        user_id, fen, correct_move_san, count_correct, count_wrong, difficulty, last_review, half_life, next_review
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (user_id, fen, correct_move_san) DO UPDATE SET
        count_correct = EXCLUDED.count_correct,
        count_wrong = EXCLUDED.count_wrong,
        last_review = EXCLUDED.last_review,
        half_life = EXCLUDED.half_life,
        next_review = EXCLUDED.next_review`,
      [
        userId,
        fen,
        correctMoveSan,
        updates.countCorrect,
        updates.countWrong,
        currentCardState.difficulty,
        updates.lastReview,
        updates.halfLife,
        updates.nextReview,
      ]
    );

    return { success: true };
  } catch (error) {
    console.error("CRITICAL DATABASE FAULT:", error);
    throw new Error("Failed to save SRS interval updates.");
  }
}