/* eslint-disable react-hooks/immutability */
/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/purity */
"use client";
import { useState, useEffect } from "react";
import { Chessboard } from "react-chessboard";
import { Chess } from "chess.js";
import { updateLineProgressAction } from "./actions";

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

  // Protect against empty arrays gracefully
  const activeLine = initialLines[currentLineIndex] || initialLines[0];

  // Engine state pointers
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [boardFen, setBoardFen] = useState("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
  const [isLineComplete, setIsLineComplete] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [revealedCommentary, setRevealedCommentary] = useState("");

  // Progress metrics for the entire repertoire session stack
  const totalLines = initialLines.length;
  const progressPercentage = totalLines > 0 ? Math.round((currentLineIndex / totalLines) * 100) : 0;

  // Sync board position and reset parameters when the active line sequence shifts
  useEffect(() => {
    if (!activeLine) return;

    game.load(activeLine.initial_fen || "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    setBoardFen(game.fen());
    setCurrentMoveIndex(0);
    setIsLineComplete(false);
    setHasFailed(false);
    setRevealedCommentary("");

    // Auto-reply context: If drilling a Black repertoire line, the engine plays White's first move automatically
    if (repertoire.side === "BLACK" && activeLine.moves.length > 0) {
      setTimeout(() => makeComputerMove(0), 450);
    }
  }, [currentLineIndex, activeLine]);

  const makeComputerMove = (moveIndex: number) => {
    if (!activeLine || moveIndex >= activeLine.moves.length) return;

    const computerMove = activeLine.moves[moveIndex];
    game.move(computerMove.san);
    setBoardFen(game.fen());
    setCurrentMoveIndex(moveIndex + 1);

    if (computerMove.commentary) {
      setRevealedCommentary(computerMove.commentary);
    }
  };

  const advanceNextLine = (isSuccess: boolean) => {
    if (!activeLine) return;

    const rating = isSuccess ? 3 : 1;
    
    updateLineProgressAction({ 
      lineId: activeLine.id, 
      rating 
    }).catch(err => console.error("Failed to sync SRS metrics:", err));

    if (currentLineIndex < totalLines - 1) {
      setCurrentLineIndex(prev => prev + 1);
    } else {
      // Loop seamlessly back around to the first line sequence without breaking screen canvas frames
      setCurrentLineIndex(0);
    }
  };

  const onDrop = ({ sourceSquare, targetSquare }: { piece: string; sourceSquare: string; targetSquare: string }): boolean => {
    if (isLineComplete || hasFailed || !activeLine) return false;

    const testGame = new Chess(game.fen());
    try {
      const attemptedMove = testGame.move({
        from: sourceSquare.toLowerCase(),
        to: targetSquare.toLowerCase(),
        promotion: "q"
      });

      if (!attemptedMove) return false;

      const expectedMove = activeLine.moves[currentMoveIndex];

      // Validate user played the target SAN sequence
      if (attemptedMove.san === expectedMove.san) {
        game.move(attemptedMove.san);
        setBoardFen(game.fen());

        const nextIndex = currentMoveIndex + 1;
        setCurrentMoveIndex(nextIndex);

        if (expectedMove.commentary) {
          setRevealedCommentary(expectedMove.commentary);
        }

        // Check if the entire sequence is fully traced
        if (nextIndex >= activeLine.moves.length) {
          setIsLineComplete(true);
          setTimeout(() => advanceNextLine(true), 1000);
        } else {
          setTimeout(() => makeComputerMove(nextIndex), 500);
        }
        return true;
      } else {
        setHasFailed(true);
        setRevealedCommentary(`Incorrect continuation. Your repertoire line calls for: ${expectedMove.san}`);
        setTimeout(() => advanceNextLine(false), 2200);
        return false;
      }
    } catch {
      return false;
    }
  };

  const chessboardOptions: any = {
    id: "LearnBoard",
    position: boardFen,
    boardWidth: 460,
    allowDragging: !isLineComplete && !hasFailed && totalLines > 0,
    onPieceDrop: onDrop,
    boardOrientation: repertoire.side.toLowerCase(),
    customDarkSquareStyle: { backgroundColor: "#1e293b" },
    customLightSquareStyle: { backgroundColor: "#e2e8f0" },
  };

  // Safe guard layout container for edge instances when a repertoire configuration lacks lines completely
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
      
      {/* 1. VISUAL PROGRESS BAR TOP TRAY FOR ALL REPERTOIRE LINES */}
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

      {/* 2. DEDICATED TRAINING DESK INTERACTIVE ENVIRONMENT */}
      <div className="grid grid-cols-[1fr_400px] flex-1 overflow-hidden">
        
        {/* CENTER INTERACTIVE PIECE CANVAS */}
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

        {/* SIDE CONSOLE DESK: INTERPRETATIVE COMMENTARY BOX & AUTOMATION METRICS */}
        <div className="border-l border-slate-900 bg-slate-900/30 p-6 flex flex-col justify-between h-full">
          <div className="space-y-6">
            <div>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Practice Challenge</h2>
              <p className="text-xs text-slate-500 mt-1">
                Execute the registered memorized response for <span className="text-emerald-400 font-bold">{repertoire.side}</span>.
              </p>
            </div>

            {/* Micro-Annotation Dashboard Layer */}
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

          {/* AUTOMATED MONITOR INDICATOR STATUS FOOTER */}
          <div className="pt-4 border-t border-slate-900">
            {isLineComplete && (
              <div className="text-center text-xs font-mono text-emerald-400 font-bold py-5 bg-emerald-950/20 border border-emerald-500/20 rounded-xl animate-pulse">
                Recording successful repetition loop...
              </div>
            )}
            {hasFailed && (
              <div className="text-center text-xs font-mono text-rose-400 font-bold py-5 bg-rose-950/20 border border-rose-500/20 rounded-xl animate-pulse">
                Updating review scheduling intervals...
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