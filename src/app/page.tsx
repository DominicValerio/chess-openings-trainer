// src/app/page.tsx
import { auth } from "@/auth";
import Link from "next/link";
import { SignIn } from "./components/sign-in"; // Adjust import path to match your setup

export default async function HomePage() {
  const session = await auth();

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-10rem)] py-12 text-center">
      {/* Hero Section */}
      <div className="max-w-3xl space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-4 animate-pulse">
          ⚡ Powered by FSRS Spaced Repetition
        </div>
        
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight bg-gradient-to-b from-slate-50 to-slate-300 bg-clip-text text-transparent">
          Master Your Chess Openings, <br />
          <span className="text-emerald-400">Permanently.</span>
        </h1>
        
        <p className="text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Stop memorizing lines blindly. Build custom opening trees, track your memory retention curve, and drill positional variants exactly when you are about to forget them.
        </p>
      </div>

      {/* Dynamic Action Panel */}
      <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 justify-center w-full max-w-md">
        {session?.user ? (
          <>
            <Link
              href="/explore"
              className="w-full sm:w-auto px-6 py-3 text-sm font-semibold text-slate-950 bg-emerald-400 rounded-lg hover:bg-emerald-300 transition-all duration-200 shadow-lg shadow-emerald-500/10 text-center"
            >
              Train Openings
            </Link>
            <Link
              href="/create"
              className="w-full sm:w-auto px-6 py-3 text-sm font-semibold text-slate-200 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 transition-all duration-200 text-center"
            >
              Build New Tree
            </Link>
          </>
        ) : (
          <div className="w-full flex flex-col items-center gap-4 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm">
            <p className="text-sm text-slate-400">
              Sign in to sync your custom repertoire paths across device spaces.
            </p>
            <SignIn />
          </div>
        )}
      </div>

      {/* App Highlights / Value Proposition Grid */}
      <div className="grid gap-6 mt-20 sm:grid-cols-3 max-w-5xl w-full text-left">
        <div className="p-6 rounded-xl border border-slate-900 bg-slate-900/20 space-y-2">
          <div className="text-2xl text-emerald-400">🪵</div>
          <h3 className="font-bold text-slate-200 text-lg">Visual Tree Editor</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Map out move configurations dynamically. Branch variations from critical candidates and automatically keep track of exact FEN states.
          </p>
        </div>

        <div className="p-6 rounded-xl border border-slate-900 bg-slate-900/20 space-y-2">
          <div className="text-2xl text-emerald-400">📈</div>
          <h3 className="font-bold text-slate-200 text-lg">FSRS Spacing Algorithm</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Utilizes modern Free Spaced Repetition parameters to predict your memory decay. Spend time drilling lines that need focus, skip lines you know well.
          </p>
        </div>

        <div className="p-6 rounded-xl border border-slate-900 bg-slate-900/20 space-y-2">
          <div className="text-2xl text-emerald-400">🎯</div>
          <h3 className="font-bold text-slate-200 text-lg">Blind Variation Drilling</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Test yourself against unexpected engine refutations. Learn to spot tactical hazards and find key positional shifts in your chosen structures.
          </p>
        </div>
      </div>
    </div>
  );
}