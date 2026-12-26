"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, Calendar, Clock, MapPin, Users } from "lucide-react";
import { EVENT_GRADIENTS } from "@/lib/avatars";
import type { EventGradient, PublicUser } from "@/lib/types";
import { cn, formatEventTime, formatExpiryRemaining } from "@/lib/utils";
import { BamLogoMark } from "./BamLogo";
import { MobileShell } from "./MobileShell";
import { ThemeToggle } from "./ThemeProvider";

interface InviteJoinViewProps {
  currentUser: PublicUser | null;
  error?: string;
  preview?: {
    token: string;
    eventId: string;
    title: string;
    startsAt: string;
    endsAt: string;
    locationName: string;
    gradient: EventGradient;
    hostName: string;
    memberCount: number;
    expiresAt: string;
  };
}

export function InviteJoinView({ currentUser, error, preview }: InviteJoinViewProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authTab, setAuthTab] = useState<"signup" | "login">("signup");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!preview || error) {
    return (
      <MobileShell className="items-center justify-center px-6 text-center">
        <div className="space-y-4 rounded-3xl glass-panel p-6">
          <AlertCircle className="mx-auto h-10 w-10 text-[#FF4D8D]" />
          <h1 className="font-display text-xl font-extrabold text-ink">Invite unavailable</h1>
          <p className="text-xs leading-relaxed text-ink-secondary">
            {error ?? "This invite link is expired or invalid."}
          </p>
          <Link
            href="/"
            className="inline-block rounded-full bg-active-bg px-5 py-2.5 text-xs font-bold text-active-fg"
          >
            Go to Pulse
          </Link>
        </div>
      </MobileShell>
    );
  }

  const palette = EVENT_GRADIENTS[preview.gradient] ?? EVENT_GRADIENTS["coral-violet"];

  async function joinNow() {
    const res = await fetch(`/api/invites/${preview!.token}/join`, { method: "POST" });
    const data = (await res.json()) as { eventId?: string; error?: string };
    if (!res.ok || !data.eventId) {
      throw new Error(data.error ?? "Could not join event.");
    }
    router.push(`/events/${data.eventId}`);
    router.refresh();
  }

  async function handleSignedInJoin() {
    setBusy(true);
    setFormError(null);
    try {
      await joinNow();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not join.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAuthAndJoin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      const endpoint = authTab === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        authTab === "signup"
          ? { name, email, password, avatarTheme: "violet-lime" }
          : { email, password };
      const authRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const authData = (await authRes.json()) as { error?: string };
      if (!authRes.ok) {
        setFormError(authData.error ?? "Could not authenticate.");
        return;
      }
      await joinNow();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <MobileShell className="justify-center px-5 py-8">
      <div className="absolute right-5 top-5 z-20">
        <ThemeToggle />
      </div>

      <div className="space-y-5">
        <div className="flex flex-col items-center text-center">
          <BamLogoMark
            size={64}
            className="mb-3 drop-shadow-[0_12px_24px_rgba(0,103,255,0.35)]"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/35 bg-[#38BDF8]/15 px-3 py-1 text-[11px] font-bold text-cyan-ink">
            <Clock className="h-3 w-3" />
            {formatExpiryRemaining(preview.expiresAt)}
          </span>
          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-ink">
            You&rsquo;re invited to BAM
          </h1>
          <p className="mt-1 text-xs text-ink-secondary">
            {preview.hostName} shared an event group invite link.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "rounded-3xl border p-5 shadow-[var(--card-shadow)] backdrop-blur-xl",
            palette.cardBg,
            palette.border,
          )}
        >
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            {preview.title}
          </h2>
          <div className="mt-3 space-y-1.5 text-xs text-ink-secondary">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>{formatEventTime(preview.startsAt)}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-[#FF4D8D]" />
              <span>{preview.locationName}</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span>{preview.memberCount} already in</span>
            </div>
          </div>
        </motion.div>

        {currentUser ? (
          <div className="space-y-3 rounded-3xl glass-panel p-5 text-center">
            <p className="text-xs text-ink-secondary">
              Joining as <span className="font-semibold text-ink">{currentUser.name}</span>
            </p>
            {formError && (
              <p className="rounded-xl border border-[#FF4D8D]/40 bg-[#FF4D8D]/15 px-3 py-2 text-xs text-pink-ink">
                {formError}
              </p>
            )}
            <motion.button
              type="button"
              disabled={busy}
              whileTap={{ scale: 0.97 }}
              onClick={handleSignedInJoin}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#38BDF8] via-[#8B5CF6] to-[#FF4D8D] py-3 text-sm font-bold text-white disabled:opacity-60"
            >
              {busy ? "Joining..." : "Join event group"}
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </div>
        ) : (
          <form onSubmit={handleAuthAndJoin} className="space-y-3.5 rounded-3xl glass-panel p-5">
            <div className="grid grid-cols-2 gap-1 rounded-full glass-subcard p-1">
              {(["signup", "login"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setAuthTab(t);
                    setFormError(null);
                  }}
                  className={cn(
                    "rounded-full py-2 text-xs font-semibold transition",
                    authTab === t
                      ? "bg-active-bg text-active-fg"
                      : "text-ink-secondary hover:text-ink",
                  )}
                >
                  {t === "signup" ? "Sign up & join" : "Log in & join"}
                </button>
              ))}
            </div>

            {authTab === "signup" && (
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            )}

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />

            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />

            {formError && (
              <p className="rounded-xl border border-[#FF4D8D]/40 bg-[#FF4D8D]/15 px-3 py-2 text-xs text-pink-ink">
                {formError}
              </p>
            )}

            <motion.button
              type="submit"
              disabled={busy}
              whileTap={{ scale: 0.97 }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#38BDF8] via-[#8B5CF6] to-[#FF4D8D] py-3 text-sm font-bold text-white disabled:opacity-60"
            >
              {busy ? "Joining..." : authTab === "signup" ? "Create account & join" : "Log in & join"}
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </form>
        )}
      </div>
    </MobileShell>
  );
}
