/**
 * src/lib/srs.ts
 * Spaced Repetition System (SRS) using Half-Life Regression (HLR)
 * and an adaptive session queue controller for tactical training.
 */

// ============================================================================
// 1. Data Structures & Types
// ============================================================================

export interface HLRWeights {
  bias: number;
  correct: number;
  incorrect: number;
  difficulty: number;
}

export interface SRSData {
  // Identifiers
  fen: string;               // Unique board state
  correctMoveSan: string;    // Expected move

  // HLR Engine Features
  countCorrect: number;      // Total successful first-try recalls
  countWrong: number;        // Total failures
  difficulty: number;        // Explicit d value: 0.0 to 1.0

  // Scheduling State
  lastReview: string | null; // ISO Timestamp or null if brand new
  halfLife: number;          // Current calculated h (in days)
  nextReview: string;        // Explicit timestamp of when p drops below 0.5
}

export interface ActiveCard {
  srsData: SRSData;
  hasFailedThisSession: boolean; // Flags if the user missed it during THIS session
  consecutiveMistakes: number;  // Tracks mistakes on the current presentation
}

export type UserAttemptResult = 
  | 'FIRST_TRY_CORRECT' 
  | 'MISTAKE_FIRST' 
  | 'MISTAKE_SUBSEQUENT' 
  | 'SUCCESS_AFTER_MISTAKE';

// ============================================================================
// 2. Constants
// ============================================================================

export const DEFAULT_WEIGHTS: HLRWeights = {
  bias: 0.00,         // 2^0 = 1.0 day baseline until first review
  correct: 0.85,      // Gradual interval expansion on success
  incorrect: -1.35,   // Aggressive penalty forcing rapid re-testing upon failure
  difficulty: -0.10   // Complexity dampening modifier
};

export const DEFAULT_DIFFICULTY = 0.5; // Medium baseline difficulty

// Safety thresholds to prevent computational underflow/overflow
const MIN_HALF_LIFE_DAYS = 0.01; // ~14 minutes
const MAX_HALF_LIFE_DAYS = 365.0; // 1 year

// ============================================================================
// 3. Long-Term Scheduling Mathematics
// ============================================================================

/**
 * Computes the memory half-life (h) in days using the HLR model.
 */
export function calculateHalfLife(
  countCorrect: number,
  countWrong: number,
  difficulty: number,
  weights: HLRWeights = DEFAULT_WEIGHTS
): number {
  // Defensive sanitization against undefined/NaN values passed during runtime hydration
  const safeCorrect = isNaN(countCorrect) || countCorrect == null ? 0 : countCorrect;
  const safeWrong = isNaN(countWrong) || countWrong == null ? 0 : countWrong;
  const safeDifficulty = isNaN(difficulty) || difficulty == null ? DEFAULT_DIFFICULTY : difficulty;

  const x_bias = 1.0;
  const x_correct = Math.sqrt(Math.max(0, safeCorrect));
  const x_incorrect = Math.sqrt(Math.max(0, safeWrong));
  const x_difficulty = Math.max(0.0, Math.min(1.0, safeDifficulty));

  const dotProduct =
    (weights.bias * x_bias) +
    (weights.correct * x_correct) +
    (weights.incorrect * x_incorrect) +
    (weights.difficulty * x_difficulty);

  const halfLife = Math.pow(2, dotProduct);

  // Apply safety boundaries and handle fallback if calculations somehow output NaN
  if (isNaN(halfLife)) {
    return 1.0; 
  }
  return Math.max(MIN_HALF_LIFE_DAYS, Math.min(MAX_HALF_LIFE_DAYS, halfLife));
}

/**
 * Projects a new nextReview timestamp and returns the updated SRS state parameters.
 */
export function updateSchedulingState(
  card: SRSData,
  wasCorrectFirstTry: boolean,
  weights: HLRWeights = DEFAULT_WEIGHTS
): Pick<SRSData, 'countCorrect' | 'countWrong' | 'lastReview' | 'halfLife' | 'nextReview'> {
  const updatedCorrect = card.countCorrect + (wasCorrectFirstTry ? 1 : 0);
  const updatedWrong = card.countWrong + (wasCorrectFirstTry ? 0 : 1);

  const newHalfLife = calculateHalfLife(updatedCorrect, updatedWrong, card.difficulty, weights);
  
  const lastReviewDate = new Date();
  const nextReviewDate = new Date(
    lastReviewDate.getTime() + newHalfLife * 24 * 60 * 60 * 1000
  );

  return {
    countCorrect: updatedCorrect,
    countWrong: updatedWrong,
    lastReview: lastReviewDate.toISOString(),
    halfLife: newHalfLife,
    nextReview: nextReviewDate.toISOString()
  };
}

// ============================================================================
// 4. Short-Term Session Scheduling Engine
// ============================================================================

export class ReviewSessionController {
  private activeQueue: ActiveCard[] = [];
  private successBuffer: ActiveCard[] = [];
  private onDatabaseUpdate: (updatedData: SRSData) => Promise<void> | void;

  /**
   * @param dueCards Cards whose nextReview date has passed
   * @param secondaryCards Cards that are new or unlearned to introduce to the session
   * @param onDatabaseUpdate A callback function to persist updated SRSData back to your database
   */
  constructor(
    dueCards: SRSData[],
    secondaryCards: SRSData[],
    onDatabaseUpdate: (updatedData: SRSData) => Promise<void> | void
  ) {
    const primaryQueue = dueCards.map(c => this.wrapActiveCard(c));
    const backupQueue = secondaryCards.map(c => this.wrapActiveCard(c));
    
    this.activeQueue = [...primaryQueue, ...backupQueue];
    this.onDatabaseUpdate = onDatabaseUpdate;
  }

  private wrapActiveCard(srsData: SRSData): ActiveCard {
    return {
      srsData,
      hasFailedThisSession: false,
      consecutiveMistakes: 0
    };
  }

  /**
   * Fetches the current card at the head of the training session queue.
   */
  public getCurrentCard(): ActiveCard | null {
    return this.activeQueue.length > 0 ? this.activeQueue[0] : null;
  }

  /**
   * Evaluates a user input move against the active card.
   * Modifies the session queue and schedules database sync events dynamically.
   */
  public handleAttempt(isCorrectMove: boolean): UserAttemptResult {
    const current = this.getCurrentCard();
    if (!current) {
      throw new Error("Cannot evaluate attempt: No active cards remaining in this session.");
    }

    if (isCorrectMove) {
      if (current.consecutiveMistakes === 0) {
        // Core Path: Got it right on the first attempt
        this.resolveCardSuccess(current);
        return 'FIRST_TRY_CORRECT';
      } else {
        // Recovery Path: Got it right after making errors and seeing hints
        this.interleaveFailedCard(current);
        return 'SUCCESS_AFTER_MISTAKE';
      }
    } else {
      // User entered a wrong move
      current.consecutiveMistakes += 1;

      if (current.consecutiveMistakes === 1) {
        current.hasFailedThisSession = true;
        return 'MISTAKE_FIRST';
      } else {
        return 'MISTAKE_SUBSEQUENT';
      }
    }
  }

  /**
   * Called when a card is fully completed and resolved. 
   * Triggers the asynchronous HLR recalculation and persists the result.
   */
  private resolveCardSuccess(card: ActiveCard): void {
    this.activeQueue.shift(); // Remove card from front of session queue

    // Calculate updated HLR parameters
    const schedulingUpdates = updateSchedulingState(card.srsData, !card.hasFailedThisSession);
    const updatedSrsData: SRSData = {
      ...card.srsData,
      ...schedulingUpdates
    };

    // Save updated parameters asynchronously to the database
    this.onDatabaseUpdate(updatedSrsData);

    // Append to success log so other failed cards can compute spacing bounds
    this.successBuffer.push(card);
  }

  /**
   * Implements the Interleave N >= 2 algorithm safely.
   * Prevents system deadlocks when there are too few items left in the active queue.
   */
  private interleaveFailedCard(card: ActiveCard): void {
    this.activeQueue.shift(); // Remove card from the front
    card.consecutiveMistakes = 0; // Clear temporary error counter

    const N = 2;

    // Check if we have enough active items left or successfully resolved cards to satisfy the spacing
    const hasEnoughActiveAhead = this.activeQueue.length > N;
    const hasPassedEnoughSuccesses = this.successBuffer.length >= N;

    if (!hasEnoughActiveAhead || !hasPassedEnoughSuccesses) {
      // Deadlock Prevention: Push to the absolute end of the remaining cards
      this.activeQueue.push(card);
    } else {
      // Standard Interleave: Spliced behind exactly 2 items (which are indexes 0 and 1)
      const targetIndex = N;
      this.activeQueue.splice(targetIndex, 0, card);
    }
  }

  /**
   * Helper utility to inspect the size of the remaining queue.
   */
  public getRemainingCount(): number {
    return this.activeQueue.length;
  }
}