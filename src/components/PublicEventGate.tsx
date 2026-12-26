"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Calendar, CheckCircle2, Globe, Lock, MapPin, Users } from "lucide-react";
import { EVENT_GRADIENTS } from "@/lib/avatars";
import type { PublicEventPreviewDTO } from "@/lib/types";
import { cn, formatEventTime } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { MobileShell } from "./MobileShell";
import { ThemeToggle } from "./ThemeProvider";

export function PublicEventGate({ preview }: { preview: PublicEventPreviewDTO }) {
  const router = useRouter();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const palette = EVENT_GRADIENTS[preview.gradient] ?? EVENT_GRADIENTS["coral-violet"];

  async function handleJoin() {
    setJoining(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/${preview.id}/join`, { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not join this event.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setJoining(false);
    }
  }

  return (
    <MobileShell className="px-5 py-6">
      <header className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full glass-pill text-ink hover:border-[#38BDF8]/50"
          aria-label="Back to Pulse"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/35 bg-[#38BDF8]/15 px-3 py-1 text-[11px] font-bold text-cyan-ink">
          <Globe className="h-3 w-3" />
          Public event
        </span>
        <ThemeToggle />
      </header>

      <div className="flex flex-1 flex-col justify-center space-y-5">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "rounded-[2rem] border p-5 shadow-[var(--card-shadow)] backdrop-blur-xl",
            palette.cardBg,
            palette.border,
          )}
        >
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold",
              palette.accentBadge,
            )}
          >
            {preview.category}
          </span>

          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-ink">
            {preview.title}
          </h1>
          <p className="mt-1 text-xs text-ink-secondary">Hosted by {preview.hostName}</p>

          {preview.description && (
            <p className="mt-3 text-xs leading-relaxed text-ink/85">{preview.description}</p>
          )}

          <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-ink-secondary">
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
              <span>{preview.memberCount} going</span>
            </div>
          </div>
        </motion.div>

        {/* Participants preview (names & avatars only — zero private contact/location data) */}
        <div className="space-y-2.5 rounded-3xl glass-panel p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
              Participants ({preview.memberCount})
            </h2>
            {preview.attendedCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8]/15 px-2 py-0.5 text-[10px] font-bold text-cyan-ink">
                <CheckCircle2 className="h-3 w-3" />
                {preview.attendedCount} attended
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {preview.participants.map((p) => (
              <div
                key={p.userId}
                className="inline-flex items-center gap-2 rounded-full glass-subcard py-1 pl-1 pr-3 text-xs text-ink"
              >
                <Avatar name={p.name} theme={p.avatarTheme} size="xs" />
                <span className="font-medium">{p.name}</span>
                {p.attended && <CheckCircle2 className="h-3 w-3 text-[#38BDF8]" />}
              </div>
            ))}
          </div>
        </div>

        {/* Explicitly show map & chat are locked until joined */}
        <div className="flex items-start gap-3 rounded-3xl glass-panel p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl glass-subcard text-cyan-ink">
            <Lock className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-ink">Map &amp; group chat are locked</div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
              The live map, exact pin coordinates, and member chat are only visible once you join
              this event group.
            </p>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-[#FF4D8D]/40 bg-[#FF4D8D]/15 px-3 py-2 text-xs text-pink-ink">
            {error}
          </p>
        )}

        <motion.button
          type="button"
          disabled={joining}
          whileTap={{ scale: 0.97 }}
          onClick={handleJoin}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#38BDF8] via-[#8B5CF6] to-[#FF4D8D] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#8B5CF6]/25 disabled:opacity-60"
        >
          {joining ? "Joining group..." : "Join event to unlock Chat & Map"}
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </MobileShell>
  );
}
