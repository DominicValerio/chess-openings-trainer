This document details the Spaced Repetition System (SRS) algorithm utilized by this application to optimize long-term memory retention and manage intra-session card queues in practice mode.

# Long-Term Scheduling Algorithm

The system adapts Duolingo's **Half-Life Regression (HLR)** model. Review intervals are dynamically updated so a card is rescheduled at the precise moment its predicted recall probability drops to $p = 0.5$.

### 1. Exponential Memory Decay
The probability $p$ of a user successfully recalling a card decays relative to the elapsed time $\Delta t$ (in days) since its last review and its current calculated memory half-life $h$:

$$p = 2^{-\frac{\Delta t}{h}}$$

### 2. Half-Life Prediction Model
The memory half-life $h$ (in days) is computed by raising 2 to the power of the dot product of our weight vector ($\vec{\theta}$) and the card's historical feature vector ($\vec{x}$):

$$h = 2^{\vec{\theta} \cdot \vec{x}}$$

$$\vec{\theta} \cdot \vec{x} = \begin{bmatrix} w_{\text{bias}} \\ w_{\text{correct}} \\ w_{\text{incorrect}} \\ w_{\text{difficulty}} \end{bmatrix} \cdot \begin{bmatrix} 1 \\ \sqrt{n_{\text{correct}}} \\ \sqrt{n_{\text{incorrect}}} \\ d \end{bmatrix} = w_{\text{bias}} + w_{\text{correct}} \sqrt{n_{\text{correct}}} + w_{\text{incorrect}} \sqrt{n_{\text{incorrect}}} + w_{\text{difficulty}} d$$

### 3. Implementation Parameters

```typescript
interface HLRWeights {
  bias: number;
  correct: number;
  incorrect: number;
  difficulty: number;
}

// Asymmetrical baseline optimized for technical/chess accuracy
const DEFAULT_WEIGHTS: HLRWeights = {
  bias: 0.00,         // 2^0 = 1.0 day baseline until first review
  correct: 0.85,      // Gradual interval expansion on success
  incorrect: -1.35,   // Aggressive penalty forcing rapid re-testing upon failure
  difficulty: -0.10   // Complexity dampening modifier
};

// Default baseline difficulty (d) clamped between 0.0 (Easy) and 1.0 (Hard)
const DEFAULT_DIFFICULTY = 0.5; // Medium difficulty
```

Database Schema
```ts
interface SRSData {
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
```

# Short Term Scheduling Algorithm

### Session Grading Logic & Guided Prompting

*   **First-Time Learning (Introduction Mode):** 
    Provides explicit text coaching and positional clues on the screen (e.g., *"Play pawn to c4"*, *"Knight takes bishop c4"*).
*   **Subsequent Reviews (Testing Mode):** 
    Removes visual coaching text and prompts the core query: *"What's the best move?"*
*   **On First Mistake:** 
    Intercepts execution, prompts *"Try again"*, and leaves the board state unchanged.
*   **On Second Mistake:** 
    Prompts *"Try again"*, reveals the solution move visually, and flags the node as failed.
*   **Post-Mistake Correction (Interleave $N \ge 2$):** 
    When a card is failed, it is pushed back into the active session queue. It must be interleaved behind at least $N = 2$ other distinct, successfully answered queue elements before being presented to the user for a re-test.


    ```ts
    srsData = GET srsData
    Queue = srsData.getOverdue()
    Queue.append(srsData.getNotOverdue())

    interface QueueNode {

    }

    while (Queue) {
        answer = getAnswer(card)
        if answer is wrong {
            Queue.push(i+2, card)
        } else {
        }
    }

    function onSessionEnd() {
        update srsData
    }
    ```