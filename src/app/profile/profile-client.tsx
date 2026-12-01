"use client";

import { useState } from "react";
import Link from "next/link";
import { updateRepertoireAction, deleteRepertoireAction } from "./actions";

export interface RepertoireItem {
  id: string;
  name: string;
  side: "WHITE" | "BLACK";
  visibility: "PUBLIC" | "PRIVATE";
  createdAt: Date;
  lineCount: number;
}

export function ProfileClient({ repertoires }: { repertoires: RepertoireItem[] }) {
  const [editingRep, setEditingRep] = useState<RepertoireItem | null>(null);
  const [deletingRep, setDeletingRep] = useState<RepertoireItem | null>(null);

  // Edit Form state
  const [editName, setEditName] = useState("");
  const [editVisibility, setEditVisibility] = useState<"PUBLIC" | "PRIVATE">("PRIVATE");

  // Loading indicator states
  const [isSubmitting, setIsSubmitting] = useState(false);

  const openEditModal = (rep: RepertoireItem) => {
    setEditingRep(rep);
    setEditName(rep.name);
    setEditVisibility(rep.visibility);
  };

  const handleUpdate = async () => {
    if (!editingRep || !editName.trim()) return;
    setIsSubmitting(true);
    try {
      await updateRepertoireAction({
        repertoireId: editingRep.id,
        name: editName.trim(),
        visibility: editVisibility,
      });
      setEditingRep(null);
    } catch (error) {
      console.error("Failed to update repertoire:", error);
      alert("An error occurred while saving updates.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingRep) return;
    setIsSubmitting(true);
    try {
      await deleteRepertoireAction(deletingRep.id);
      setDeletingRep(null);
    } catch (error) {
      console.error("Failed to delete repertoire:", error);
      alert("An error occurred while deleting the repertoire.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center border-b border-slate-800 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-100">My Repertoires</h1>
          <p className="text-slate-400 mt-1 text-sm">
            Manage, edit metadata, or purge your customized opening trees.
          </p>
        </div>
        <Link
          href="/create"
          className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl transition-colors shadow-lg shadow-emerald-500/10"
        >
          + Build New Repertoire
        </Link>
      </div>

      {/* Grid List */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {repertoires.map((rep) => (
          <div
            key={rep.id}
            className="flex flex-col justify-between p-6 rounded-xl border border-slate-800 bg-slate-900/40 hover:border-slate-700 transition-all group"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <span
                  className={`px-2.5 py-1 rounded text-xs font-bold tracking-wide border ${
                    rep.side === "WHITE"
                      ? "bg-slate-100 text-slate-900 border-slate-300"
                      : "bg-slate-950 text-slate-100 border-slate-800"
                  }`}
                >
                  {rep.side}
                </span>

                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full border ${
                    rep.visibility === "PUBLIC"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      : "bg-slate-800 text-slate-400 border-slate-700"
                  }`}
                >
                  {rep.visibility === "PUBLIC" ? "🌐 Public" : "🔒 Private"}
                </span>
              </div>

              <h2 className="text-xl font-bold text-slate-100">{rep.name}</h2>
              <p className="text-xs text-slate-500 mt-2 font-mono">
                {rep.lineCount} {rep.lineCount === 1 ? "Line" : "Lines"} configured
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
              <div className="flex gap-2">
                <button
                  onClick={() => openEditModal(rep)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 rounded-lg transition-colors border border-slate-700"
                >
                  Edit
                </button>
                <button
                  onClick={() => setDeletingRep(rep)}
                  className="px-3 py-1.5 bg-red-950/40 hover:bg-red-900/50 text-xs font-medium text-red-400 rounded-lg transition-colors border border-red-900/40"
                >
                  Delete
                </button>
              </div>

              <Link
                href={`/learn/${rep.id}`}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
              >
                Train →
              </Link>
            </div>
          </div>
        ))}

        {repertoires.length === 0 && (
          <div className="col-span-full border border-dashed border-slate-800 rounded-xl p-12 text-center">
            <p className="text-slate-400 font-medium">You haven&apos;t built any custom repertoires yet.</p>
            <Link
              href="/create"
              className="mt-4 inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-slate-900 bg-emerald-400 rounded-md hover:bg-emerald-300 transition-colors"
            >
              Build Your First Repertoire
            </Link>
          </div>
        )}
      </div>

      {/* EDIT MODAL */}
      {editingRep && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100">Edit Repertoire Settings</h3>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider block">
                  Repertoire Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500/50 rounded-xl px-4 py-2.5 text-sm text-slate-100 outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider block">
                  Visibility
                </label>
                <div className="grid grid-cols-2 bg-slate-950 border border-slate-800 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setEditVisibility("PRIVATE")}
                    className={`py-2 text-xs font-bold rounded-lg transition-all ${
                      editVisibility === "PRIVATE"
                        ? "bg-slate-800 text-emerald-400"
                        : "text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    🔒 Private
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditVisibility("PUBLIC")}
                    className={`py-2 text-xs font-bold rounded-lg transition-all ${
                      editVisibility === "PUBLIC"
                        ? "bg-slate-800 text-emerald-400"
                        : "text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    🌐 Public
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                disabled={isSubmitting}
                onClick={() => setEditingRep(null)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                disabled={isSubmitting || !editName.trim()}
                onClick={handleUpdate}
                className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-xl transition-colors"
              >
                {isSubmitting ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingRep && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-6 shadow-2xl">
            <div>
              <h3 className="text-lg font-bold text-red-400">Delete Repertoire?</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Are you sure you want to delete <span className="text-slate-200 font-semibold">&quot;{deletingRep.name}&quot;</span>? This will permanently remove all associated lines and move records. This action cannot be undone.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                disabled={isSubmitting}
                onClick={() => setDeletingRep(null)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                disabled={isSubmitting}
                onClick={handleDelete}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition-colors"
              >
                {isSubmitting ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}