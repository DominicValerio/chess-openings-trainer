// app/create/new/[...slug]/create-client.tsx
/* eslint-disable react-hooks/purity */
"use client";
import { useState } from "react";
import Link from "next/link";
import { Chessboard } from "react-chessboard";
import { Chess } from "chess.js";
import { saveRepertoireAction } from "./actions";

interface MoveRecord {
  san: string;
  fen: string;
  commentary: string;
}

export function CreateClient({ repertoire, initialLines, isDraft }: any) {
  const [lines, setLines] = useState(initialLines);
  const [game] = useState(() => new Chess());
  
  const [boardFen, setBoardFen] = useState(game.fen());
  const [lineName, setLineName] = useState("");
  
  const [moveHistory, setMoveHistory] = useState<MoveRecord[]>([]);
  const [selectedMoveIndex, setSelectedMoveIndex] = useState<number | null>(null);
  
  // Track visibility state
  const [visibility, setVisibility] = useState<"PUBLIC" | "PRIVATE">("PRIVATE");
  
  // Track if we are updating an existing committed line
  const [editingLineId, setEditingLineId] = useState<string | null>(null);

  const onDrop = ({ sourceSquare, targetSquare }: { piece: string; sourceSquare: string; targetSquare: string }) => {
    const cleanSource = sourceSquare.toLowerCase();
    const cleanTarget = targetSquare.toLowerCase();

    const pieceOnSquare = game.get(cleanSource as any);
    if (!pieceOnSquare || pieceOnSquare.color !== game.turn()) {
      console.warn(`It is ${game.turn() === "w" ? "White" : "Black"}'s turn.`);
      return false; 
    }

    try {
      const move = game.move({
        from: cleanSource,
        to: cleanTarget,
        promotion: "q", 
      });

      if (!move) return false;

      const updatedHistory = [...moveHistory, {
        san: move.san,
        fen: game.fen(),
        commentary: ""
      }];

      setMoveHistory(updatedHistory);
      setBoardFen(game.fen());
      setSelectedMoveIndex(updatedHistory.length - 1);
      return true;
    } catch (error) {
      return false; 
    }
  };

  const resetBoard = () => {
    game.reset();
    setBoardFen(game.fen());
    setMoveHistory([]);
    setSelectedMoveIndex(null);
    setEditingLineId(null);
    setLineName("");
  };

  const handleCommentaryChange = (text: string) => {
    if (selectedMoveIndex === null) return;
    const updated = [...moveHistory];
    updated[selectedMoveIndex].commentary = text;
    setMoveHistory(updated);
  };

  const handleSelectMove = (index: number) => {
    setSelectedMoveIndex(index);
    setBoardFen(moveHistory[index].fen);
    game.load(moveHistory[index].fen);
  };

  const handleLoadLineForEditing = (line: any) => {
    setEditingLineId(line.id);
    setLineName(line.line_name);
    setMoveHistory(line.moves || []);
    
    if (line.moves && line.moves.length > 0) {
      const lastMoveIndex = line.moves.length - 1;
      const targetFen = line.moves[lastMoveIndex].fen;
      
      setBoardFen(targetFen);
      game.load(targetFen);
      setSelectedMoveIndex(lastMoveIndex);
    } else {
      game.reset();
      setBoardFen(game.fen());
      setSelectedMoveIndex(null);
    }
  };

  const handleAddLine = () => {
    if (moveHistory.length === 0) {
      alert("Make some moves on the board first!");
      return;
    }

    if (editingLineId) {
      setLines(lines.map((l: any) => l.id === editingLineId 
        ? { ...l, line_name: lineName || l.line_name, moves: moveHistory }
        : l
      ));
    } else {
      const uniqueId = `temp-${Date.now()}`;
      const newLine = {
        id: uniqueId,
        line_name: lineName || `Line with ${moveHistory[0].san}...`,
        moves: moveHistory,
        initial_fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
      };
      setLines([...lines, newLine]);
    }

    resetBoard();
  };

  const handleSave = async () => {
    await saveRepertoireAction({
      name: repertoire.name,
      side: repertoire.side,
      visibility: visibility,
      lines: lines,
    });
  };

  const chessboardOptions: any = {
    id: "ConfigBoard",
    position: boardFen,
    boardWidth: 450,
    allowDragging: true,
    onPieceDrop: onDrop,
    customDarkSquareStyle: { backgroundColor: "#1e293b" },
    customLightSquareStyle: { backgroundColor: "#e2e8f0" },
  };

  return (
    <div className="grid grid-cols-[300px_1fr_350px] h-screen bg-slate-950 text-slate-200 overflow-hidden">
      
      {/* 1. LEFT COLUMN: Line List & Repertoire Configuration Sidebar */}
      <div className="border-r border-slate-800 p-6 flex flex-col justify-between h-full bg-slate-900/20">
        <div className="space-y-6">
          <div>
            <h1 className="text-xl font-bold text-emerald-400">{repertoire.name}</h1>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">{repertoire.side} REPERTOIRE</p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-3">Saved/Drafted Lines</h3>
            <div className="space-y-3 max-h-[45vh] overflow-y-auto pr-1">
              {lines.length === 0 ? (
                <p className="text-xs text-slate-500 italic">No lines created yet.</p>
              ) : (
                lines.map((line: any) => {
                  const isActiveSelection = editingLineId === line.id;
                  return (
                    <div 
                      key={line.id} 
                      onClick={() => handleLoadLineForEditing(line)}
                      className={`p-3 rounded-lg border flex justify-between items-center cursor-pointer transition-all ${
                        isActiveSelection 
                          ? "bg-emerald-950/30 border-emerald-500/40 shadow-inner" 
                          : "bg-slate-900 border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex flex-col min-w-0">
                        <span className={`font-mono text-sm truncate ${isActiveSelection ? "text-emerald-400 font-bold" : "text-slate-300"}`}>
                          {line.line_name}
                        </span>
                        <span className="text-[10px] text-slate-500 truncate font-mono mt-0.5">
                          {Array.isArray(line.moves) ? line.moves.slice(0, 3).map((m: any) => m.san).join(" ") : ""}...
                        </span>
                      </div>
                      {!isDraft && (
                        <Link 
                          href={`/learn/engine/${line.id}`} 
                          className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded shrink-0 ml-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Edit
                        </Link>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
        
        {isDraft && (
          <div className="space-y-4 pt-4 border-t border-slate-900">
            {/* Visibility Toggle Selector */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider block">
                Repertoire Visibility
              </label>
              <div className="grid grid-cols-2 bg-slate-900/50 border border-slate-800 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setVisibility("PRIVATE")}
                  className={`py-1.5 text-xs rounded-lg transition-all ${
                    visibility === "PRIVATE"
                      ? "bg-slate-800 text-emerald-400 font-bold"
                      : "text-slate-500 hover:text-slate-300"
                  }`}
                >
                  🔒 Private
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility("PUBLIC")}
                  className={`py-1.5 text-xs rounded-lg transition-all ${
                    visibility === "PUBLIC"
                      ? "bg-slate-800 text-emerald-400 font-bold"
                      : "text-slate-500 hover:text-slate-300"
                  }`}
                >
                  🌐 Public
                </button>
              </div>
            </div>

            <button 
              onClick={handleSave} 
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black py-3 rounded-xl transition-colors text-sm shadow-lg shadow-emerald-600/10"
            >
              Save Repertoire to DB
            </button>
          </div>
        )}
      </div>

      {/* 2. MIDDLE COLUMN: Interactive Chessboard */}
      <div className="p-8 flex flex-col items-center justify-center h-full">
        <div className="w-[450px] h-[450px] shadow-2xl shadow-emerald-500/5 rounded-xl overflow-hidden border border-slate-800 bg-slate-900">
          <Chessboard options={chessboardOptions} />
        </div>
        <div className="mt-4 flex gap-4">
          <button 
            onClick={resetBoard}
            className="px-4 py-1.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-xs text-slate-400 rounded-md transition-colors"
          >
            Clear / Reset Board
          </button>
        </div>
      </div>

      {/* 3. RIGHT COLUMN: Interactive Move Notation Ledger & Specific Annotation Blocks */}
      <div className="border-l border-slate-800 p-6 flex flex-col justify-between h-full bg-slate-900/10">
        <div className="space-y-6 flex-grow flex flex-col overflow-hidden">
          <div>
            <h2 className="text-lg font-bold text-slate-100">
              {editingLineId ? "Modifying Committed Line" : "Line Configuration"}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Click any move in the history stream to annotate that exact moment.</p>
          </div>

          <div className="flex-grow bg-slate-950 border border-slate-900 rounded-xl p-4 overflow-y-auto">
            <span className="text-xs font-bold text-slate-500 uppercase block mb-2 tracking-wider">Notation History</span>
            {moveHistory.length === 0 ? (
              <span className="text-sm text-slate-600 italic block mt-2">Move pieces to register step records...</span>
            ) : (
              <div className="flex flex-col gap-1.5 font-mono text-sm text-slate-300">
                {Array.from({ length: Math.ceil(moveHistory.length / 2) }).map((_, pairIndex) => {
                  const moveNumber = pairIndex + 1;
                  const whiteIdx = pairIndex * 2;
                  const blackIdx = pairIndex * 2 + 1;

                  return (
                    <div key={pairIndex} className="grid grid-cols-3 bg-slate-900/40 px-2 py-1 rounded items-center">
                      <span className="text-slate-500">{moveNumber}.</span>
                      
                      <span 
                        onClick={() => handleSelectMove(whiteIdx)}
                        className={`cursor-pointer px-1.5 py-0.5 rounded transition-colors ${
                          selectedMoveIndex === whiteIdx 
                            ? "bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30" 
                            : "hover:bg-slate-800"
                        }`}
                      >
                        {moveHistory[whiteIdx].san}
                      </span>

                      {moveHistory[blackIdx] ? (
                        <span 
                          onClick={() => handleSelectMove(blackIdx)}
                          className={`cursor-pointer px-1.5 py-0.5 rounded transition-colors ${
                            selectedMoveIndex === blackIdx 
                              ? "bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30" 
                              : "hover:bg-slate-800"
                          }`}
                        >
                          {moveHistory[blackIdx].san}
                        </span>
                      ) : (
                        <span />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase text-slate-500 tracking-wider">Line Designation Label</label>
              <input
                type="text"
                value={lineName}
                onChange={(e) => setLineName(e.target.value)}
                placeholder="e.g., Mainline Classical Variation"
                className="w-full bg-slate-900/50 border border-slate-800 focus:border-emerald-500/50 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase text-slate-400 tracking-wider flex justify-between">
                <span>Move Annotation / Analysis</span>
                {selectedMoveIndex !== null && (
                  <span className="text-emerald-400 font-mono normal-case">
                    For: {Math.floor(selectedMoveIndex / 2) + 1}.{selectedMoveIndex % 2 === 0 ? "" : ".."}{moveHistory[selectedMoveIndex].san}
                  </span>
                )}
              </label>
              <textarea
                disabled={selectedMoveIndex === null}
                value={selectedMoveIndex !== null ? moveHistory[selectedMoveIndex].commentary : ""}
                onChange={(e) => handleCommentaryChange(e.target.value)}
                placeholder={selectedMoveIndex !== null ? "Explain goals, key traps, positional variants for this specific move..." : "Select a move above to add specific commentary."}
                rows={4}
                className="w-full bg-slate-900/50 border border-slate-800 focus:border-emerald-500/50 rounded-xl px-4 py-2.5 text-xs text-slate-200 placeholder-slate-600 disabled:placeholder-slate-700 disabled:cursor-not-allowed outline-none resize-none transition-colors"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 mt-4 border-t border-slate-900">
          <button
            onClick={handleAddLine}
            className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold text-sm rounded-xl border border-emerald-500/10 transition-colors"
          >
            {editingLineId ? "✓ Update Line Changes" : "+ Commit Line to Repertoire"}
          </button>
        </div>
      </div>

    </div>
  );
}