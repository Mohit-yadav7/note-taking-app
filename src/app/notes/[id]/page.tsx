"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FileText,
  Copy,
  Check,
  Eye,
  Clock,
  Zap,
  Lock,
  Globe,
  ShieldAlert,
  Key,
  ExternalLink,
  ArrowLeft,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

interface NoteDetail {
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
    usedAt?: string;
    viewCount: number;
    failedAttempts: number;
    createdAt: string;
  }[];
}

export default function NoteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [note, setNote] = useState<NoteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [revoking, setRevoking] = useState(false);

  const router = useRouter();

  useEffect(() => {
    fetchNote();
  }, [resolvedParams.id]);

  const fetchNote = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/notes/${resolvedParams.id}`);
      if (!res.ok) {
        throw new Error("Note not found or unauthorized");
      }
      const data = await res.json();
      setNote(data.note);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async () => {
    if (!confirm("Are you sure you want to force-invalidate this share link? Visitors will no longer be able to open it.")) {
      return;
    }

    setRevoking(true);
    try {
      const res = await fetch(`/api/notes/${resolvedParams.id}/revoke`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to revoke link");
      }
      fetchNote(); // Refresh note data
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setRevoking(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mb-4" />
        <p className="text-slate-400 text-sm font-medium">Fetching note details...</p>
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="max-w-md mx-auto py-12 text-center">
        <div className="p-4 bg-rose-500/10 text-rose-400 rounded-full w-fit mx-auto mb-4 border border-rose-500/20">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Note Not Found</h2>
        <p className="text-sm text-slate-400 mb-6">{error || "This note does not exist or you do not have permission."}</p>
        <Link
          href="/"
          className="inline-block bg-slate-800 hover:bg-slate-700 text-slate-200 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const shareLink = note.shareLinks[0];
  const shareUrl = typeof window !== "undefined"
    ? `${window.location.origin}/share/${shareLink?.token}`
    : `/share/${shareLink?.token}`;

  const isExpired = shareLink?.expiresAt && new Date() > new Date(shareLink.expiresAt);

  const copyToClipboard = (text: string, type: "link" | "password") => {
    navigator.clipboard.writeText(text);
    if (type === "link") {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } else {
      setCopiedPassword(true);
      setTimeout(() => setCopiedPassword(false), 2000);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-4 space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.push("/")}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Notes
        </button>

        <button
          onClick={fetchNote}
          className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Stats
        </button>
      </div>

      {/* Main Header & Actions */}
      <div className="glass-card rounded-3xl border border-slate-800 p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">{note.title}</h1>
              
              {/* Status Pill */}
              {shareLink?.isRevoked ? (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 uppercase tracking-wider">
                  Force Revoked
                </span>
              ) : shareLink?.isUsed ? (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 uppercase tracking-wider">
                  One-Time Used
                </span>
              ) : isExpired ? (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase tracking-wider">
                  Time Expired
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase tracking-wider">
                  Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">Created on {new Date(note.createdAt).toLocaleString()}</p>
          </div>

          {!shareLink?.isRevoked && (
            <button
              onClick={handleRevoke}
              disabled={revoking}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-bold transition-all w-fit"
            >
              <ShieldAlert className="w-4 h-4" />
              {revoking ? "Revoking..." : "Force Invalidate / Revoke Link"}
            </button>
          )}
        </div>

        {/* Share Link Banner */}
        {shareLink && (
          <div className="space-y-4 mb-8">
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Secure Share Link
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-indigo-300 font-mono overflow-x-auto select-all">
                {shareUrl}
              </div>
              <button
                onClick={() => copyToClipboard(shareUrl, "link")}
                className="px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/30 shrink-0"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copiedLink ? "Copied!" : "Copy Link"}
              </button>
              <a
                href={`/share/${shareLink.token}`}
                target="_blank"
                rel="noreferrer"
                className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors shrink-0"
                title="Open share link in new tab"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>

            {/* Dynamic Password Display */}
            {shareLink.accessType === "PASSWORD" && shareLink.displayPassword && (
              <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300">
                    <Key className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs text-purple-300 font-semibold block">Dynamic Access Password</span>
                    <span className="font-mono font-bold text-lg text-purple-200 tracking-wider">
                      {shareLink.displayPassword}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => copyToClipboard(shareLink.displayPassword!, "password")}
                  className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all w-fit"
                >
                  {copiedPassword ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedPassword ? "Password Copied!" : "Copy Password"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Live Analytics & Properties */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1 flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-indigo-400" /> Successful Views
            </span>
            <span className="text-2xl font-extrabold text-indigo-400">{shareLink?.viewCount ?? 0}</span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-400" /> Share Mode
            </span>
            <span className="text-sm font-bold text-slate-200">
              {shareLink?.shareType === "ONE_TIME" ? "One-Time" : "Time-Based"}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-purple-400" /> Access Type
            </span>
            <span className="text-sm font-bold text-slate-200">
              {shareLink?.accessType === "PASSWORD" ? "Password Locked" : "Public Access"}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
            <span className="text-xs text-slate-400 block mb-1 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> Failed Attempts
            </span>
            <span className="text-2xl font-extrabold text-rose-400">{shareLink?.failedAttempts ?? 0}</span>
          </div>
        </div>

        {/* Note Content Preview */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            Note Content Body
          </label>
          <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 text-sm font-mono text-slate-200 whitespace-pre-wrap leading-relaxed">
            {note.content}
          </div>
        </div>
      </div>
    </div>
  );
}
