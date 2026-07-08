"use client";

import { useRouter } from "next/navigation";

export default function CreateRepertoirePage() {
  const router = useRouter();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    
    const formData = new FormData(event.currentTarget);
    const name = formData.get("name") as string;
    const side = formData.get("side") as string;

    // Safely URL-encode the values to handle spaces and special characters in the name
    const encodedName = encodeURIComponent(name);
    const encodedSide = encodeURIComponent(side);
    
    // Redirect cleanly to the new explicit segment structure: /learn/new/SIDE/NAME
    router.push(`create/new/${encodedSide}/${encodedName}`);
  }

  return (
    <div className="max-w-md mx-auto py-12">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-black text-slate-100">Create Repertoire</h1>
          <p className="text-sm text-slate-400 mt-1">
            Build your opening canvas. You&apos;ll draft it locally before saving.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase text-slate-400">Repertoire Name</label>
            <input
              type="text"
              name="name"
              required
              placeholder="e.g., King's Indian Defense"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase text-slate-400">Playing Side</label>
            <select
              name="side"
              required
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none"
            >
              <option value="WHITE">WHITE</option>
              <option value="BLACK">BLACK</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl transition-colors"
          >
            Prepare Editor →
          </button>
        </form>
      </div>
    </div>
  );
}