"use client";

import { cn } from "@/lib/utils";

export type OrbState = "idle" | "listening" | "thinking" | "speaking";

interface BamOrbProps {
  state?: OrbState;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  onClick?: () => void;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<BamOrbProps["size"]>, string> = {
  xs: "h-7 w-7",
  sm: "h-10 w-10",
  md: "h-14 w-14",
  lg: "h-36 w-36",
  xl: "h-44 w-44",
};

/**
 * Interactive Siri / Dola / VoiceAI inspired chromatic orb.
 * Layered conic swirls, specular glass rim, and pulsing aura rings.
 */
export function BamOrb({ state = "idle", size = "lg", onClick, className }: BamOrbProps) {
  const active = state !== "idle";
  const interactive = Boolean(onClick);
  const Wrapper = interactive ? "button" : "div";

  return (
    <Wrapper
      type={interactive ? "button" : undefined}
      onClick={onClick}
      aria-label={interactive ? "Activate @bam assistant" : undefined}
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full select-none",
        SIZE_MAP[size],
        interactive && "cursor-pointer transition-transform active:scale-95",
        className,
      )}
    >
      {/* Ambient chromatic outer glow */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -inset-4 rounded-full blur-2xl transition-opacity duration-500",
          active ? "opacity-95" : "opacity-65",
        )}
        style={{
          background:
            "radial-gradient(circle at 30% 30%, rgba(255,77,141,0.72), transparent 55%), radial-gradient(circle at 70% 35%, rgba(56,189,248,0.72), transparent 55%), radial-gradient(circle at 50% 80%, rgba(139,92,246,0.78), transparent 60%)",
        }}
      />

      {/* Pulsing rings while listening/thinking/speaking */}
      {active && (size === "lg" || size === "xl") && (
        <>
          <span
            aria-hidden
            className="animate-orb-pulse pointer-events-none absolute inset-0 rounded-full border border-[#38BDF8]/55"
          />
          <span
            aria-hidden
            style={{ animationDelay: "0.7s" }}
            className="animate-orb-pulse pointer-events-none absolute inset-0 rounded-full border border-[#FF4D8D]/55"
          />
        </>
      )}

      {/* Outer translucent glass halo ring */}
      <div
        className={cn(
          "relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-[#DCE3EF]/35 bg-[#111522]/85 p-[5%] shadow-[0_0_40px_rgba(139,92,246,0.45),inset_0_0_24px_rgba(220,227,239,0.22)]",
        )}
      >
        {/* Rotating Siri-style chromatic petals */}
        <div
          aria-hidden
          className={cn(
            "h-full w-full rounded-full overflow-hidden relative",
            active ? "animate-orb-spin-fast" : "animate-orb-spin",
          )}
        >
          <div
            className="absolute -inset-[20%] opacity-95 blur-[6px]"
            style={{
              background:
                "conic-gradient(from 0deg, #FF4D8D 0deg, #8B5CF6 75deg, #38BDF8 155deg, #DCE3EF 210deg, #3B82F6 265deg, #EC4899 325deg, #FF4D8D 360deg)",
            }}
          />
          <div
            className="absolute inset-[10%] rounded-full opacity-90 mix-blend-screen blur-[5px]"
            style={{
              background:
                "radial-gradient(circle at 28% 32%, #FF4D8D 0%, transparent 55%), radial-gradient(circle at 72% 28%, #38BDF8 0%, transparent 50%), radial-gradient(circle at 52% 78%, #A855F7 0%, transparent 58%)",
            }}
          />
          {/* White iridescent ribbon core */}
          <div
            className="absolute left-1/2 top-1/2 h-[44%] w-[115%] -translate-x-1/2 -translate-y-1/2 -rotate-25 rounded-full opacity-80 blur-[7px]"
            style={{
              background:
                "linear-gradient(90deg, rgba(255,77,141,0.1) 0%, rgba(220,227,239,0.95) 48%, rgba(56,189,248,0.2) 100%)",
            }}
          />
        </div>

        {/* Specular glass dome reflection */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(ellipse at 32% 18%, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.08) 38%, transparent 62%), radial-gradient(ellipse at 50% 95%, rgba(17,21,34,0.65) 0%, transparent 50%)",
          }}
        />
      </div>
    </Wrapper>
  );
}

/**
 * Multi-wave aurora audio visualizer inspired by the Dola voice screen.
 */
export function BamWaveVisualizer({ active }: { active: boolean }) {
  return (
    <div className="relative h-20 w-full overflow-hidden">
      <svg
        viewBox="0 0 400 90"
        preserveAspectRatio="none"
        className={cn(
          "h-full w-full transition-opacity duration-500",
          active ? "opacity-100" : "opacity-35",
        )}
      >
        <defs>
          <linearGradient id="bamWaveA" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
            <stop offset="30%" stopColor="#8B5CF6" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#DCE3EF" stopOpacity="1" />
            <stop offset="75%" stopColor="#FF4D8D" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FF4D8D" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="bamWaveB" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0" />
            <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.85" />
            <stop offset="65%" stopColor="#EC4899" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            fill="none"
            stroke={i % 2 === 0 ? "url(#bamWaveA)" : "url(#bamWaveB)"}
            strokeWidth={i === 0 ? 2.2 : 1.2}
            opacity={1 - i * 0.18}
            d={`M0,45 Q${60 + i * 10},${active ? 8 + i * 10 : 38} ${120 + i * 8},45 T${260 + i * 6},45 T400,45`}
          >
            {active && (
              <animate
                attributeName="d"
                dur={`${1.1 + i * 0.25}s`}
                repeatCount="indefinite"
                values={`
                  M0,45 Q${55 + i * 8},${10 + i * 8} 110,45 T220,45 T330,45 T400,45;
                  M0,45 Q${55 + i * 8},${80 - i * 8} 110,45 T220,45 T330,45 T400,45;
                  M0,45 Q${55 + i * 8},${10 + i * 8} 110,45 T220,45 T330,45 T400,45
                `}
              />
            )}
          </path>
        ))}
      </svg>
    </div>
  );
}
