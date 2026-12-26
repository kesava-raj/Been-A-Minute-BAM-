"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Clock, FileText, MapPin, Mic, Send, Sparkles } from "lucide-react";
import type { BamAction } from "@/lib/bam-assistant";
import { detectBamAction } from "@/lib/bam-assistant";
import type { MessageDTO, PublicUser } from "@/lib/types";
import { cn, formatClockTime } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { BamOrb } from "./BamOrb";

interface EventChatTabProps {
  eventId: string;
  currentUser: PublicUser;
  messages: MessageDTO[];
  bamTyping: boolean;
  onSendMessage: (content: string) => Promise<void>;
  onTriggerBam: (action: BamAction) => Promise<MessageDTO | void>;
  onOpenSiri: () => void;
}

const QUICK_ACTIONS: Array<{ action: BamAction; label: string; icon: typeof Clock }> = [
  { action: "suggest-time", label: "Suggest a time", icon: Clock },
  { action: "suggest-place", label: "Suggest a place", icon: MapPin },
  { action: "summarize", label: "Summarize plan", icon: FileText },
];

export function EventChatTab({
  currentUser,
  messages,
  bamTyping,
  onSendMessage,
  onTriggerBam,
  onOpenSiri,
}: EventChatTabProps) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [bamBusy, setBamBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, bamTyping]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setDraft("");
    setSending(true);
    try {
      await onSendMessage(text);
      const detected = detectBamAction(text);
      if (detected) {
        setBamBusy(true);
        await onTriggerBam(detected);
        setBamBusy(false);
      }
    } finally {
      setSending(false);
    }
  }

  async function handleQuickAction(action: BamAction) {
    if (bamBusy || bamTyping) return;
    setBamBusy(true);
    try {
      await onTriggerBam(action);
    } finally {
      setBamBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4 pt-3">
        {messages.length === 0 ? (
          <div className="my-12 rounded-3xl glass-panel p-6 text-center">
            <BamOrb size="md" state="idle" onClick={onOpenSiri} className="mx-auto mb-3" />
            <p className="font-display text-sm font-bold text-ink">No messages yet</p>
            <p className="mt-1 text-xs text-ink-secondary">
              Say hey or tap the glowing @bam orb for Siri-style help.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = !msg.isBamBot && msg.senderId === currentUser.id;

            if (msg.isBamBot) {
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  className="bam-bubble rounded-3xl p-3.5 backdrop-blur-xl"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BamOrb size="xs" state="idle" />
                      <span className="font-display text-xs font-extrabold text-ink">@bam</span>
                      <span className="rounded-full border border-[#38BDF8]/35 bg-[#38BDF8]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-cyan-ink">
                        Demo
                      </span>
                    </div>
                    <span className="text-[10px] text-ink-secondary">
                      {formatClockTime(msg.createdAt)}
                    </span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-ink">{msg.content}</p>
                </motion.div>
              );
            }

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn("flex items-end gap-2", isMine ? "justify-end" : "justify-start")}
              >
                {!isMine && (
                  <Avatar
                    name={msg.senderName}
                    theme={msg.senderAvatarTheme ?? "sky-violet"}
                    size="xs"
                  />
                )}

                <div
                  className={cn(
                    "max-w-[78%] rounded-2xl px-3.5 py-2.5 shadow-sm",
                    isMine
                      ? "rounded-br-md bg-gradient-to-br from-[#3B82F6] via-[#8B5CF6] to-[#EC4899] text-white"
                      : "msg-other-bubble rounded-bl-md",
                  )}
                >
                  {!isMine && (
                    <div className="mb-0.5 text-[10px] font-semibold text-ink-secondary">
                      {msg.senderName.split(" ")[0]}
                    </div>
                  )}
                  <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">
                    {msg.content}
                  </p>
                  <div
                    className={cn(
                      "mt-1 text-right text-[9px]",
                      isMine ? "text-white/80" : "text-ink-muted",
                    )}
                  >
                    {formatClockTime(msg.createdAt)}
                  </div>
                </div>
              </motion.div>
            );
          })
        )}

        {bamTyping && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2.5 rounded-full glass-panel px-3.5 py-2"
          >
            <BamOrb size="xs" state="thinking" />
            <span className="font-display text-xs font-bold text-ink">@bam</span>
            <span className="rounded-full bg-[#38BDF8]/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-cyan-ink">
              Demo
            </span>
            <span className="flex items-center gap-1 pl-0.5">
              {[0, 1, 2].map((dot) => (
                <motion.span
                  key={dot}
                  animate={{ y: [0, -3.5, 0], opacity: [0.4, 1, 0.4] }}
                  transition={{
                    duration: 0.7,
                    repeat: Number.POSITIVE_INFINITY,
                    delay: dot * 0.14,
                  }}
                  className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]"
                />
              ))}
            </span>
          </motion.div>
        )}

        <div ref={endRef} />
      </div>

      <div
        style={{ backgroundColor: "var(--header-bg)" }}
        className="border-t border-[var(--border-subtle)] px-3 pb-4 pt-2.5 backdrop-blur-xl"
      >
        <div className="mb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={onOpenSiri}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#38BDF8]/40 bg-gradient-to-r from-[#38BDF8]/20 via-[#8B5CF6]/20 to-[#FF4D8D]/20 px-2.5 py-1 text-[10px] font-bold text-ink"
          >
            <Sparkles className="h-2.5 w-2.5 text-[#38BDF8]" />
            Voice @bam
          </button>
          {QUICK_ACTIONS.map(({ action, label, icon: Icon }) => (
            <motion.button
              key={action}
              type="button"
              disabled={bamBusy || bamTyping}
              whileTap={{ scale: 0.94 }}
              onClick={() => handleQuickAction(action)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full glass-pill px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-[#38BDF8]/50 disabled:opacity-50"
            >
              <Icon className="h-3 w-3 text-[#38BDF8]" />
              {label}
            </motion.button>
          ))}
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-2 rounded-full glass-dock p-1.5">
          <button
            type="button"
            onClick={onOpenSiri}
            aria-label="Talk to @bam assistant"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FF4D8D] via-[#8B5CF6] to-[#38BDF8] text-white shadow-[0_0_16px_rgba(139,92,246,0.45)] transition active:scale-95"
          >
            <Mic className="h-4 w-4" />
          </button>

          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Message group or type @bam..."
            maxLength={1000}
            className="flex-1 bg-transparent px-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />

          <motion.button
            type="submit"
            disabled={!draft.trim() || sending}
            whileTap={{ scale: 0.9 }}
            aria-label="Send message"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-active-bg text-active-fg transition disabled:opacity-35"
          >
            <Send className="h-4 w-4" />
          </motion.button>
        </form>
      </div>
    </div>
  );
}
