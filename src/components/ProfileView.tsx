"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Check, LogOut, Moon, ShieldCheck, Sun, Trash2 } from "lucide-react";
import { AVATAR_THEMES, AVATAR_THEME_KEYS } from "@/lib/avatars";
import type { AvatarTheme, PublicUser } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { MobileShell } from "./MobileShell";
import { ThemeToggle, useTheme } from "./ThemeProvider";

export function ProfileView({ initialUser }: { initialUser: PublicUser }) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  const [name, setName] = useState(initialUser.name);
  const [avatarTheme, setAvatarTheme] = useState<AvatarTheme>(initialUser.avatarTheme);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, avatarTheme }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save profile.");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await fetch("/api/auth/me", { method: "DELETE" });
      router.push("/");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <MobileShell className="px-4 py-6">
      <header className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full glass-pill text-ink hover:border-[#38BDF8]/50"
          aria-label="Back to Pulse"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="font-display text-lg font-bold tracking-tight text-ink">Profile</h1>
        <ThemeToggle />
      </header>

      <div className="space-y-4">
        <motion.form
          onSubmit={handleSave}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5 rounded-3xl glass-panel p-5"
        >
          <div className="flex flex-col items-center gap-2">
            <Avatar name={name || initialUser.name} theme={avatarTheme} size="xl" />
            <p className="text-xs text-ink-secondary">{initialUser.email}</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-ink-secondary" htmlFor="prof-name">
              Display name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
              className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-ink-secondary">Avatar gradient</span>
            <div className="grid grid-cols-3 gap-2">
              {AVATAR_THEME_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setAvatarTheme(key);
                    setSaved(false);
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded-2xl border px-2.5 py-2 text-xs font-medium transition",
                    avatarTheme === key
                      ? "border-ink/70 bg-elevated text-ink"
                      : "glass-subcard text-ink-secondary hover:text-ink",
                  )}
                >
                  <span className={cn("h-4 w-4 shrink-0 rounded-full", AVATAR_THEMES[key].className)} />
                  <span className="truncate">{AVATAR_THEMES[key].label}</span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-[#FF4D8D]/40 bg-[#FF4D8D]/15 px-3 py-2 text-xs text-pink-ink">
              {error}
            </p>
          )}

          <motion.button
            type="submit"
            disabled={saving}
            whileTap={{ scale: 0.98 }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-active-bg py-3 text-sm font-bold text-active-fg disabled:opacity-60"
          >
            {saved ? (
              <>
                <Check className="h-4 w-4" /> Saved
              </>
            ) : saving ? (
              "Saving..."
            ) : (
              "Save changes"
            )}
          </motion.button>
        </motion.form>

        {/* Appearance Dark / Light toggle row (inspired by reference Settings screen) */}
        <section className="flex items-center justify-between rounded-3xl glass-panel p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl glass-subcard text-ink">
              {isDark ? <Moon className="h-4 w-4 text-[#38BDF8]" /> : <Sun className="h-4 w-4 text-[#8B5CF6]" />}
            </div>
            <div>
              <div className="text-sm font-bold text-ink">Dark Mode</div>
              <div className="text-[11px] text-ink-secondary">
                {isDark ? "Midnight navy glass theme" : "Airy pastel light glass theme"}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className={cn(
              "relative h-7 w-12 shrink-0 rounded-full p-0.5 transition-colors",
              isDark ? "bg-[#38BDF8]" : "bg-elevated",
            )}
          >
            <span
              className={cn(
                "block h-6 w-6 rounded-full bg-white shadow transition-transform",
                isDark ? "translate-x-5" : "translate-x-0",
              )}
            />
          </button>
        </section>

        <section className="space-y-2 rounded-3xl glass-panel p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-ink">
            <ShieldCheck className="h-4 w-4" />
            Privacy &amp; location rules
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">
            Location sharing is off by default for every event. When you opt in, only group members
            can view your single latest position — no location history is kept, and sharing stops
            automatically when the event ends. Invite links expire automatically.
          </p>
        </section>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-2xl glass-pill py-3 text-sm font-semibold text-ink hover:border-[#38BDF8]/50"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#FF4D8D]/30 bg-[#FF4D8D]/10 py-3 text-sm font-semibold text-pink-ink hover:bg-[#FF4D8D]/15"
            >
              <Trash2 className="h-4 w-4" />
              Delete account &amp; data
            </button>
          ) : (
            <div className="space-y-2 rounded-2xl border border-[#FF4D8D]/40 bg-[#FF4D8D]/12 p-3.5 text-center">
              <p className="text-xs text-ink">
                Permanently remove your profile, memberships, and location share?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-xl bg-elevated py-2 text-xs font-semibold text-ink"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="rounded-xl bg-[#FF4D8D] py-2 text-xs font-bold text-white disabled:opacity-60"
                >
                  {deleting ? "Deleting..." : "Confirm delete"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </MobileShell>
  );
}
