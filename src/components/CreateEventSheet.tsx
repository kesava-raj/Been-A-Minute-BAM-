"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Globe, Loader2, Lock, MapPin, Search, X } from "lucide-react";
import { DEMO_SPOTS } from "@/lib/avatars";
import type { EventGradient, EventSummaryDTO, EventVisibility } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CreateEventSheetProps {
  open: boolean;
  onClose: () => void;
  onCreated: (event: EventSummaryDTO) => void;
}

interface PlaceSuggestion {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  source: "google" | "osm";
}

const CATEGORIES = ["Hangout", "Food & Drinks", "Coffee", "Music", "Outdoor"];

// Pick a clean default gradient automatically from category (no manual "Card aura" picker needed)
const CATEGORY_GRADIENT: Record<string, EventGradient> = {
  Hangout: "coral-violet",
  "Food & Drinks": "amber-coral",
  Coffee: "violet-lime",
  Music: "cyan-violet",
  Outdoor: "violet-lime",
};

function toLocalDateTimeInput(offsetHours: number): string {
  const d = new Date(Date.now() + offsetHours * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CreateEventSheet({ open, onClose, onCreated }: CreateEventSheetProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [locationName, setLocationName] = useState("");
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null);
  const [lat, setLat] = useState<number>(DEMO_SPOTS[0].lat);
  const [lng, setLng] = useState<number>(DEMO_SPOTS[0].lng);
  const [coordsLocked, setCoordsLocked] = useState(false);

  const [startsAt, setStartsAt] = useState(() => toLocalDateTimeInput(3));
  const [endsAt, setEndsAt] = useState(() => toLocalDateTimeInput(6));
  const [category, setCategory] = useState("Hangout");
  const [visibility, setVisibility] = useState<EventVisibility>("PRIVATE");

  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [provider, setProvider] = useState<"google" | "osm">("osm");
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const skipNextSearchRef = useRef(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live debounced place search via /api/places (Google Maps Places API or OSM fallback)
  useEffect(() => {
    if (!open) return;
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }
    const q = locationName.trim();
    if (q.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          places?: PlaceSuggestion[];
          provider?: "google" | "osm";
        };
        setSuggestions(data.places ?? []);
        if (data.provider) setProvider(data.provider);
        setDropdownOpen(true);
      } catch {
        // Ignore aborted fetches
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [locationName, open]);

  function selectPlace(place: PlaceSuggestion) {
    skipNextSearchRef.current = true;
    setLocationName(place.name);
    setSelectedAddress(place.address);
    setLat(place.lat);
    setLng(place.lng);
    setCoordsLocked(true);
    setSuggestions([]);
    setDropdownOpen(false);
  }

  function selectDemoSpot(spot: (typeof DEMO_SPOTS)[number]) {
    skipNextSearchRef.current = true;
    setLocationName(spot.name);
    setSelectedAddress(spot.name);
    setLat(spot.lat);
    setLng(spot.lng);
    setCoordsLocked(true);
    setSuggestions([]);
    setDropdownOpen(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          locationName,
          locationLat: lat,
          locationLng: lng,
          startsAt: new Date(startsAt).toISOString(),
          endsAt: new Date(endsAt).toISOString(),
          category,
          visibility,
          gradient: CATEGORY_GRADIENT[category] ?? "coral-violet",
        }),
      });
      const data = (await res.json()) as { event?: EventSummaryDTO; error?: string };
      if (!res.ok || !data.event) {
        setError(data.error ?? "Could not create event.");
        return;
      }
      onCreated(data.event);
      setTitle("");
      setDescription("");
      setLocationName("");
      setSelectedAddress(null);
      setCoordsLocked(false);
      onClose();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{ backgroundColor: "var(--overlay-scrim)" }}
            className="absolute inset-0 backdrop-blur-md"
          />

          <motion.div
            initial={{ y: "100%", opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="relative max-h-[90dvh] w-full max-w-[440px] overflow-y-auto rounded-t-[2rem] glass-panel p-5 sm:rounded-[2rem]"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-ink">
                  New plan
                </h2>
                <p className="text-xs text-ink-secondary">
                  Creates its own group with you as admin.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full glass-pill text-ink-secondary hover:text-ink"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary" htmlFor="evt-title">
                  Event title
                </label>
                <input
                  id="evt-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Friday Night Bowling"
                  className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-ink-secondary">Visibility</span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        value: "PRIVATE",
                        label: "Private",
                        desc: "Invite link only",
                        icon: Lock,
                      },
                      {
                        value: "PUBLIC",
                        label: "Public",
                        desc: "Map unlocks on join",
                        icon: Globe,
                      },
                    ] as const
                  ).map(({ value, label, desc, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setVisibility(value)}
                      className={cn(
                        "flex items-start gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition",
                        visibility === value
                          ? "border-[#0067FF]/70 bg-elevated text-ink shadow-[var(--neu-raised-sm)]"
                          : "glass-subcard text-ink-secondary hover:text-ink",
                      )}
                    >
                      <Icon
                        className={cn(
                          "mt-0.5 h-3.5 w-3.5 shrink-0",
                          value === "PRIVATE" ? "text-[#FF4D8D]" : "text-[#0067FF]",
                        )}
                      />
                      <div>
                        <div className="text-xs font-bold">{label}</div>
                        <div className="text-[10px] text-ink-secondary">{desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-ink-secondary">Vibe</span>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition",
                        category === cat
                          ? "border-transparent bg-active-bg text-active-fg"
                          : "glass-pill text-ink-secondary hover:text-ink",
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink-secondary" htmlFor="evt-start">
                    Starts
                  </label>
                  <input
                    id="evt-start"
                    type="datetime-local"
                    required
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="glass-input w-full rounded-2xl px-3 py-2 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink-secondary" htmlFor="evt-end">
                    Ends (stops map)
                  </label>
                  <input
                    id="evt-end"
                    type="datetime-local"
                    required
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    className="glass-input w-full rounded-2xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {/* Live location lookup (Google Maps Places API / OpenStreetMap fallback) */}
              <div className="relative space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-ink-secondary" htmlFor="evt-place">
                    Place (search to pin coordinates)
                  </label>
                  <span className="text-[10px] font-medium text-ink-muted">
                    {provider === "google" ? "Google Maps" : "Live map search"}
                  </span>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                  <input
                    id="evt-place"
                    type="text"
                    required
                    autoComplete="off"
                    value={locationName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLocationName(val);
                      setCoordsLocked(false);
                      setSelectedAddress(null);
                      if (val.trim().length < 2) {
                        setSuggestions([]);
                        setSearching(false);
                        setDropdownOpen(false);
                      } else {
                        setDropdownOpen(true);
                      }
                    }}
                    onFocus={() => {
                      if (suggestions.length > 0) setDropdownOpen(true);
                    }}
                    placeholder="Search café, park, venue, or street..."
                    className="glass-input w-full rounded-2xl py-2.5 pl-9 pr-9 text-sm"
                  />
                  {searching && (
                    <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-cyan-ink" />
                  )}
                </div>

                {/* Autocomplete results dropdown */}
                {dropdownOpen && suggestions.length > 0 && (
                  <ul className="z-20 max-h-52 space-y-1 overflow-y-auto rounded-2xl glass-panel p-1.5">
                    {suggestions.map((place) => (
                      <li key={place.id}>
                        <button
                          type="button"
                          onClick={() => selectPlace(place)}
                          className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-elevated"
                        >
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0067FF]" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-semibold text-ink">
                                {place.name}
                              </span>
                              <span className="shrink-0 text-[9px] font-medium uppercase text-ink-muted">
                                {place.source === "google" ? "Google" : "OSM"}
                              </span>
                            </div>
                            {place.address && (
                              <div className="truncate text-[10px] text-ink-secondary">
                                {place.address}
                              </div>
                            )}
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Locked coordinate badge */}
                {coordsLocked && (
                  <div className="flex items-center gap-2 rounded-xl glass-subcard px-3 py-1.5 text-[11px] text-ink-secondary">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                    <span className="min-w-0 truncate">
                      Pinned:{" "}
                      <span className="font-semibold text-ink">
                        {selectedAddress ?? locationName}
                      </span>{" "}
                      <span className="font-mono text-[10px] text-ink-muted">
                        ({lat.toFixed(4)}, {lng.toFixed(4)})
                      </span>
                    </span>
                  </div>
                )}

                {/* Quick preset spots */}
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {DEMO_SPOTS.map((spot) => (
                    <button
                      key={spot.name}
                      type="button"
                      onClick={() => selectDemoSpot(spot)}
                      className="shrink-0 rounded-full glass-pill px-2.5 py-1 text-[11px] text-ink-secondary hover:border-[#0067FF]/50 hover:text-ink"
                    >
                      {spot.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary" htmlFor="evt-desc">
                  Short note (optional)
                </label>
                <textarea
                  id="evt-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Parking tip, dress code, or who's bringing snacks..."
                  className="glass-input w-full resize-none rounded-2xl px-3.5 py-2 text-sm"
                />
              </div>

              {error && (
                <p className="rounded-xl border border-[#FF4D8D]/40 bg-[#FF4D8D]/15 px-3 py-2 text-xs text-pink-ink">
                  {error}
                </p>
              )}

              <motion.button
                type="submit"
                disabled={loading}
                whileTap={{ scale: 0.98 }}
                className="w-full rounded-2xl bg-gradient-to-r from-[#0067FF] via-[#38BDF8] to-[#8B5CF6] py-3 text-sm font-bold text-white shadow-lg shadow-[#0067FF]/30 disabled:opacity-60"
              >
                {loading ? "Creating group..." : "Create event & group"}
              </motion.button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
