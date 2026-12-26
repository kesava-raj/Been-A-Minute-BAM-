"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Archive,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  Globe,
  Home,
  Lock,
  MapPin,
  MessageCircle,
  Navigation,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import { EVENT_GRADIENTS } from "@/lib/avatars";
import type { EventSummaryDTO, PublicEventPreviewDTO, PublicUser } from "@/lib/types";
import { cn, formatCountdown, formatEventTime } from "@/lib/utils";
import { Avatar, AvatarStack } from "./Avatar";
import { BamLogoMark } from "./BamLogo";
import { BamOrb } from "./BamOrb";
import { BamSiriOverlay } from "./BamSiriOverlay";
import { CreateEventSheet } from "./CreateEventSheet";
import { MobileShell } from "./MobileShell";
import { ThemeToggle } from "./ThemeProvider";

interface PulseHomeProps {
  initialUser: PublicUser;
  initialEvents: EventSummaryDTO[];
  initialPublicEvents: PublicEventPreviewDTO[];
  initialFriends: PublicUser[];
  autoInitDemoCookie?: boolean;
}

export function PulseHome({
  initialUser,
  initialEvents,
  initialPublicEvents,
  initialFriends,
  autoInitDemoCookie = false,
}: PulseHomeProps) {
  const router = useRouter();
  const [events, setEvents] = useState<EventSummaryDTO[]>(initialEvents);
  const [publicEvents, setPublicEvents] =
    useState<PublicEventPreviewDTO[]>(initialPublicEvents);
  const [feedTab, setFeedTab] = useState<"mine" | "discover" | "archived">("mine");
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [siriOpen, setSiriOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Silently set the signed demo session cookie on first visit so actions work immediately
  useEffect(() => {
    if (!autoInitDemoCookie) return;
    void fetch("/api/auth/demo", { method: "POST" });
  }, [autoInitDemoCookie]);

  const activeEvents = events.filter((e) => new Date(e.endsAt).getTime() > nowMs);
  const archivedEvents = events.filter((e) => new Date(e.endsAt).getTime() <= nowMs);

  const liveCount = activeEvents.filter((e) => {
    const start = new Date(e.startsAt).getTime();
    const end = new Date(e.endsAt).getTime();
    return nowMs >= start && nowMs < end;
  }).length;

  function handleCreated(newEvent: EventSummaryDTO) {
    setEvents((prev) => [newEvent, ...prev]);
    router.push(`/events/${newEvent.id}`);
  }

  async function handleJoinPublic(eventId: string) {
    setJoiningId(eventId);
    try {
      const res = await fetch(`/api/events/${eventId}/join`, { method: "POST" });
      if (res.ok) {
        setPublicEvents((prev) => prev.filter((e) => e.id !== eventId));
        router.push(`/events/${eventId}`);
        router.refresh();
      }
    } finally {
      setJoiningId(null);
    }
  }

  return (
    <MobileShell className="px-4 pb-28 pt-5">
      <header className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BamLogoMark size={38} />
          <div>
            <p className="text-[11px] font-medium text-ink-secondary">
              {liveCount > 0 ? `${liveCount} live now` : "been a minute"}
            </p>
            <h1 className="font-display text-base font-bold leading-tight tracking-tight text-ink">
              {initialUser.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/profile" aria-label="Open profile">
            <Avatar name={initialUser.name} theme={initialUser.avatarTheme} size="sm" />
          </Link>
        </div>
      </header>

      {/* Siri-style quick AI prompt card */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.985 }}
        onClick={() => setSiriOpen(true)}
        className="mb-5 flex w-full items-center justify-between rounded-[1.75rem] glass-panel p-4 text-left transition hover:border-[#38BDF8]/50"
      >
        <div className="flex items-center gap-3.5">
          <BamOrb size="sm" state="idle" />
          <div>
            <div className="flex items-center gap-1.5 font-display text-sm font-bold text-ink">
              Ask @bam anything
              <span className="rounded-full bg-[#38BDF8]/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-cyan-ink">
                Demo
              </span>
            </div>
            <p className="text-[11px] text-ink-secondary">
              Tap orb for Siri-style recap, spot, or time ideas
            </p>
          </div>
        </div>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-active-bg text-active-fg">
          <ChevronRight className="h-4 w-4" />
        </div>
      </motion.button>

      {/* Your circle */}
      {initialFriends.length > 0 && (
        <section className="mb-5">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
              Your circle
            </h2>
            <span className="text-[11px] text-ink-muted">Been a minute?</span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {initialFriends.map((friend) => (
              <div
                key={friend.id}
                className="flex w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-2xl glass-pill px-2 py-2.5"
              >
                <Avatar name={friend.name} theme={friend.avatarTheme} size="md" />
                <span className="w-full truncate text-center text-xs font-semibold text-ink">
                  {friend.name.split(" ")[0]}
                </span>
                <span className="w-full truncate text-center text-[10px] text-ink-secondary">
                  {friend.lastHangoutLabel ?? "Active"}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Feed switcher: My plans | Public | Archived */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="relative grid flex-1 grid-cols-3 rounded-full glass-dock p-1">
          {(
            [
              { id: "mine", label: `Plans (${activeEvents.length})` },
              { id: "discover", label: `Public (${publicEvents.length})` },
              { id: "archived", label: `Archive (${archivedEvents.length})` },
            ] as const
          ).map((item) => {
            const active = feedTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFeedTab(item.id)}
                className={cn(
                  "relative z-10 rounded-full py-2 text-[11px] font-semibold transition-colors",
                  active ? "text-active-fg" : "text-ink-secondary hover:text-ink",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="pulse-feed-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-active-bg shadow-sm"
                  />
                )}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* My Plans (upcoming/live) */}
      {feedTab === "mine" ? (
        <section className="space-y-3.5">
          {activeEvents.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center rounded-3xl glass-panel px-6 py-12 text-center"
            >
              <BamOrb size="md" state="idle" className="mb-3" />
              <h3 className="font-display text-lg font-bold text-ink">No active plans</h3>
              <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-ink-secondary">
                Create a private or public event, or switch to Public to join one nearby.
              </p>
              <motion.button
                type="button"
                onClick={() => setCreateOpen(true)}
                whileTap={{ scale: 0.96 }}
                className="mt-5 rounded-full bg-active-bg px-5 py-2.5 text-xs font-bold text-active-fg"
              >
                Create your first plan
              </motion.button>
            </motion.div>
          ) : (
            activeEvents.map((event, idx) => {
              const palette = EVENT_GRADIENTS[event.gradient] ?? EVENT_GRADIENTS["coral-violet"];
              const countdown = formatCountdown(event.startsAt, event.endsAt, nowMs);

              return (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    type: "spring",
                    stiffness: 320,
                    damping: 26,
                    delay: idx * 0.05,
                  }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.985 }}
                >
                  <Link
                    href={`/events/${event.id}`}
                    className={cn(
                      "block rounded-[1.85rem] border p-5 shadow-[var(--card-shadow)] backdrop-blur-xl transition-colors hover:border-[var(--border-strong)]",
                      palette.cardBg,
                      palette.border,
                      countdown.state === "ended" && "opacity-65",
                    )}
                  >
                    <div className="mb-3.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                            palette.accentBadge,
                          )}
                        >
                          {event.category}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full glass-pill px-2 py-1 text-[10px] font-semibold text-ink-secondary">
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

                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tabular-nums",
                          countdown.state === "live"
                            ? "bg-active-bg text-active-fg"
                            : countdown.state === "ended"
                              ? "bg-elevated text-ink-secondary"
                              : "glass-pill text-ink",
                        )}
                      >
                        {countdown.state === "live" ? (
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF4D8D]" />
                        ) : (
                          <Clock className="h-3 w-3 opacity-80" />
                        )}
                        {countdown.label}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="font-display text-[1.4rem] font-extrabold leading-tight tracking-tight text-ink">
                        {event.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#FF4D8D]" />
                          {event.locationName}
                        </span>
                        <span>{formatEventTime(event.startsAt)}</span>
                      </div>
                    </div>

                    {event.description && (
                      <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-ink/80">
                        {event.description}
                      </p>
                    )}

                    <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
                      <div className="flex items-center gap-2.5">
                        <AvatarStack members={event.members} max={4} />
                        <div className="text-xs">
                          <div className="flex items-center gap-1.5 font-semibold text-ink">
                            <span>{event.memberCount} in group</span>
                            {event.attendedCount > 0 && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#38BDF8]/15 px-1.5 py-0.5 text-[9px] font-bold text-cyan-ink">
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                {event.attendedCount} attended
                              </span>
                            )}
                          </div>
                          {event.activeLocationCount > 0 ? (
                            <div className="flex items-center gap-1 text-[10px] font-medium text-cyan-ink">
                              <Navigation className="h-2.5 w-2.5" />
                              {event.activeLocationCount} sharing map
                            </div>
                          ) : (
                            <div className="truncate text-[10px] text-ink-secondary">
                              {event.members
                                .slice(0, 3)
                                .map((m) => m.name.split(" ")[0])
                                .join(", ")}
                              {event.memberCount > 3 ? ` +${event.memberCount - 3}` : ""}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex h-9 w-9 items-center justify-center rounded-full glass-pill text-ink">
                        <ChevronRight className="h-4 w-4" />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })
          )}
        </section>
      ) : feedTab === "discover" ? (
        /* Discover Public Events — NO map or coordinates shown until you join! */
        <section className="space-y-3.5">
          {publicEvents.length === 0 ? (
            <div className="rounded-3xl glass-panel px-6 py-10 text-center">
              <Globe className="mx-auto mb-2 h-7 w-7 text-cyan-ink" />
              <h3 className="font-display text-base font-bold text-ink">All caught up</h3>
              <p className="mt-1 text-xs text-ink-secondary">
                No other public events to join right now.
              </p>
            </div>
          ) : (
            publicEvents.map((evt, idx) => {
              const palette = EVENT_GRADIENTS[evt.gradient] ?? EVENT_GRADIENTS["coral-violet"];
              const countdown = formatCountdown(evt.startsAt, evt.endsAt, nowMs);

              return (
                <motion.div
                  key={evt.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 26, delay: idx * 0.05 }}
                  className={cn(
                    "rounded-[1.85rem] border p-5 shadow-[var(--card-shadow)] backdrop-blur-xl",
                    palette.cardBg,
                    palette.border,
                  )}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#38BDF8]/35 bg-[#38BDF8]/15 px-2.5 py-1 text-[10px] font-bold text-cyan-ink">
                      <Globe className="h-3 w-3" />
                      Public
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full glass-pill px-2.5 py-1 text-[11px] font-semibold tabular-nums text-ink">
                      <Clock className="h-3 w-3 opacity-75" />
                      {countdown.label}
                    </span>
                  </div>

                  <Link href={`/events/${evt.id}`} className="block space-y-1.5">
                    <h3 className="font-display text-[1.35rem] font-extrabold leading-tight text-ink">
                      {evt.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#FF4D8D]" />
                        {evt.locationName}
                      </span>
                      <span>{formatEventTime(evt.startsAt)}</span>
                    </div>
                  </Link>

                  {evt.description && (
                    <p className="mt-2 text-xs leading-relaxed text-ink/80">{evt.description}</p>
                  )}

                  {/* Locked map notice */}
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-full glass-subcard px-2.5 py-1 text-[10px] font-medium text-ink-secondary">
                    <Lock className="h-2.5 w-2.5 text-[#FF4D8D]" />
                    Map &amp; chat unlock once you join
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
                    <div className="flex items-center gap-2.5">
                      <AvatarStack members={evt.participants} max={3} />
                      <div className="text-xs text-ink-secondary">
                        <div className="font-semibold text-ink">{evt.memberCount} in group</div>
                        <div className="text-[10px]">
                          {evt.participants
                            .slice(0, 2)
                            .map((p) => p.name.split(" ")[0])
                            .join(", ")}
                          {evt.memberCount > 2 ? ` +${evt.memberCount - 2}` : ""}
                        </div>
                      </div>
                    </div>
                    <motion.button
                      type="button"
                      disabled={joiningId === evt.id}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => handleJoinPublic(evt.id)}
                      className="rounded-full bg-gradient-to-r from-[#38BDF8] via-[#8B5CF6] to-[#FF4D8D] px-4 py-2 text-xs font-bold text-white shadow-md disabled:opacity-60"
                    >
                      {joiningId === evt.id ? "Joining..." : "Join event"}
                    </motion.button>
                  </div>
                </motion.div>
              );
            })
          )}
        </section>
      ) : (
        /* Archived Events — Chat only, NO live location or map */
        <section className="space-y-3.5">
          {archivedEvents.length === 0 ? (
            <div className="rounded-3xl glass-panel px-6 py-10 text-center">
              <Archive className="mx-auto mb-2 h-7 w-7 text-ink-secondary" />
              <h3 className="font-display text-base font-bold text-ink">No archived events yet</h3>
              <p className="mt-1 text-xs text-ink-secondary">
                Finished plans move here with their group chat preserved and live location turned
                off.
              </p>
            </div>
          ) : (
            archivedEvents.map((event, idx) => {
              const palette = EVENT_GRADIENTS[event.gradient] ?? EVENT_GRADIENTS["coral-violet"];
              return (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 26, delay: idx * 0.05 }}
                >
                  <Link
                    href={`/events/${event.id}`}
                    className={cn(
                      "block rounded-[1.85rem] border p-5 opacity-90 shadow-[var(--card-shadow)] backdrop-blur-xl transition hover:opacity-100",
                      palette.cardBg,
                      palette.border,
                    )}
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full glass-pill px-2.5 py-1 text-[10px] font-bold text-ink-secondary">
                        <Archive className="h-3 w-3" />
                        Archived
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full glass-subcard px-2.5 py-1 text-[10px] font-medium text-ink-secondary">
                        <MessageCircle className="h-3 w-3 text-[#38BDF8]" />
                        Chat only
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="font-display text-[1.35rem] font-extrabold leading-tight text-ink">
                        {event.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 opacity-70" />
                          {event.locationName}
                        </span>
                        <span>Ended {formatEventTime(event.endsAt)}</span>
                      </div>
                    </div>

                    {event.lastMessagePreview && (
                      <p className="mt-2.5 line-clamp-1 rounded-xl glass-subcard px-3 py-1.5 text-[11px] text-ink-secondary">
                        &ldquo;{event.lastMessagePreview}&rdquo;
                      </p>
                    )}

                    <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
                      <div className="flex items-center gap-2.5">
                        <AvatarStack
                          members={event.members.map((m) => ({ ...m, isSharingLocation: false }))}
                          max={4}
                        />
                        <div className="text-xs">
                          <div className="flex items-center gap-1.5 font-semibold text-ink">
                            <span>{event.memberCount} in group</span>
                            {event.attendedCount > 0 && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#38BDF8]/15 px-1.5 py-0.5 text-[9px] font-bold text-cyan-ink">
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                {event.attendedCount} attended
                              </span>
                            )}
                          </div>
                          <div className="truncate text-[10px] text-ink-secondary">
                            {event.members
                              .slice(0, 3)
                              .map((m) => m.name.split(" ")[0])
                              .join(", ")}
                            {event.memberCount > 3 ? ` +${event.memberCount - 3}` : ""} · No live
                            map
                          </div>
                        </div>
                      </div>
                      <div className="flex h-9 w-9 items-center justify-center rounded-full glass-pill text-ink">
                        <MessageCircle className="h-4 w-4 text-[#38BDF8]" />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })
          )}
        </section>
      )}

      {/* Frosted Floating Glass Navigation Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex items-center justify-center gap-3 px-4">
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto flex items-center gap-2 rounded-full glass-dock p-1.5"
        >
          <span
            aria-current="page"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-active-bg text-active-fg shadow-md"
            title="Pulse"
          >
            <Home className="h-5 w-5" />
          </span>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            aria-label="Create new plan"
            title="New plan"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-secondary transition hover:bg-elevated hover:text-ink"
          >
            <CalendarPlus className="h-5 w-5" />
          </button>

          <Link
            href="/profile"
            aria-label="Profile"
            title="Profile"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-secondary transition hover:bg-elevated hover:text-ink"
          >
            <UserIcon className="h-5 w-5" />
          </Link>
        </nav>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => setSiriOpen(true)}
          aria-label="Open @bam Siri assistant"
          className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/40 bg-gradient-to-br from-[#FF4D8D] via-[#8B5CF6] to-[#38BDF8] text-white shadow-[0_12px_34px_rgba(139,92,246,0.5)]"
        >
          <Sparkles className="h-6 w-6" />
        </motion.button>
      </div>

      <CreateEventSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />

      <BamSiriOverlay
        open={siriOpen}
        onClose={() => setSiriOpen(false)}
        userName={initialUser.name}
        events={events}
      />
    </MobileShell>
  );
}
