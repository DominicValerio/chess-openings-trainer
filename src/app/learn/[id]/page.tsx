import { LearnClient } from "./learn-client"; // Adjust to your actual path
import { sql } from "@/lib/db";
import { notFound } from "next/navigation";

export default async function ViewRepertoirePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
 
  // 1. Fetch persistent repertoire info
  const reps = await sql<any>(`SELECT * FROM repertoires WHERE id = $1`, [id]);
  if (!reps[0]) notFound();
  const repertoire = reps[0];

  // 2. Fetch associated saved lines
  const lines = await sql<any>(`SELECT * FROM repertoire_lines WHERE repertoire_id = $1`, [id]);

  return (
    <LearnClient 
      repertoire={repertoire} 
      initialLines={lines} 
    />
  );
}