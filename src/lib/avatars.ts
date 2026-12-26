import type { AvatarTheme, EventGradient } from "./types";

export const AVATAR_THEMES: Record<
  AvatarTheme,
  { label: string; className: string; hex: string }
> = {
  "coral-violet": {
    label: "Aurora",
    className: "bg-gradient-to-br from-[#FF4D8D] via-[#8B5CF6] to-[#38BDF8] text-[#DCE3EF]",
    hex: "#FF4D8D",
  },
  "violet-lime": {
    label: "Siri Pulse",
    className: "bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] text-[#DCE3EF]",
    hex: "#8B5CF6",
  },
  "lime-cyan": {
    label: "Ice Blue",
    className: "bg-gradient-to-br from-[#38BDF8] to-[#DCE3EF] text-[#111522]",
    hex: "#38BDF8",
  },
  "coral-amber": {
    label: "Sunset",
    className: "bg-gradient-to-br from-[#EC4899] to-[#FB7185] text-[#DCE3EF]",
    hex: "#EC4899",
  },
  "sky-violet": {
    label: "Slate Mist",
    className: "bg-gradient-to-br from-[#536684] to-[#98A9C4] text-[#111522]",
    hex: "#98A9C4",
  },
  "rose-coral": {
    label: "Prism",
    className: "bg-gradient-to-br from-[#3B82F6] to-[#A855F7] text-[#DCE3EF]",
    hex: "#A855F7",
  },
};

export const AVATAR_THEME_KEYS = Object.keys(AVATAR_THEMES) as AvatarTheme[];

export const EVENT_GRADIENTS: Record<
  EventGradient,
  { label: string; cardBg: string; accentBadge: string; border: string }
> = {
  "coral-violet": {
    label: "Aurora Prism",
    cardBg: "evt-coral-violet",
    accentBadge: "bg-[#FF4D8D]/15 text-pink-ink border-[#FF4D8D]/30",
    border: "border-[var(--border-subtle)]",
  },
  "violet-lime": {
    label: "Siri Blue",
    cardBg: "evt-violet-lime",
    accentBadge: "bg-[#38BDF8]/15 text-cyan-ink border-[#38BDF8]/30",
    border: "border-[var(--border-subtle)]",
  },
  "amber-coral": {
    label: "Neon Dusk",
    cardBg: "evt-amber-coral",
    accentBadge: "bg-[#EC4899]/15 text-pink-ink border-[#EC4899]/30",
    border: "border-[var(--border-subtle)]",
  },
  "cyan-violet": {
    label: "Deep Cobalt",
    cardBg: "evt-cyan-violet",
    accentBadge: "bg-[#3B82F6]/15 text-cyan-ink border-[#3B82F6]/30",
    border: "border-[var(--border-subtle)]",
  },
};

export const DEMO_SPOTS = [
  { name: "Skyline Rooftop Bar", lat: 12.9716, lng: 77.5946 },
  { name: "Cubbon Park Coffee Cart", lat: 12.9763, lng: 77.5929 },
  { name: "Nori & Vinyl Lounge", lat: 12.9784, lng: 77.6408 },
  { name: "Lakeside Sunset Deck", lat: 12.9822, lng: 77.6194 },
  { name: "Corner Courtyard Tacos", lat: 12.9668, lng: 77.6095 },
];
