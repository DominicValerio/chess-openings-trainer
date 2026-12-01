"use server";

import { auth } from "@/auth";
import { sql } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function updateRepertoireAction(data: {
  repertoireId: string;
  name: string;
  visibility: "PUBLIC" | "PRIVATE";
}) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const userId = session.user.id;

  // Verify ownership before updating
  await sql(
    `UPDATE public.repertoires 
     SET name = $1, visibility = $2
     WHERE id = $3 AND user_id = $4`,
    [data.name, data.visibility, data.repertoireId, userId]
  );

  revalidatePath("/profile");
  revalidatePath("/explore");
}

export async function deleteRepertoireAction(repertoireId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const userId = session.user.id;

  // 1. First, delete associated repertoire lines
  await sql(
    `DELETE FROM public.repertoire_lines 
     WHERE repertoire_id = $1 AND repertoire_id IN (
       SELECT id FROM public.repertoires WHERE user_id = $2
     )`,
    [repertoireId, userId]
  );

  // 2. Delete the parent repertoire entry
  await sql(
    `DELETE FROM public.repertoires 
     WHERE id = $1 AND user_id = $2`,
    [repertoireId, userId]
  );

  revalidatePath("/profile");
  revalidatePath("/explore");
}