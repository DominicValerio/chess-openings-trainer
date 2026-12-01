// src/app/learn/[id]/page.tsx
import { LearnClient } from "./learn-client";
import { sql } from "@/lib/db";
import { notFound } from "next/navigation";

export default async function ViewRepertoirePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // 1. Fetch the primary repertoire record
  const reps = await sql<any>(`SELECT * FROM public.repertoires WHERE id = $1`, [id]);
  if (!reps[0]) notFound();
  
  const repertoire = reps[0];

  // 2. Query child lines mapping to this repertoire from public.repertoire_lines
  const lines = await sql<any>(
    `SELECT id, line_name, moves, initial_fen 
     FROM public.repertoire_lines 
     WHERE repertoire_id = $1
     ORDER BY created_at ASC`,
    [id]
  );

  return (
    <LearnClient 
      repertoire={repertoire} 
      initialLines={lines || []} 
    />
  );
}