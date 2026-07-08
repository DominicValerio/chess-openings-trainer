// src/app/explore/page.tsx
import { auth } from "@/auth";
import { sql } from "@/lib/db";
import Link from "next/link";
import { redirect } from "next/navigation";

interface RepertoireCatalogItem {
  id: string;
  userId: string | null;
  name: string;
  side: "WHITE" | "BLACK";
  createdAt: Date;
}

export default async function ExplorePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/");
  }

  // Fetch your newly created repertoire lines from the DB!
  const repertoires = await sql<RepertoireCatalogItem>(
    `SELECT id, user_id, name, side, created_at 
     FROM repertoires 
     WHERE user_id IS NULL OR user_id = $1
     ORDER BY created_at DESC`,
    [session.user.id]
  );

  return (
    <div className="space-y-8 py-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-100">
          Explore Openings
        </h1>
        <p className="text-slate-400 mt-2">
          Select a master layout or load one of your custom training repertoires to begin drilling positions.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {repertoires.map((rep) => (
          <div 
            key={rep.id} 
            className="flex flex-col justify-between p-6 rounded-xl border border-slate-800 bg-slate-900/40 hover:border-emerald-500/40 transition-all duration-200 group"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className={`px-2.5 py-1 rounded text-xs font-bold tracking-wide border ${
                  rep.side === "WHITE" 
                    ? "bg-slate-100 text-slate-900 border-slate-300" 
                    : "bg-slate-950 text-slate-100 border-slate-800"
                }`}>
                  {rep.side}
                </span>
                
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  rep.userId === null 
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                    : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                }`}>
                  {rep.userId === null ? "Master Line" : "Custom Repertoire"}
                </span>
              </div>

              <h2 className="text-xl font-bold text-slate-200 group-hover:text-emerald-400 transition-colors">
                {rep.name}
              </h2>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800/60 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Added {new Date(rep.createdAt).toLocaleDateString()}
              </span>
              
              <Link 
                href={`/learn/${rep.id}`}
                className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 group/link"
              >
                Train Lines 
                <span className="transform group-hover/link:translate-x-0.5 transition-transform">→</span>
              </Link>
            </div>
          </div>
        ))}

        {repertoires.length === 0 && (
          <div className="col-span-full border border-dashed border-slate-800 rounded-xl p-12 text-center">
            <p className="text-slate-400 font-medium">No repertoire modules loaded yet.</p>
            <Link 
              href="/create" 
              className="mt-4 inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-slate-900 bg-emerald-400 rounded-md hover:bg-emerald-300 transition-colors"
            >
              Build Your First Tree
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}