import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { auth } from "@/auth";
import { SignIn, SignOut } from "./components/sign-in";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chess Repertoire Builder",
  description: "Track and master your opening trees using FSRS spacing",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-50 antialiased min-h-screen flex flex-col">
        {/* Navigation Header */}
        <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 h-16 flex justify-between items-center">
            
            {/* Left Side: Logo & Main App Links */}
            <div className="flex items-center gap-8">
              <Link href="/" className="text-xl font-bold tracking-tight text-emerald-400 hover:opacity-90 transition-opacity">
                ♞ ChessTrainer
              </Link>
              
              {/* Functional navigation links when logged in */}
              {session?.user && (
                <nav className="hidden md:flex items-center gap-6">
                  <Link 
                    href="/create" 
                    className="text-sm font-medium text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    Create Repertoire
                  </Link>
                  <Link 
                    href="/explore" 
                    className="text-sm font-medium text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    Explore Openings
                  </Link>
                  <Link 
                    href="/profile" 
                    className="text-sm font-medium text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    My Repertoires
                  </Link>
                </nav>
              )}
            </div>

            {/* Right Side: Profile State & Sign Actions */}
            <div className="flex items-center gap-4">
              {session?.user ? (
                <div className="flex items-center gap-4">
                  {/* Clickable Profile Badge */}
                  <Link 
                    href="/profile" 
                    className="flex items-center gap-3 hover:opacity-80 transition-opacity group"
                    title="View My Repertoires"
                  >
                    <div className="hidden sm:flex flex-col text-right">
                      <span className="text-xs text-slate-400">Logged in as</span>
                      <span className="text-sm font-semibold text-slate-200 group-hover:text-emerald-400 transition-colors">
                        {session.user.name}
                      </span>
                    </div>

                    {session.user.image ? (
                      <div className="relative w-8 h-8 rounded-full border border-emerald-500/30 overflow-hidden group-hover:border-emerald-400 transition-colors">
                        <Image 
                          src={session.user.image} 
                          alt="User Avatar" 
                          width={32}
                          height={32}
                          className="object-cover"
                          referrerPolicy="no-referrer"
                          unoptimized
                        />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-slate-800 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-xs font-mono font-bold group-hover:border-emerald-400 transition-colors">
                        {session.user.name ? session.user.name[0].toUpperCase() : "P"}
                      </div>
                    )}
                  </Link>

                  <div className="h-4 w-px bg-slate-800" />
                  <SignOut />
                </div>
              ) : (
                <SignIn />
              )}
            </div>

          </div>
        </header>

        {/* Dynamic Route Workspace Views */}
        <main className="flex-1 max-w-7xl w-full mx-auto p-4">
          {children}
        </main>
      </body>
    </html>
  );
}