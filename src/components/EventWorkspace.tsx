"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { io, type Socket } from "socket.io-client";
import { motion } from "framer-motion";
import { Archive, ArrowLeft, Calendar, CheckCircle2, ChevronDown, Map as MapIcon, MessageCircle, Users } from "lucide-react";
import type { BamAction } from "@/lib/bam-assistant";
import type {
  EventDetailDTO,
  EventVisibility,
  LocationShareDTO,
  MessageDTO,
  PublicUser,
  StoredInvite,
} from "@/lib/types";
import { cn, formatCountdown } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { BamOrb } from "./BamOrb";
import { BamSiriOverlay } from "./BamSiriOverlay";
import { EventChatTab } from "./EventChatTab";
import { EventMapTab } from "./EventMapTab";
import { EventPlanTab } from "./EventPlanTab";
import { MobileShell } from "./MobileShell";
import { ThemeToggle } from "./ThemeProvider";

interface EventWorkspaceProps {
  currentUser: PublicUser;
  initialEvent: EventDetailDTO;
  initialMessages: MessageDTO[];
  initialLocations: LocationShareDTO[];
  initialEventEnded: boolean;
}

type EventTab = "chat" | "map" | "plan";

const TABS: Array<{ id: EventTab; label: string; icon: typeof MessageCircle }> = [
  { id: "chat", label: "Chat", icon: MessageCircle },
  { id: "map", label: "Map", icon: MapIcon },
  { id: "plan", label: "Plan", icon: Calendar },
];

export function EventWorkspace({
  currentUser,
  initialEvent,
  initialMessages,
  initialLocations,
  initialEventEnded,
}: EventWorkspaceProps) {
  const [tab, setTab] = useState<EventTab>("chat");
  const [event, setEvent] = useState<EventDetailDTO>(initialEvent);
  const [messages, setMessages] = useState<MessageDTO[]>(initialMessages);
  const [locations, setLocations] = useState<LocationShareDTO[]>(initialLocations);
  const [eventEnded, setEventEnded] = useState(initialEventEnded);
  const [bamTyping, setBamTyping] = useState(false);
  const [siriOpen, setSiriOpen] = useState(false);
  const [socketLive, setSocketLive] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [attendanceToast, setAttendanceToast] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const countdown = formatCountdown(event.startsAt, event.endsAt, nowMs);
  const isArchived = eventEnded || event.isEnded || countdown.state === "ended";

  // Vercel serverless compatibility: use Socket.IO only when explicitly enabled (local custom server.ts).
  // Otherwise use clean REST live-sync polling so chat, locations, and attendance stay live with zero WS errors.
  useEffect(() => {
    const enableSocket = process.env.NEXT_PUBLIC_ENABLE_SOCKET === "true";

    if (enableSocket) {
      const socket = io({
        path: "/api/socket",
        withCredentials: true,
        transports: ["websocket", "polling"],
      });
      socketRef.current = socket;

      socket.on("connect", () => {
        socket.emit("join-event", event.id, (ack: { ok: boolean }) => {
          if (ack?.ok) setSocketLive(true);
        });
      });

      socket.on("disconnect", () => setSocketLive(false));

      socket.on("chat:message", (incoming: MessageDTO) => {
        setMessages((prev) =>
          prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming],
        );
      });

      socket.on("bam:typing", (payload: { isTyping: boolean }) => {
        setBamTyping(Boolean(payload?.isTyping));
      });

      socket.on("location:updated", (incoming: LocationShareDTO) => {
        setLocations((prev) => [...prev.filter((l) => l.userId !== incoming.userId), incoming]);
        setEvent((prev) => ({
          ...prev,
          members: prev.members.map((m) =>
            m.userId === incoming.userId ? { ...m, isSharingLocation: true } : m,
          ),
        }));
      });

      socket.on("location:stopped", (payload: { userId: string; eventEnded?: boolean }) => {
        if (payload?.eventEnded) setEventEnded(true);
        setLocations((prev) => prev.filter((l) => l.userId !== payload.userId));
        setEvent((prev) => ({
          ...prev,
          members: prev.members.map((m) =>
            m.userId === payload.userId ? { ...m, isSharingLocation: false } : m,
          ),
        }));
      });

      socket.on(
        "member:attended",
        (payload: { userId: string; name?: string; attendedAt: string | null }) => {
          setEvent((prev) => {
            const updatedMembers = prev.members.map((m) =>
              m.userId === payload.userId
                ? { ...m, attended: true, attendedAt: payload.attendedAt }
                : m,
            );
            return {
              ...prev,
              members: updatedMembers,
              attendedCount: updatedMembers.filter((m) => m.attended).length,
            };
          });
          const label =
            payload.userId === currentUser.id
              ? "You're here! Auto-marked as Attended."
              : `${(payload.name ?? "Member").split(" ")[0]} arrived — marked as Attended.`;
          setAttendanceToast(label);
          setTimeout(() => setAttendanceToast(null), 3500);
        },
      );

      return () => {
        socket.emit("leave-event", event.id);
        socket.disconnect();
        socketRef.current = null;
      };
    }

    // Serverless REST live-sync (works cleanly on Vercel without custom server.ts)
    let cancelled = false;

    async function syncOnce() {
      if (document.hidden || cancelled) return;
      try {
        const msgRes = await fetch(`/api/events/${event.id}/messages`, { cache: "no-store" });
        if (msgRes.ok) {
          const data = (await msgRes.json()) as { messages: MessageDTO[] };
          if (!cancelled) {
            setMessages(data.messages);
            setSocketLive(true);
          }
        }
        if (!isArchived) {
          const locRes = await fetch(`/api/events/${event.id}/location`, { cache: "no-store" });
          if (locRes.ok) {
            const data = (await locRes.json()) as {
              locations: LocationShareDTO[];
              eventEnded: boolean;
            };
            if (!cancelled) {
              setLocations(data.locations);
              if (data.eventEnded) setEventEnded(true);
            }
          }
        }
      } catch {
        if (!cancelled) setSocketLive(false);
      }
    }

    void syncOnce();
    const interval = setInterval(() => void syncOnce(), 3500);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [event.id, currentUser.id, isArchived]);

  const handleSendMessage = useCallback(
    async (content: string) => {
      const socket = socketRef.current;
      if (socket?.connected) {
        await new Promise<void>((resolve) => {
          socket.emit(
            "chat:send",
            { eventId: event.id, content },
            (ack: { ok: boolean; message?: MessageDTO }) => {
              if (ack?.ok && ack.message) {
                const msg = ack.message;
                setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
              }
              resolve();
            },
          );
        });
        return;
      }
      const res = await fetch(`/api/events/${event.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (res.ok) {
        const data = (await res.json()) as { message: MessageDTO };
        setMessages((prev) =>
          prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message],
        );
      }
    },
    [event.id],
  );

  const handleTriggerBam = useCallback(
    async (action: BamAction): Promise<MessageDTO | void> => {
      setBamTyping(true);
      socketRef.current?.emit("bam:typing", { eventId: event.id, isTyping: true });
      await new Promise((r) => setTimeout(r, 900));
      try {
        const res = await fetch(`/api/events/${event.id}/bam`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        if (res.ok) {
          const data = (await res.json()) as { message: MessageDTO };
          setMessages((prev) =>
            prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message],
          );
          return data.message;
        }
      } finally {
        setBamTyping(false);
        socketRef.current?.emit("bam:typing", { eventId: event.id, isTyping: false });
      }
    },
    [event.id],
  );

  const handleUpdateLocation = useCallback(
    async (lat: number, lng: number) => {
      const applyAttendance = (attended: boolean | undefined, attendedAt: string | null | undefined, newly: boolean | undefined) => {
        if (!attended) return;
        setEvent((prev) => {
          const updatedMembers = prev.members.map((m) =>
            m.userId === currentUser.id
              ? { ...m, attended: true, attendedAt: attendedAt ?? m.attendedAt }
              : m,
          );
          return {
            ...prev,
            members: updatedMembers,
            attendedCount: updatedMembers.filter((m) => m.attended).length,
          };
        });
        if (newly) {
          setAttendanceToast("You're here! Auto-marked as Attended.");
          setTimeout(() => setAttendanceToast(null), 3500);
        }
      };

      const socket = socketRef.current;
      if (socket?.connected) {
        await new Promise<void>((resolve) => {
          socket.emit(
            "location:update",
            { eventId: event.id, lat, lng },
            (ack: {
              ok: boolean;
              location?: LocationShareDTO;
              attended?: boolean;
              attendedAt?: string | null;
              newlyAttended?: boolean;
            }) => {
              if (ack?.ok && ack.location) {
                const loc = ack.location;
                setLocations((prev) => [...prev.filter((l) => l.userId !== loc.userId), loc]);
                applyAttendance(ack.attended, ack.attendedAt, ack.newlyAttended);
              }
              resolve();
            },
          );
        });
        return;
      }
      const res = await fetch(`/api/events/${event.id}/location`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isSharing: true, lat, lng }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          location: LocationShareDTO | null;
          eventEnded: boolean;
          attended?: boolean;
          attendedAt?: string | null;
          newlyAttended?: boolean;
        };
        if (data.eventEnded) setEventEnded(true);
        if (data.location) {
          const loc = data.location;
          setLocations((prev) => [...prev.filter((l) => l.userId !== loc.userId), loc]);
          applyAttendance(data.attended, data.attendedAt, data.newlyAttended);
        }
      }
    },
    [event.id, currentUser.id],
  );

  const handleStopSharing = useCallback(async () => {
    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit("location:stop", { eventId: event.id });
    } else {
      await fetch(`/api/events/${event.id}/location`, { method: "DELETE" });
    }
    setLocations((prev) => prev.filter((l) => l.userId !== currentUser.id));
  }, [currentUser.id, event.id]);

  function handleInviteCreated(invite: StoredInvite) {
    setEvent((prev) => ({
      ...prev,
      invites: [invite, ...prev.invites],
    }));
  }

  function handleVisibilityChange(visibility: EventVisibility) {
    setEvent((prev) => ({ ...prev, visibility }));
  }

  return (
    <MobileShell className="h-dvh overflow-hidden">
      <header
        style={{ backgroundColor: "var(--header-bg)" }}
        className="shrink-0 space-y-3 border-b border-[var(--border-subtle)] px-4 pb-3 pt-4 backdrop-blur-xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full glass-pill text-ink hover:border-[#38BDF8]/50"
              aria-label="Back to Pulse"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-extrabold tracking-tight text-ink">
                {event.title}
              </h1>
              <div className="flex items-center gap-2 text-[11px]">
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    isArchived
                      ? "text-ink-secondary"
                      : countdown.state === "live"
                        ? "text-cyan-ink"
                        : "text-pink-ink",
                  )}
                >
                  {isArchived ? "Archived · Chat only" : countdown.label}
                </span>
                <span className="text-ink-muted">•</span>
                <span className="inline-flex items-center gap-1 text-ink-secondary">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      socketLive ? "bg-[#38BDF8] shadow-[0_0_6px_#38BDF8]" : "bg-ink-muted",
                    )}
                  />
                  {socketLive ? "Live" : "Syncing"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setSiriOpen(true)}
              aria-label="Open @bam Siri assistant"
            >
              <BamOrb size="sm" state={bamTyping ? "thinking" : "idle"} />
            </button>
          </div>
        </div>

        {isArchived ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowParticipants((s) => !s)}
              className="flex w-full items-center justify-between gap-2 rounded-full glass-subcard px-3.5 py-2 text-[11px] text-ink-secondary transition hover:border-[#38BDF8]/40"
            >
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Archive className="h-3.5 w-3.5 text-[#38BDF8]" />
                Archived · Chat only
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-cyan-ink">
                <Users className="h-3 w-3" />
                {event.memberCount} ({event.members.filter((m) => m.attended).length} attended)
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform",
                    showParticipants && "rotate-180",
                  )}
                />
              </span>
            </button>

            {showParticipants && (
              <div className="flex flex-wrap gap-1.5 rounded-2xl glass-panel p-2.5">
                {event.members.map((m) => (
                  <div
                    key={m.userId}
                    className="inline-flex items-center gap-1.5 rounded-full glass-subcard py-1 pl-1 pr-2.5 text-[11px] text-ink"
                  >
                    <Avatar name={m.name} theme={m.avatarTheme} size="xs" />
                    <span className="font-medium">{m.name.split(" ")[0]}</span>
                    {m.attended && (
                      <CheckCircle2 className="h-3 w-3 text-[#38BDF8]" aria-label="Attended" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <nav className="relative grid grid-cols-3 rounded-full glass-dock p-1" aria-label="Event tabs">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={cn(
                    "relative z-10 flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-colors",
                    active ? "text-active-fg" : "text-ink-secondary hover:text-ink",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="event-tab-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-active-bg shadow-md"
                    />
                  )}
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                  {id === "map" && locations.length > 0 && !active && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_6px_#38BDF8]" />
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {attendanceToast && (
        <div className="mx-4 mt-2 flex items-center justify-center gap-1.5 rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-3 py-1.5 text-xs font-semibold text-cyan-ink">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {attendanceToast}
        </div>
      )}

      {(isArchived || tab === "chat") && (
        <EventChatTab
          eventId={event.id}
          currentUser={currentUser}
          messages={messages}
          bamTyping={bamTyping}
          onSendMessage={handleSendMessage}
          onTriggerBam={handleTriggerBam}
          onOpenSiri={() => setSiriOpen(true)}
        />
      )}

      {!isArchived && tab === "map" && (
        <EventMapTab
          event={event}
          currentUser={currentUser}
          locations={locations}
          eventEnded={false}
          onUpdateLocation={handleUpdateLocation}
          onStopSharing={handleStopSharing}
        />
      )}

      {!isArchived && tab === "plan" && (
        <EventPlanTab
          event={event}
          currentUser={currentUser}
          onInviteCreated={handleInviteCreated}
          onVisibilityChange={handleVisibilityChange}
        />
      )}

      <BamSiriOverlay
        open={siriOpen}
        onClose={() => setSiriOpen(false)}
        userName={currentUser.name}
        event={event}
        onRunEventAction={handleTriggerBam}
      />
    </MobileShell>
  );
}
