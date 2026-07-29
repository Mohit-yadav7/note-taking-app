"use client";

import { useEffect, useState, use } from "react";
import {
  Lock,
  Zap,
  Clock,
  ShieldAlert,
  AlertOctagon,
  Eye,
  Key,
  Copy,
  Check,
  RefreshCw,
  FileText,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

interface ShareState {
  status: "LOADING" | "NOT_FOUND" | "REVOKED" | "USED" | "EXPIRED" | "PASSWORD_REQUIRED" | "SUCCESS" | "RATE_LIMITED";
  error?: string;
  note?: { title: string; content: string };
  noteTitle?: string;
  shareType?: string;
  accessType?: string;
  viewCount?: number;
  expiresAt?: string;
}

export default function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const resolvedParams = use(params);
  const [state, setState] = useState<ShareState>({ status: "LOADING" });
  const [password, setPassword] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchShareLink();
  }, [resolvedParams.token]);

  const fetchShareLink = async () => {
    setState({ status: "LOADING" });
    try {
      const res = await fetch(`/api/share/${resolvedParams.token}`);
      const data = await res.json();

      if (res.status === 404) {
        setState({ status: "NOT_FOUND", error: data.error });
      } else if (data.status === "REVOKED") {
        setState({ status: "REVOKED", error: data.error });
      } else if (data.status === "USED") {
        setState({ status: "USED", error: data.error });
      } else if (data.status === "EXPIRED") {
        setState({ status: "EXPIRED", error: data.error, expiresAt: data.expiresAt });
      } else if (data.status === "PASSWORD_REQUIRED") {
        setState({
          status: "PASSWORD_REQUIRED",
          noteTitle: data.noteTitle,
          shareType: data.shareType,
          expiresAt: data.expiresAt,
        });
      } else if (data.status === "SUCCESS") {
        setState({
          status: "SUCCESS",
          note: data.note,
          shareType: data.shareType,
          viewCount: data.viewCount,
        });
      } else {
        setState({ status: "NOT_FOUND", error: data.error || "Failed to load share link" });
      }
    } catch {
      setState({ status: "NOT_FOUND", error: "Network error loading share link" });
    }
  };

  const handleUnlockPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError("");

    if (!password.trim()) {
      setUnlockError("Please enter the access password.");
      return;
    }

    setUnlocking(true);

    try {
      const res = await fetch(`/api/share/${resolvedParams.token}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 429) {
          setState({ status: "RATE_LIMITED", error: data.error });
        } else {
          setUnlockError(data.error || "Incorrect password");
        }
        return;
      }

      if (data.status === "SUCCESS") {
        setState({
          status: "SUCCESS",
          note: data.note,
          shareType: data.shareType,
          viewCount: data.viewCount,
        });
      }
    } catch (err: any) {
      setUnlockError(err.message || "Failed to unlock note");
    } finally {
      setUnlocking(false);
    }
  };

  const copyNoteContent = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (state.status === "LOADING") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[65vh]">
        <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mb-4" />
        <p className="text-slate-400 text-sm font-medium">Verifying secure share token...</p>
      </div>
    );
  }

  // Edge Case 1: Invalid Token (Not Found)
  if (state.status === "NOT_FOUND") {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <div className="p-4 bg-slate-800 text-slate-400 rounded-full w-fit mx-auto mb-4 border border-slate-700">
          <AlertOctagon className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Invalid Share Link</h2>
        <p className="text-sm text-slate-400 mb-6">
          {state.error || "This share link does not exist or has been permanently removed."}
        </p>
      </div>
    );
  }

  // Edge Case 2: Force Revoked Link
  if (state.status === "REVOKED") {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <div className="p-4 bg-rose-500/10 text-rose-400 rounded-full w-fit mx-auto mb-4 border border-rose-500/20">
          <ShieldAlert className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold mb-2 text-rose-400">Link Invalidated</h2>
        <p className="text-sm text-slate-400 mb-6">
          This share link was force-invalidated by the owner and can no longer be accessed.
        </p>
      </div>
    );
  }

  // Edge Case 3: One-Time Used Link
  if (state.status === "USED") {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <div className="p-4 bg-amber-500/10 text-amber-400 rounded-full w-fit mx-auto mb-4 border border-amber-500/20">
          <Zap className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold mb-2 text-amber-400">One-Time Link Consumed</h2>
        <p className="text-sm text-slate-400 mb-6">
          This one-time note has already been viewed and self-destructed.
        </p>
      </div>
    );
  }

  // Edge Case 4: Expired Time-Based Link
  if (state.status === "EXPIRED") {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <div className="p-4 bg-amber-500/10 text-amber-400 rounded-full w-fit mx-auto mb-4 border border-amber-500/20">
          <Clock className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold mb-2 text-amber-400">Share Link Expired</h2>
        <p className="text-sm text-slate-400 mb-6">
          {state.error || "This time-based share link has passed its expiration date."}
        </p>
      </div>
    );
  }

  // Edge Case 5: Rate-Limited Brute Force Lockout
  if (state.status === "RATE_LIMITED") {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <div className="p-4 bg-rose-500/10 text-rose-400 rounded-full w-fit mx-auto mb-4 border border-rose-500/20">
          <ShieldAlert className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold mb-2 text-rose-400">Too Many Attempts</h2>
        <p className="text-sm text-slate-400 mb-6">{state.error}</p>
      </div>
    );
  }

  // Edge Case 6: Password Protection Form
  if (state.status === "PASSWORD_REQUIRED") {
    return (
      <div className="flex items-center justify-center min-h-[70vh] px-4">
        <div className="glass-card max-w-md w-full p-8 rounded-3xl border border-slate-800 shadow-2xl">
          <div className="text-center mb-6">
            <div className="inline-flex p-3 rounded-2xl bg-purple-500/10 text-purple-400 mb-3 border border-purple-500/20">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold">Password Protected Note</h2>
            <p className="text-xs text-slate-400 mt-1">
              Enter the access key to unlock "{state.noteTitle || "Protected Note"}"
            </p>
          </div>

          {unlockError && (
            <div className="mb-6 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium">
              {unlockError}
            </div>
          )}

          <form onSubmit={handleUnlockPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Access Password / Key
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-purple-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter secret access key"
                  className="w-full bg-slate-900/90 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500 font-mono transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={unlocking}
              className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30"
            >
              {unlocking ? "Verifying Key..." : "Unlock Note"}
              {!unlocking && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {state.shareType === "ONE_TIME" && (
            <div className="mt-6 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Warning: Unlocking this one-time note will expire it immediately.</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Edge Case 7: SUCCESSFUL VIEW / UNLOCKED NOTE DISPLAY
  return (
    <div className="max-w-3xl mx-auto py-6">
      <div className="glass-card rounded-3xl border border-slate-800 p-6 md:p-10 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <ShieldCheck className="w-3.5 h-3.5" /> Secure Unlocked Note
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-100">
              {state.note?.title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-medium">
              <Eye className="w-4 h-4 text-indigo-400" />
              {state.viewCount} {state.viewCount === 1 ? "view" : "views"}
            </span>

            <button
              onClick={() => copyNoteContent(state.note?.content || "")}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/30"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied!" : "Copy Content"}
            </button>
          </div>
        </div>

        {/* Note Content Box */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Secret Content Payload
          </label>
          <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-base whitespace-pre-wrap leading-relaxed shadow-inner">
            {state.note?.content}
          </div>
        </div>

        {state.shareType === "ONE_TIME" && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center gap-3">
            <Zap className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <span className="font-bold block">One-Time Note Expired</span>
              <span>This note has been marked as used and cannot be opened again. If you refresh or close this tab, access will be revoked.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
