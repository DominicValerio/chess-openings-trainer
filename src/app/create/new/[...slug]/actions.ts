"use server";

import { auth } from "@/auth";
import { sql } from "@/lib/db";
import { redirect } from "next/navigation";

interface MoveRecord {
  san: string;
  fen: string;
  commentary: string;
}

interface LineData {
  id?: string;
  line_name: string;
  initial_fen?: string;
  moves: MoveRecord[];
}

export async function saveRepertoireAction(data: { 
  name: string; 
  side: string; 
  visibility: "PUBLIC" | "PRIVATE"; 
  lines: LineData[] 
}) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const userId = session.user.id;

  // 1. Create the base Repertoire container with the chosen visibility
  const rep = await sql<{ id: string }>(
    `INSERT INTO public.repertoires (user_id, name, side, visibility) 
     VALUES ($1, $2, $3, $4) 
     RETURNING id`,
    [userId, data.name, data.side, data.visibility]
  );
  
  const repertoireId = rep[0].id;

  // 2. Format and Batch Insert individual lines into the relational lines table
  const formattedLines = data.lines.map((line) => {
    const hasValidUuid = line.id && !line.id.startsWith("temp-");
    return {
      id: hasValidUuid ? line.id : crypto.randomUUID(),
      repertoire_id: repertoireId,
      line_name: line.line_name,
      initial_fen: line.initial_fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      moves: JSON.stringify(line.moves), 
    };
  });

  for (const line of formattedLines) {
    await sql(
      `INSERT INTO public.repertoire_lines (id, repertoire_id, line_name, moves, initial_fen)
       VALUES ($1, $2, $3, $4::jsonb, $5)`,
      [line.id, line.repertoire_id, line.line_name, line.moves, line.initial_fen]
    );
  }

  // 3. Extract all distinct user move-choices to initialize their SRS history
  const srsEntries: { fen: string; correct_move_san: string }[] = [];
  const seenKeys = new Set<string>();

  for (const line of data.lines) {
    let currentFen = line.initial_fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    
    for (const move of line.moves) {
      const isWhiteTurn = !currentFen.includes(" b ");
      const isRepertoireSide = data.side === "WHITE";
      const isUserMove = isWhiteTurn === isRepertoireSide;

      if (isUserMove) {
        const key = `${currentFen}::${move.san}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          srsEntries.push({
            fen: currentFen,
            correct_move_san: move.san
          });
        }
      }
      
      currentFen = move.fen;
    }
  }

  if (srsEntries.length > 0) {
    for (const entry of srsEntries) {
      await sql(
        `INSERT INTO public.user_srs_data (user_id, fen, correct_move_san)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, fen, correct_move_san) DO NOTHING`,
        [userId, entry.fen, entry.correct_move_san]
      );
    }
  }

  // 4. Redirect to the training interface page
  redirect(`/learn/${repertoireId}`);
}