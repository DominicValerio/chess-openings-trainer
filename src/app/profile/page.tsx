import { auth } from "@/auth";
import { sql } from "@/lib/db";
import { redirect } from "next/navigation";
import { ProfileClient, RepertoireItem } from "./profile-client";

export default async function ProfilePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/");
  }

  const rows = await sql<{
    id: string;
    name: string;
    side: "WHITE" | "BLACK";
    visibility: "PUBLIC" | "PRIVATE";
    created_at: Date;
    line_count: string;
  }>(
    `SELECT 
       r.id, 
       r.name, 
       r.side, 
       r.visibility, 
       r.created_at,
       COUNT(rl.id) AS line_count
     FROM public.repertoires r
     LEFT JOIN public.repertoire_lines rl ON r.id = rl.repertoire_id
     WHERE r.user_id = $1
     GROUP BY r.id
     ORDER BY r.created_at DESC`,
    [session.user.id]
  );

  const repertoires: RepertoireItem[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    side: row.side,
    visibility: row.visibility,
    createdAt: row.created_at,
    lineCount: parseInt(row.line_count, 10) || 0,
  }));

  return <ProfileClient repertoires={repertoires} />;
}