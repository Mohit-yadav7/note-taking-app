"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Eye,
  Clock,
  Lock,
  ShieldAlert,
  Copy,
  ExternalLink,
  RefreshCw,
  Key,
  ShieldCheck,
  Zap,
  Search,
  Sparkles,
  ArrowRight,
  Flame,
  CheckCircle2,
} from "lucide-react";

interface NoteItem {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  shareLinks: {
    id: string;
    token: string;
    shareType: string;
    accessType: string;
    displayPassword?: string;
    expiresAt?: string;
    isRevoked: boolean;
    isUsed: boolean;
    viewCount: number;
  }[];
}

export default function HomePage() {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchNotes();
  }, []);

  const fetchNotes = async (search = "") => {
    setLoading(true);
    try {
      const url = search ? `/api/notes?search=${encodeURIComponent(search)}` : "/api/notes";
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes || []);
        setAuthenticated(true);
      } else {
        setAuthenticated(false);
      }
    } catch {
      setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchNotes(searchQuery);
  };

  if (loading && authenticated === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[65vh]">
        <div className="relative">
          <div className="w-12 h-12 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
          <Lock className="w-5 h-5 text-indigo-400 absolute inset-0 m-auto" />
        </div>
        <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase mt-4 animate-pulse">
          Decrypting Vault Session...
        </p>
      </div>
    );
  }

  // Guest Hero Section (Unauthenticated View)
  if (authenticated === false) {
    return (
      <div className="py-8 md:py-16 px-4 text-center max-w-5xl mx-auto animate-fade-in-up">
        {/* Top Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-bold uppercase tracking-widest mb-8 shadow-lg shadow-indigo-500/10">
          <Sparkles className="w-4 h-4 text-indigo-400 animate-spin" /> Next-Gen Encrypted Note Sharing Platform
        </div>

        {/* Hero Headline */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight mb-8 leading-tight">
          Share Secret Notes with <br />
          <span className="gradient-text">Zero Footprint & Self-Destruct</span>
        </h1>

        <p className="max-w-2xl mx-auto text-slate-400 text-base md:text-lg mb-10 leading-relaxed font-normal">
          Generate secure, expiring share links protected by dynamic random passphrases, sub-millisecond atomic transactions, and automated brute-force rate-limiting.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-20">
          <Link
            href="/register"
            className="group relative inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white font-bold text-base transition-all duration-300 shadow-xl shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:-translate-y-1"
          >
            <span>Create Secret Note</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-800/80 font-bold text-base transition-all duration-300 hover:border-indigo-500/30"
          >
            <ShieldCheck className="w-5 h-5 text-indigo-400" />
            <span>Sign In to Vault</span>
          </Link>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <div className="glass-card glass-card-hover p-8 rounded-3xl relative overflow-hidden">
            <div className="p-3.5 bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-2xl text-amber-400 w-fit mb-5">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-slate-100">One-Time Self-Destruct</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Links burn and expire instantly upon the exact first successful view. Second attempts receive an automated 410 error.
            </p>
          </div>

          <div className="glass-card glass-card-hover p-8 rounded-3xl relative overflow-hidden">
            <div className="p-3.5 bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-2xl text-purple-400 w-fit mb-5">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-slate-100">Dynamic Access Passwords</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Auto-generate high-entropy access keys (<span className="font-mono text-purple-300">sec_k8m2p9</span>) hashed with bcrypt to prevent unauthorized viewing.
            </p>
          </div>

          <div className="glass-card glass-card-hover p-8 rounded-3xl relative overflow-hidden">
            <div className="p-3.5 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 rounded-2xl text-emerald-400 w-fit mb-5">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-slate-100">Atomic Race-Condition Safety</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Sub-millisecond DB atomic transactions ensure two parallel users cannot open a one-time note at the same millisecond.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Logged-In User Vault Dashboard
  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Header & Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-100">Encrypted Vault</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">
              {notes.length} {notes.length === 1 ? "Note" : "Notes"}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Manage secret notes, track view statistics, and control share links.</p>
        </div>

        <div className="flex items-center gap-3">
          <form onSubmit={handleSearch} className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes..."
              className="w-full bg-slate-900/90 border border-slate-800 rounded-xl py-2 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </form>

          <Link
            href="/notes/new"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-lg shadow-indigo-600/25 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Note</span>
          </Link>
        </div>
      </div>

      {notes.length === 0 ? (
        <div className="glass-card rounded-3xl border border-slate-800 p-12 text-center max-w-md mx-auto my-12">
          <div className="p-4 bg-indigo-500/10 rounded-2xl w-fit mx-auto mb-4 text-indigo-400 border border-indigo-500/20">
            <Sparkles className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold mb-2 text-slate-100">Vault is empty</h3>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">
            {searchQuery ? `No notes matching "${searchQuery}"` : "Create your first secret note with self-destruct or password protection."}
          </p>
          <Link
            href="/notes/new"
            className="inline-block bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold px-6 py-3 rounded-xl transition-all shadow-lg shadow-indigo-600/30"
          >
            Create First Note
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {notes.map((note) => {
            const link = note.shareLinks[0];
            const isExpired = link?.expiresAt && new Date() > new Date(link.expiresAt);

            return (
              <div
                key={note.id}
                className="glass-card glass-card-hover rounded-3xl border border-slate-800/80 p-6 flex flex-col justify-between group relative overflow-hidden"
              >
                {/* Background ambient glow highlight on hover */}
                <div className="absolute -top-12 -right-12 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all"></div>

                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h3 className="font-bold text-base text-slate-100 group-hover:text-indigo-300 transition-colors line-clamp-1">
                      {note.title}
                    </h3>

                    {/* Status Badge */}
                    {link?.isRevoked ? (
                      <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 shrink-0">
                        Revoked
                      </span>
                    ) : link?.isUsed ? (
                      <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 shrink-0">
                        Used
                      </span>
                    ) : isExpired ? (
                      <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                        Expired
                      </span>
                    ) : (
                      <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                        Active
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-400 line-clamp-3 mb-5 font-mono bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 leading-relaxed">
                    {note.content}
                  </p>

                  <div className="space-y-2 text-xs text-slate-400 mb-6 bg-slate-900/40 p-3 rounded-xl border border-slate-800/50">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Share Type:</span>
                      <span className="font-semibold text-slate-200 flex items-center gap-1">
                        {link?.shareType === "ONE_TIME" ? (
                          <>
                            <Zap className="w-3.5 h-3.5 text-amber-400" /> One-Time
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5 text-sky-400" /> Time-Based
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Access Lock:</span>
                      <span className="font-semibold text-slate-200 flex items-center gap-1">
                        {link?.accessType === "PASSWORD" ? (
                          <>
                            <Lock className="w-3.5 h-3.5 text-purple-400" /> Password
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Public
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Total Views:</span>
                      <span className="font-bold text-indigo-400 flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" />
                        {link?.viewCount ?? 0}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-mono">
                    {new Date(note.createdAt).toLocaleDateString()}
                  </span>
                  <Link
                    href={`/notes/${note.id}`}
                    className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
                  >
                    Manage & Link <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
