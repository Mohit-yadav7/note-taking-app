"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Clock,
  Zap,
  Lock,
  Globe,
  Key,
  RefreshCw,
  ArrowLeft,
  Calendar,
  CheckCircle2,
} from "lucide-react";
import { generateAccessKey } from "@/lib/utils";

export default function NewNotePage() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [shareType, setShareType] = useState<"ONE_TIME" | "TIME_BASED">("ONE_TIME");
  const [accessType, setAccessType] = useState<"PUBLIC" | "PASSWORD">("PUBLIC");
  const [expiryDateTime, setExpiryDateTime] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();

  const handleGeneratePassword = () => {
    setPassword(generateAccessKey());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim() || !content.trim()) {
      setError("Title and content are required.");
      return;
    }

    if (shareType === "TIME_BASED" && !expiryDateTime) {
      setError("Please select an expiry date and time for time-based access.");
      return;
    }

    if (accessType === "PASSWORD" && !password.trim()) {
      // Auto-generate if left empty
      setPassword(generateAccessKey());
    }

    setLoading(true);

    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          shareType,
          accessType,
          expiryDateTime: shareType === "TIME_BASED" ? expiryDateTime : null,
          password: accessType === "PASSWORD" ? password : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create note");
      }

      router.push(`/notes/${data.note.id}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-4">
      <button
        onClick={() => router.back()}
        className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      <div className="glass-card rounded-3xl border border-slate-800 p-6 md:p-10 shadow-2xl">
        <div className="mb-8">
          <div className="inline-flex p-3 rounded-2xl bg-indigo-500/10 text-indigo-400 mb-3 border border-indigo-500/20">
            <FileText className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Create Secure Note</h1>
          <p className="text-sm text-slate-400 mt-1">
            Configure expiration policies, dynamic password locks, and generate secure share links.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Note Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Note Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., API Credentials & Access Tokens"
              className="w-full bg-slate-900/90 border border-slate-800 rounded-xl py-3 px-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors font-medium"
            />
          </div>

          {/* Note Content */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Secret Content
            </label>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Type or paste secret message, passphrases, or sensitive notes here..."
              className="w-full bg-slate-900/90 border border-slate-800 rounded-xl p-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors font-mono resize-y"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-800/80">
            {/* Share Type Selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
                1. Share Type
              </label>
              <div className="grid grid-cols-1 gap-3">
                <button
                  type="button"
                  onClick={() => setShareType("ONE_TIME")}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                    shareType === "ONE_TIME"
                      ? "bg-indigo-600/15 border-indigo-500 text-white shadow-lg shadow-indigo-500/10"
                      : "bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 mt-0.5">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-sm text-slate-100">
                      One-Time Access
                      {shareType === "ONE_TIME" && (
                        <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Self-destructs & expires instantly after the 1st successful view.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setShareType("TIME_BASED")}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                    shareType === "TIME_BASED"
                      ? "bg-indigo-600/15 border-indigo-500 text-white shadow-lg shadow-indigo-500/10"
                      : "bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 mt-0.5">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-sm text-slate-100">
                      Time-Based Access
                      {shareType === "TIME_BASED" && (
                        <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Expires automatically after the selected date and time.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Access Type Selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
                2. Access Type
              </label>
              <div className="grid grid-cols-1 gap-3">
                <button
                  type="button"
                  onClick={() => setAccessType("PUBLIC")}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                    accessType === "PUBLIC"
                      ? "bg-indigo-600/15 border-indigo-500 text-white shadow-lg shadow-indigo-500/10"
                      : "bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 mt-0.5">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-sm text-slate-100">
                      Public Access
                      {accessType === "PUBLIC" && (
                        <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Anyone with the share link can open it directly without a password.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAccessType("PASSWORD");
                    if (!password) handleGeneratePassword();
                  }}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                    accessType === "PASSWORD"
                      ? "bg-indigo-600/15 border-indigo-500 text-white shadow-lg shadow-indigo-500/10"
                      : "bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 mt-0.5">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-sm text-slate-100">
                      Password Protected
                      {accessType === "PASSWORD" && (
                        <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Requires recipient to enter a dynamic access key / password.
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Conditional Options */}
          {shareType === "TIME_BASED" && (
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 animate-fadeIn">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-sky-400" />
                Select Expiry Date & Time
              </label>
              <input
                type="datetime-local"
                required
                value={expiryDateTime}
                onChange={(e) => setExpiryDateTime(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          )}

          {accessType === "PASSWORD" && (
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 animate-fadeIn">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Key className="w-4 h-4 text-purple-400" />
                  Dynamic Access Key / Password
                </label>
                <button
                  type="button"
                  onClick={handleGeneratePassword}
                  className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-medium transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Auto-Generate Key
                </button>
              </div>
              <input
                type="text"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="e.g. sec_8k2m9x4"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-purple-300 font-mono font-bold focus:outline-none focus:border-indigo-500"
              />
              <p className="text-[11px] text-slate-500 mt-1.5">
                This password will be displayed to you on the note details page so you can share it with the intended recipient.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl gradient-bg text-white font-bold text-base hover:opacity-95 transition-all shadow-xl shadow-indigo-600/30 flex items-center justify-center gap-2"
          >
            {loading ? "Generating Secure Link..." : "Create Note & Share Link"}
          </button>
        </form>
      </div>
    </div>
  );
}
