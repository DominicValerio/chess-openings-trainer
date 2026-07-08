"use server";
import { auth } from "@/auth";
import { sql } from "@/lib/db";
import { redirect } from "next/navigation";

export async function saveRepertoireAction(data: { name: string; side: string; lines: any[] }) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  // 1. Create the master repertoire
  const rep = await sql<{ id: string }>(
    `INSERT INTO repertoires (user_id, name, side) VALUES ($1, $2, $3) RETURNING id`,
    [session.user.id, data.name, data.side]
  );
  
  const repertoireId = rep[0].id;

  // 2. Bulk insert all lines matching the updated JSONB schema
  for (const line of data.lines) {
    await sql(
      `INSERT INTO repertoire_lines (repertoire_id, line_name, moves, initial_fen) VALUES ($1, $2, $3, $4)`,
      [
        repertoireId, 
        line.line_name, 
        JSON.stringify(line.moves), // Stringify object array containing individual move annotations
        line.initial_fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
      ]
    );
  }

  // 3. Redirect to the permanent page
  redirect(`/learn/${repertoireId}`);
}