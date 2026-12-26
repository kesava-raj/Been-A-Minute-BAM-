"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Globe,
  Link2,
  Lock,
  LogOut,
  MapPin,
  Trash2,
} from "lucide-react";
import type { EventDetailDTO, EventVisibility, PublicUser, StoredInvite } from "@/lib/types";
import { cn, formatClockTime, formatEventTime, formatExpiryRemaining } from "@/lib/utils";
import { Avatar } from "./Avatar";

interface EventPlanTabProps {
  event: EventDetailDTO;
  currentUser: PublicUser;
  onInviteCreated: (invite: StoredInvite) => void;
  onVisibilityChange: (visibility: EventVisibility) => void;
}

const EXPIRY_OPTIONS = [
  { hours: 1, label: "1 hour" },
  { hours: 24, label: "24 hours" },
  { hours: 168, label: "7 days" },
];

export function EventPlanTab({
  event,
  currentUser,
  onInviteCreated,
  onVisibilityChange,
}: EventPlanTabProps) {
  const router = useRouter();
  const [hours, setHours] = useState(24);
  const [creating, setCreating] = useState(false);
  const [togglingVisibility, setTogglingVisibility] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [confirmDanger, setConfirmDanger] = useState(false);
  const [dangerBusy, setDangerBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = event.myRole === "ADMIN";

  async function handleGenerateInvite() {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/${event.id}/invites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expiresInHours: hours }),
      });
      const data = (await res.json()) as { invite?: StoredInvite; error?: string };
      if (!res.ok || !data.invite) {
        setError(data.error ?? "Could not create invite link.");
        return;
      }
      onInviteCreated(data.invite);
      await copyInviteLink(data.invite.token);
    } finally {
      setCreating(false);
    }
  }

  async function copyInviteLink(token: string) {
    const url = `${window.location.origin}/invite/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedToken(token);
      setTimeout(() => setCopiedToken(null), 2200);
    } catch {}
  }

  async function handleToggleVisibility() {
    if (!isAdmin || togglingVisibility) return;
    const next: EventVisibility = event.visibility === "PUBLIC" ? "PRIVATE" : "PUBLIC";
    setTogglingVisibility(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/${event.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: next }),
      });
      const data = (await res.json()) as { visibility?: EventVisibility; error?: string };
      if (!res.ok || !data.visibility) {
        setError(data.error ?? "Could not change visibility.");
        return;
      }
      onVisibilityChange(data.visibility);
    } finally {
      setTogglingVisibility(false);
    }
  }

  async function handleLeaveOrDelete() {
    setDangerBusy(true);
    try {
      const endpoint = isAdmin ? `/api/events/${event.id}` : `/api/events/${event.id}/leave`;
      const method = isAdmin ? "DELETE" : "POST";
      const res = await fetch(endpoint, { method });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        setError(d.error ?? "Action failed.");
        return;
      }
      router.push("/");
      router.refresh();
    } finally {
      setDangerBusy(false);
    }
  }

  return (
    <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-8 pt-3">
      <section className="space-y-3 rounded-3xl glass-panel p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="inline-block rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-ink">
                {event.category}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full glass-pill px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                {event.visibility === "PUBLIC" ? (
                  <>
                    <Globe className="h-2.5 w-2.5 text-[#38BDF8]" /> Public
                  </>
                ) : (
                  <>
                    <Lock className="h-2.5 w-2.5 text-[#FF4D8D]" /> Private
                  </>
                )}
              </span>
            </div>
            <h2 className="mt-2 font-display text-xl font-extrabold tracking-tight text-ink">
              {event.title}
            </h2>
          </div>

          {isAdmin && (
            <button
              type="button"
              disabled={togglingVisibility}
              onClick={handleToggleVisibility}
              className="shrink-0 rounded-full glass-pill px-3 py-1.5 text-[10px] font-semibold text-ink hover:border-[#38BDF8]/50 disabled:opacity-50"
            >
              {togglingVisibility
                ? "Saving..."
                : event.visibility === "PUBLIC"
                  ? "Make Private"
                  : "Make Public"}
            </button>
          )}
        </div>

        {event.description && (
          <p className="text-xs leading-relaxed text-ink/80">{event.description}</p>
        )}

        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-ink-secondary">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span>
              {formatEventTime(event.startsAt)} — {formatEventTime(event.endsAt)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-[#FF4D8D]" />
            <span className="text-ink">{event.locationName}</span>
          </div>
        </div>
      </section>

      <section className="space-y-3 rounded-3xl glass-panel p-4">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
          <Link2 className="h-3.5 w-3.5 text-[#38BDF8]" />
          Invite friends (expiring link)
        </h3>

        <div className="flex gap-1.5">
          {EXPIRY_OPTIONS.map((opt) => (
            <button
              key={opt.hours}
              type="button"
              onClick={() => setHours(opt.hours)}
              className={cn(
                "flex-1 rounded-xl border py-1.5 text-[11px] font-semibold transition",
                hours === opt.hours
                  ? "border-transparent bg-active-bg text-active-fg"
                  : "glass-pill text-ink-secondary hover:text-ink",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <motion.button
          type="button"
          disabled={creating}
          whileTap={{ scale: 0.97 }}
          onClick={handleGenerateInvite}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#38BDF8] via-[#8B5CF6] to-[#FF4D8D] py-2.5 text-xs font-bold text-white shadow-lg shadow-[#8B5CF6]/25 disabled:opacity-60"
        >
          <Link2 className="h-3.5 w-3.5" />
          {creating ? "Creating link..." : "Generate & copy invite link"}
        </motion.button>

        {event.invites.length > 0 && (
          <ul className="space-y-2 pt-1">
            {event.invites.slice(0, 4).map((inv) => {
              const expiryLabel = formatExpiryRemaining(inv.expiresAt);
              const isExpired = expiryLabel === "Expired";
              return (
                <li
                  key={inv.id}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-2xl glass-subcard px-3 py-2",
                    isExpired && "opacity-55",
                  )}
                >
                  <div className="min-w-0">
                    <div className="truncate font-mono text-[11px] text-ink">
                      /invite/{inv.token}
                    </div>
                    <div className={cn("text-[10px]", isExpired ? "text-pink-ink" : "text-ink-secondary")}>
                      {expiryLabel} · {inv.usesCount} joined
                    </div>
                  </div>

                  {!isExpired && (
                    <button
                      type="button"
                      onClick={() => copyInviteLink(inv.token)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full glass-pill px-2.5 py-1 text-[10px] font-semibold text-ink hover:border-[#38BDF8]/50"
                    >
                      {copiedToken === inv.token ? (
                        <>
                          <Check className="h-3 w-3 text-[#38BDF8]" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy
                        </>
                      )}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-2.5 rounded-3xl glass-panel p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
            Participants ({event.memberCount})
          </h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8]/15 px-2.5 py-0.5 text-[10px] font-bold text-cyan-ink">
            <CheckCircle2 className="h-3 w-3" />
            {event.members.filter((m) => m.attended).length} attended
          </span>
        </div>
        <ul className="space-y-2">
          {event.members.map((m) => (
            <li
              key={m.userId}
              className="flex items-center justify-between rounded-2xl glass-subcard px-3 py-2"
            >
              <div className="flex items-center gap-2.5">
                <Avatar
                  name={m.name}
                  theme={m.avatarTheme}
                  size="sm"
                  liveDot={m.isSharingLocation}
                />
                <div>
                  <div className="text-xs font-semibold text-ink">
                    {m.userId === currentUser.id ? `${m.name} (you)` : m.name}
                  </div>
                  <div className="text-[10px] text-ink-secondary">
                    {m.attended
                      ? `Attended${m.attendedAt ? ` · ${formatClockTime(m.attendedAt)}` : ""}`
                      : m.isSharingLocation
                        ? "En route · sharing map"
                        : "Not checked in yet"}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {m.attended && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#38BDF8]/35 bg-[#38BDF8]/15 px-2 py-0.5 text-[10px] font-bold text-cyan-ink">
                    <CheckCircle2 className="h-2.5 w-2.5" />
                    Attended
                  </span>
                )}
                {m.role === "ADMIN" && (
                  <span className="inline-flex items-center gap-1 rounded-full glass-pill px-2 py-0.5 text-[10px] font-bold text-ink-secondary">
                    <Crown className="h-2.5 w-2.5" />
                    Admin
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {error && (
        <p className="rounded-xl border border-[#FF4D8D]/40 bg-[#FF4D8D]/15 px-3 py-2 text-xs text-pink-ink">
          {error}
        </p>
      )}

      {!confirmDanger ? (
        <button
          type="button"
          onClick={() => setConfirmDanger(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#FF4D8D]/30 bg-[#FF4D8D]/10 py-3 text-xs font-semibold text-pink-ink hover:bg-[#FF4D8D]/15"
        >
          {isAdmin ? <Trash2 className="h-3.5 w-3.5" /> : <LogOut className="h-3.5 w-3.5" />}
          {isAdmin ? "Delete event & group" : "Leave event"}
        </button>
      ) : (
        <div className="space-y-2 rounded-2xl border border-[#FF4D8D]/40 bg-[#FF4D8D]/12 p-3.5 text-center">
          <p className="text-xs text-ink">
            {isAdmin
              ? "Delete this event, its chat, and all invite links?"
              : "Leave this event group?"}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setConfirmDanger(false)}
              className="rounded-xl bg-elevated py-2 text-xs font-semibold text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={dangerBusy}
              onClick={handleLeaveOrDelete}
              className="rounded-xl bg-[#FF4D8D] py-2 text-xs font-bold text-white disabled:opacity-60"
            >
              {dangerBusy ? "Working..." : isAdmin ? "Delete" : "Leave"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
