"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Clock,
  FileText,
  MapPin,
  Mic,
  Pause,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { BamAction } from "@/lib/bam-assistant";
import { detectBamAction } from "@/lib/bam-assistant";
import type { EventSummaryDTO, MessageDTO } from "@/lib/types";
import { cn, formatEventTime } from "@/lib/utils";
import { BamOrb, BamWaveVisualizer, type OrbState } from "./BamOrb";
import { ThemeToggle } from "./ThemeProvider";

interface BamSiriOverlayProps {
  open: boolean;
  onClose: () => void;
  userName: string;
  event?: EventSummaryDTO | null;
  events?: EventSummaryDTO[];
  onRunEventAction?: (action: BamAction) => Promise<MessageDTO | void>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const PROMPTS: Array<{ action: BamAction; label: string; icon: typeof Clock }> = [
  { action: "suggest-time", label: "Suggest a time", icon: Clock },
  { action: "suggest-place", label: "Suggest a place", icon: MapPin },
  { action: "summarize", label: "Summarize plan", icon: FileText },
];

export function BamSiriOverlay({
  open,
  onClose,
  userName,
  event,
  events = [],
  onRunEventAction,
}: BamSiriOverlayProps) {
  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [voiceMode, setVoiceMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [promptInput, setPromptInput] = useState("");
  const [transcript, setTranscript] = useState<string>("");
  const [reply, setReply] = useState<string>("");
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const firstName = userName.split(" ")[0];
  const activeEvent = event ?? events[0] ?? null;

  useEffect(() => {
    if (!open) {
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    }
  }, [open]);

  function handleClose() {
    recognitionRef.current?.stop();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setOrbState("idle");
    setVoiceMode(false);
    setSeconds(0);
    setTranscript("");
    setReply("");
    onClose();
  }

  useEffect(() => {
    if (!open || (orbState !== "listening" && orbState !== "speaking")) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [open, orbState]);

  function speakDemo(text: string) {
    if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) {
      setTimeout(() => setOrbState("idle"), 1600);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.04;
      utter.pitch = 1.02;
      utter.onend = () => setOrbState("idle");
      utter.onerror = () => setOrbState("idle");
      window.speechSynthesis.speak(utter);
    } catch {
      setTimeout(() => setOrbState("idle"), 1600);
    }
  }

  function buildLocalSummaryReply(action: BamAction): string {
    if (!activeEvent) {
      return "You don't have any upcoming plans yet! Tap \"New plan\" on Pulse and I'll help pick a time and spot.";
    }
    if (action === "suggest-time") {
      const plusHr = new Date(new Date(activeEvent.startsAt).getTime() + 3600000);
      return `For "${activeEvent.title}", you're set for ${formatEventTime(activeEvent.startsAt)}. A smooth backup window is ${formatEventTime(plusHr.toISOString())} if anyone runs late.`;
    }
    if (action === "suggest-place") {
      return `Your main pin for "${activeEvent.title}" is ${activeEvent.locationName}. As a backup nearby for ${activeEvent.memberCount} people, Nori & Vinyl Lounge or Lakeside Sunset Deck are easy pivots.`;
    }
    return `Here's your Pulse recap for "${activeEvent.title}": ${formatEventTime(activeEvent.startsAt)} at ${activeEvent.locationName} with ${activeEvent.memberCount} going${activeEvent.activeLocationCount > 0 ? ` and ${activeEvent.activeLocationCount} sharing location live` : ""}.`;
  }

  async function runAction(action: BamAction, spokenLabel?: string) {
    setVoiceMode(true);
    setSeconds(0);
    setTranscript(
      spokenLabel ??
        (action === "suggest-time"
          ? "Suggest the best backup time for this plan."
          : action === "suggest-place"
            ? "Suggest a backup spot nearby."
            : "Summarize what I need to know about this plan."),
    );
    setReply("");
    setOrbState("thinking");

    let text = "";
    if (onRunEventAction) {
      const res = await onRunEventAction(action);
      text = res?.content ?? buildLocalSummaryReply(action);
    } else {
      await new Promise((r) => setTimeout(r, 950));
      text = buildLocalSummaryReply(action);
    }

    setReply(text);
    setOrbState("speaking");
    speakDemo(text);
  }

  function handleMicToggle() {
    if (orbState === "listening") {
      recognitionRef.current?.stop();
      setOrbState("idle");
      return;
    }

    setVoiceMode(true);
    setSeconds(0);
    setReply("");
    setTranscript("Go ahead, I'm listening…");
    setOrbState("listening");

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = w.SpeechRecognition ?? w.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = "en-US";
        rec.interimResults = false;
        rec.onresult = (evt) => {
          const text = evt.results[0]?.[0]?.transcript ?? "Summarize the plan";
          setTranscript(text);
          const action = detectBamAction(`@bam ${text}`) ?? "summarize";
          void runAction(action, text);
        };
        rec.onerror = () => {
          void runAction("summarize", "Hey @bam, summarize the plan for me.");
        };
        rec.onend = () => {
          recognitionRef.current = null;
        };
        recognitionRef.current = rec;
        rec.start();
        return;
      } catch {}
    }

    setTimeout(() => {
      void runAction("summarize", "Hey @bam, summarize the plan for me.");
    }, 1600);
  }

  async function handleTextSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = promptInput.trim();
    if (!text) return;
    setPromptInput("");
    const action = detectBamAction(`@bam ${text}`) ?? "summarize";
    await runAction(action, text);
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{ backgroundColor: "var(--overlay-scrim)" }}
          className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-xl"
        >
          <motion.div
            initial={{ y: 40, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, scale: 0.97, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="relative flex h-dvh w-full max-w-[440px] flex-col justify-between overflow-hidden bg-page transition-colors duration-300 sm:h-[92dvh] sm:rounded-[2.5rem] sm:border sm:border-[var(--border-strong)] sm:shadow-2xl"
          >
            {/* Bottom radiant Siri voice glow */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] transition-opacity duration-700"
              style={{
                opacity:
                  orbState === "idle"
                    ? "var(--siri-glow-opacity-idle)"
                    : "var(--siri-glow-opacity-active)",
                background:
                  "radial-gradient(ellipse at 50% 100%, rgba(255,77,141,0.68) 0%, rgba(139,92,246,0.48) 38%, rgba(56,189,248,0.22) 65%, transparent 82%)",
              }}
            />

            {/* Top aurora ambient */}
            <div
              aria-hidden
              className="pointer-events-none absolute -top-20 left-1/2 h-64 w-80 -translate-x-1/2 rounded-full blur-[90px]"
              style={{ background: "var(--aurora-b)" }}
            />

            {/* Header */}
            <header className="relative z-10 flex items-center justify-between px-5 pt-5">
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close @bam"
                className="flex h-10 w-10 items-center justify-center rounded-full glass-pill text-ink hover:border-[#38BDF8]/50"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-2 rounded-full glass-pill px-3.5 py-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span className="font-display text-xs font-bold text-ink">@bam</span>
                <span className="rounded-full bg-[#38BDF8]/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-cyan-ink">
                  Demo
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={() => {
                    setMuted((m) => !m);
                    if (!muted && typeof window !== "undefined" && "speechSynthesis" in window) {
                      window.speechSynthesis.cancel();
                    }
                  }}
                  aria-label={muted ? "Unmute voice reply" : "Mute voice reply"}
                  className="flex h-9 w-9 items-center justify-center rounded-full glass-pill text-ink hover:border-[#38BDF8]/50"
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4 text-ink-secondary" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </header>

            {/* Center interactive orb / wave area */}
            <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
              {voiceMode && orbState !== "idle" ? (
                <div className="flex w-full flex-col items-center gap-4">
                  <span className="rounded-full glass-pill px-3 py-1 text-[11px] font-medium text-ink-secondary">
                    {orbState === "listening"
                      ? "Go ahead, I'm listening…"
                      : orbState === "thinking"
                        ? "Thinking about your plan…"
                        : "Speaking reply"}
                  </span>

                  <BamOrb state={orbState} size="lg" onClick={handleMicToggle} />
                  <BamWaveVisualizer active={orbState === "listening" || orbState === "speaking"} />

                  <div className="font-mono text-sm font-semibold tabular-nums text-ink">
                    {mm}:{ss}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-5">
                  <BamOrb state={orbState} size="xl" onClick={handleMicToggle} />
                  <div className="space-y-1.5">
                    <p className="text-sm font-medium text-ink-secondary">Hi, {firstName}!</p>
                    <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
                      How can I help
                      <br />
                      <span className="bg-gradient-to-r from-[#38BDF8] via-[#A855F7] to-[#FF4D8D] bg-clip-text text-transparent">
                        you plan today?
                      </span>
                    </h2>
                  </div>
                </div>
              )}

              {(transcript || reply) && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 w-full space-y-2 rounded-3xl glass-panel p-4 text-left"
                >
                  {transcript && (
                    <p className="text-xs font-medium text-ink-secondary">
                      &ldquo;{transcript}&rdquo;
                    </p>
                  )}
                  {reply && <p className="text-[13px] leading-relaxed text-ink">{reply}</p>}
                  {onRunEventAction && reply && (
                    <p className="text-[10px] font-medium text-cyan-ink">
                      Also posted to the group chat · Demo reply (no external AI API)
                    </p>
                  )}
                </motion.div>
              )}
            </div>

            {/* Bottom prompt chips, mic orb & text composer */}
            <div className="relative z-10 space-y-3.5 px-4 pb-6">
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {PROMPTS.map(({ action, label, icon: Icon }) => (
                  <motion.button
                    key={action}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    disabled={orbState === "thinking"}
                    onClick={() => runAction(action)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full glass-pill px-3.5 py-2 text-xs font-medium text-ink hover:border-[#38BDF8]/50 disabled:opacity-50"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#38BDF8]" />
                    {label}
                  </motion.button>
                ))}
              </div>

              <div className="flex items-center justify-center gap-6 py-1">
                <button
                  type="button"
                  onClick={() => {
                    recognitionRef.current?.stop();
                    setOrbState("idle");
                    setVoiceMode(false);
                  }}
                  aria-label="Pause"
                  className="flex h-11 w-11 items-center justify-center rounded-full glass-pill text-ink hover:border-[#38BDF8]/50"
                >
                  <Pause className="h-4 w-4" />
                </button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={handleMicToggle}
                  aria-label={orbState === "listening" ? "Stop listening" : "Tap to talk to @bam"}
                  className={cn(
                    "relative flex h-16 w-16 items-center justify-center rounded-full border border-white/55 text-white shadow-[0_0_38px_rgba(255,77,141,0.6)]",
                    "bg-gradient-to-br from-[#FF4D8D] via-[#8B5CF6] to-[#38BDF8]",
                  )}
                >
                  {orbState === "listening" && (
                    <span className="animate-orb-pulse pointer-events-none absolute inset-0 rounded-full border-2 border-white/70" />
                  )}
                  <Mic className="h-6 w-6" />
                </motion.button>

                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Done"
                  className="flex h-11 w-11 items-center justify-center rounded-full glass-pill text-ink hover:border-[#38BDF8]/50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form
                onSubmit={handleTextSubmit}
                className="flex items-center gap-2 rounded-full glass-dock p-1.5 pl-4"
              >
                <input
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="Ask @bam about time, place, or plan…"
                  className="flex-1 bg-transparent text-xs text-ink placeholder:text-ink-muted focus:outline-none"
                />
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.9 }}
                  disabled={!promptInput.trim() || orbState === "thinking"}
                  aria-label="Ask @bam"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FF4D8D] via-[#8B5CF6] to-[#38BDF8] text-white disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                </motion.button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
