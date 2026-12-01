// src/app/learn/[id]/learn-client.tsx
/* eslint-disable react-hooks/immutability */
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/purity */
"use client";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Chessboard } from "react-chessboard";
import { Chess } from "chess.js";
import { updatePositionProgressAction } from "./actions";
import { ReviewSessionController, SRSData } from "@/lib/srs";

interface MoveRecord {
  san: string;
  fen: string;
  commentary: string;
}

interface LineItem {
  id: string;
  line_name: string;
  moves: MoveRecord[];
  initial_fen: string;
}

interface Repertoire {
  id: string;
  name: string;
  side: "WHITE" | "BLACK";
}

interface LearnClientProps {
  repertoire: Repertoire;
  initialLines: LineItem[];
}

export function LearnClient({ repertoire, initialLines }: LearnClientProps) {
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [game] = useState(() => new Chess());

  const activeLine = initialLines[currentLineIndex] || initialLines[0];

  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [boardFen, setBoardFen] = useState("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
  const [isLineComplete, setIsLineComplete] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [revealedCommentary, setRevealedCommentary] = useState("");
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const sessionControllerRef = useRef<ReviewSessionController | null>(null);

  // Keep state tracked securely for async timers
  const stateRef = useRef({ currentMoveIndex, activeLine, isLineComplete, hasFailed, isTransitioning });
  useEffect(() => {
    stateRef.current = { currentMoveIndex, activeLine, isLineComplete, hasFailed, isTransitioning };
  }, [currentMoveIndex, activeLine, isLineComplete, hasFailed, isTransitioning]);

  const totalLines = initialLines.length;
  const progressPercentage = totalLines > 0 ? Math.round((currentLineIndex / totalLines) * 100) : 0;

  // Initialize spacing session on mount
  useEffect(() => {
    if (initialLines.length === 0) return;

    // Convert variation target moves into SRS review states for our session controller
    const activeReviews: SRSData[] = [];
    initialLines.forEach((line) => {
      // Isolate expected target moves matching our practiced repertoire color side
      line.moves.forEach((move, index) => {
        const isWhiteMove = index % 2 === 0;
        const isUserTurn = (repertoire.side === "WHITE" && isWhiteMove) || (repertoire.side === "BLACK" && !isWhiteMove);

        if (isUserTurn) {
          // Derive baseline state pre-position board FEN
          const prevFen = index === 0 ? (line.initial_fen || "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1") : line.moves[index - 1].fen;
          activeReviews.push({
            fen: prevFen,
            correctMoveSan: move.san,
            countCorrect: 0,
            countWrong: 0,
            difficulty: 0.5,
            lastReview: null,
            halfLife: 1.0,
            nextReview: new Date().toISOString()
          });
        }
      });
    });

    sessionControllerRef.current = new ReviewSessionController(
      activeReviews,
      [],
      async (updatedData) => {
        try {
          await updatePositionProgressAction({
            fen: updatedData.fen,
            correctMoveSan: updatedData.correctMoveSan,
            wasCorrectFirstTry: updatedData.countWrong === 0,
          });
        } catch (e) {
          console.error("Failed to persist HLR updates:", e);
        }
      }
    );
  }, [initialLines, repertoire.side]);

  // Board state initializer
  const initializeLine = useCallback((line: LineItem) => {
    if (!line) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    game.reset();
    game.load(line.initial_fen || "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    
    setBoardFen(game.fen());
    setCurrentMoveIndex(0);
    setIsLineComplete(false);
    setHasFailed(false);
    setIsTransitioning(false);
    setRevealedCommentary("");

    if (repertoire.side === "BLACK" && line.moves.length > 0) {
      timeoutRef.current = setTimeout(() => {
        try {
          game.move(line.moves[0].san);
          setBoardFen(game.fen());
          setCurrentMoveIndex(1);
          if (line.moves[0].commentary) {
            setRevealedCommentary(line.moves[0].commentary);
          }
        } catch (err) {
          console.error("Failed executing automated white reply:", err);
        }
      }, 450);
    }
  }, [game, repertoire.side]);

  useEffect(() => {
    initializeLine(activeLine);
    return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
  }, [currentLineIndex, activeLine, initializeLine]);

  const makeComputerMove = (moveIndex: number) => {
    if (!activeLine || moveIndex >= activeLine.moves.length || stateRef.current.isTransitioning) return;

    const computerMove = activeLine.moves[moveIndex];
    try {
      game.move(computerMove.san);
      setBoardFen(game.fen());
      setCurrentMoveIndex(moveIndex + 1);

      if (computerMove.commentary) {
        setRevealedCommentary(computerMove.commentary);
      }
    } catch (e) {
      console.error("Engine failed processing step:", e);
    }
  };

  const advanceNextLine = (isSuccess: boolean) => {
    if (!activeLine) return;

    if (currentLineIndex < totalLines - 1) {
      setCurrentLineIndex(prev => prev + 1);
    } else {
      if (currentLineIndex === 0) {
        initializeLine(activeLine);
      } else {
        setCurrentLineIndex(0);
      }
    }
  };

  const onDrop = useCallback((args: any): boolean => {
    const { sourceSquare, targetSquare } = args;
    const state = stateRef.current;
    if (state.isLineComplete || state.hasFailed || state.isTransitioning || !state.activeLine) return false;

    const testGame = new Chess(game.fen());
    try {
      const attemptedMove = testGame.move({
        from: sourceSquare.toLowerCase(),
        to: targetSquare.toLowerCase(),
        promotion: "q"
      });

      if (!attemptedMove) return false;

      const expectedMove = state.activeLine.moves[state.currentMoveIndex];

      if (attemptedMove.san === expectedMove.san) {
        // Log correct attempt to HLR queue controller
        if (sessionControllerRef.current) {
          sessionControllerRef.current.handleAttempt(true);
        }

        game.move(attemptedMove.san);
        setBoardFen(game.fen());

        const nextIndex = state.currentMoveIndex + 1;
        setCurrentMoveIndex(nextIndex);

        if (expectedMove.commentary) {
          setRevealedCommentary(expectedMove.commentary);
        }

        if (nextIndex >= state.activeLine.moves.length) {
          setIsLineComplete(true);
          setIsTransitioning(true);
          timeoutRef.current = setTimeout(() => advanceNextLine(true), 1000);
        } else {
          timeoutRef.current = setTimeout(() => makeComputerMove(nextIndex), 500);
        }
        return true;
      } else {
        // Log mistake to our active HLR queue controller
        if (sessionControllerRef.current) {
          sessionControllerRef.current.handleAttempt(false);
        }

        setIsTransitioning(true);
        setHasFailed(true);
        setRevealedCommentary(`Incorrect continuation. Your repertoire line calls for: ${expectedMove.san}`);
        
        timeoutRef.current = setTimeout(() => advanceNextLine(false), 2200);
        return false;
      }
    } catch {
      return false;
    }
  }, [game]);

  const chessboardOptions = useMemo(() => ({
    id: "LearnBoard",
    position: boardFen,
    boardWidth: 460,
    allowDragging: !isLineComplete && !hasFailed && !isTransitioning && totalLines > 0,
    onPieceDrop: onDrop,
    boardOrientation: repertoire.side.toLowerCase() as "white" | "black",
    customDarkSquareStyle: { backgroundColor: "#1e293b" },
    customLightSquareStyle: { backgroundColor: "#e2e8f0" },
  }), [boardFen, isLineComplete, hasFailed, isTransitioning, totalLines, repertoire.side, onDrop]);

  if (totalLines === 0) {
    return (
      <div className="h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-200 p-4">
        <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-3 shadow-2xl">
          <h2 className="text-xl font-bold text-slate-300">Empty Repertoire Container</h2>
          <p className="text-xs text-slate-500">There are no lines saved in this repertoire pool available to drill.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-200 overflow-hidden">
      <div className="bg-slate-900/40 border-b border-slate-900 px-8 py-4 flex items-center justify-between gap-6">
        <div className="flex-1 max-w-xl">
          <div className="flex justify-between items-center mb-1.5 text-xs font-mono text-slate-400">
            <span>Repertoire Completion Tracker ({currentLineIndex + 1} of {totalLines} variations)</span>
            <span className="font-bold text-emerald-400">{progressPercentage}%</span>
          </div>
          <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800/60">
            <div 
              className="bg-emerald-500 h-full transition-all duration-500 ease-out" 
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Active Repertoire Practice</span>
          <span className="text-sm font-bold text-slate-100">{repertoire.name}</span>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_400px] flex-1 overflow-hidden">
        <div className="flex flex-col items-center justify-center p-6 bg-slate-950/40">
          <div className="mb-4 text-center">
            <h1 className="text-base font-bold text-slate-300 font-mono tracking-tight bg-slate-900/60 border border-slate-800/40 px-4 py-1.5 rounded-full">
              Target Variation: {activeLine?.line_name || "Committed Line Path Sequence"}
            </h1>
          </div>

          <div className="w-[460px] h-[460px] shadow-2xl rounded-2xl overflow-hidden border border-slate-800/80 bg-slate-900">
            <Chessboard options={chessboardOptions} />
          </div>
        </div>

        <div className="border-l border-slate-900 bg-slate-900/30 p-6 flex flex-col justify-between h-full">
          <div className="space-y-6">
            <div>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Practice Challenge</h2>
              <p className="text-xs text-slate-500 mt-1">
                Execute the registered memorized response for <span className="text-emerald-400 font-bold">{repertoire.side}</span>.
              </p>
            </div>

            <div className="bg-slate-950 border border-slate-900/80 rounded-xl p-5 min-h-[180px] flex flex-col justify-between shadow-inner">
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">Contextual Position Hints</span>
              <p className={`text-sm mt-3 font-medium leading-relaxed ${hasFailed ? "text-rose-400 font-mono text-xs bg-rose-950/10 border border-rose-500/10 p-2.5 rounded-lg" : "text-slate-300"}`}>
                {revealedCommentary || "Make a move on the grid board workspace to test variant recall metrics..."}
              </p>
              
              {isLineComplete && (
                <span className="text-xs text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-lg inline-block mt-4 self-start">
                  ✓ Line Completed! Loading next...
                </span>
              )}

              {hasFailed && (
                <span className="text-xs text-rose-400 font-bold bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-lg inline-block mt-4 self-start">
                  ✕ Mistake Logged. Retrying later...
                </span>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-900">
            {isLineComplete && (
              <div className="text-center text-xs font-mono text-emerald-400 font-bold py-5 bg-emerald-950/20 border border-emerald-500/20 rounded-xl animate-pulse">
                Recording successful HLR repetition loop...
              </div>
            )}
            {hasFailed && (
              <div className="text-center text-xs font-mono text-rose-400 font-bold py-5 bg-rose-950/20 border border-rose-500/20 rounded-xl animate-pulse">
                Updating HLR scheduling intervals...
              </div>
            )}
            {!isLineComplete && !hasFailed && (
              <div className="text-center text-xs font-mono text-slate-600 italic py-5 bg-slate-950/30 border border-slate-900/40 rounded-xl">
                Awaiting active move evaluation...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}