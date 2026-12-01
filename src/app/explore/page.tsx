import { auth } from "@/auth";
import { sql } from "@/lib/db";
import Link from "next/link";
import { redirect } from "next/navigation";

interface RepertoireCatalogItem {
  id: string;
  userId: string | null;
  name: string;
  side: "WHITE" | "BLACK";
  visibility: "PUBLIC" | "PRIVATE";
  createdAt: Date;
}

export default async function ExplorePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/");
  }

  // 1. Fetch public master lines, the current user's lines, or any other user's public lines
  // 2. Map snake_case database columns to our camelCase frontend interface
  const dbRows = await sql<{
    id: string;
    user_id: string | null;
    name: string;
    side: "WHITE" | "BLACK";
    visibility: "PUBLIC" | "PRIVATE";
    created_at: Date;
  }>(
    `SELECT id, user_id, name, side, visibility, created_at 
     FROM repertoires 
     WHERE user_id IS NULL 
        OR user_id = $1 
        OR visibility = 'PUBLIC'
     ORDER BY created_at DESC`,
    [session.user.id]
  );

  const repertoires: RepertoireCatalogItem[] = dbRows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    side: row.side,
    visibility: row.visibility,
    createdAt: row.created_at,
  }));

  return (
    <div className="space-y-8 py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-100">
          Explore Openings
        </h1>
        <p className="text-slate-400 mt-2">
          Select a master layout or load one of your custom training repertoires to begin drilling positions.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {repertoires.map((rep) => {
          const isOwner = rep.userId === session.user.id;
          const isMaster = rep.userId === null;

          return (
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
                  
                  <div className="flex gap-1.5 items-center">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                      isMaster 
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                        : isOwner
                        ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                        : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                    }`}>
                      {isMaster ? "Master Line" : isOwner ? "Your Repertoire" : "Community Line"}
                    </span>
                    {!isMaster && (
                      <span className="text-xs">
                        {rep.visibility === "PRIVATE" ? "🔒" : "🌐"}
                      </span>
                    )}
                  </div>
                </div>

                <h2 className="text-xl font-bold text-slate-200 group-hover:text-emerald-400 transition-colors">
                  {rep.name}
                </h2>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800/60 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-mono">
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
          );
        })}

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