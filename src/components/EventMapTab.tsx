"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import { motion } from "framer-motion";
import { CheckCircle2, LocateFixed, MapPin, Navigation, ShieldCheck, Square } from "lucide-react";
import { AVATAR_THEMES } from "@/lib/avatars";
import type { EventDetailDTO, LocationShareDTO, PublicUser } from "@/lib/types";
import { cn, distanceMeters, formatDistance, formatLastSeen, getInitials } from "@/lib/utils";
import { Avatar } from "./Avatar";

interface EventMapTabProps {
  event: EventDetailDTO;
  currentUser: PublicUser;
  locations: LocationShareDTO[];
  eventEnded: boolean;
  onUpdateLocation: (lat: number, lng: number) => Promise<void>;
  onStopSharing: () => Promise<void>;
}

const DEFAULT_STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/liberty";

export function EventMapTab({
  event,
  currentUser,
  locations,
  eventEnded,
  onUpdateLocation,
  onStopSharing,
}: EventMapTabProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const watchIdRef = useRef<number | null>(null);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [tileWarning, setTileWarning] = useState(false);
  const [demoModeActive, setDemoModeActive] = useState(false);

  const myShare = locations.find((l) => l.userId === currentUser.id && l.isSharing);
  const myMember = event.members.find((m) => m.userId === currentUser.id);
  const myDistance =
    myShare && myShare.lat !== null && myShare.lng !== null
      ? distanceMeters(myShare.lat, myShare.lng, event.locationLat, event.locationLng)
      : null;

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: DEFAULT_STYLE_URL,
      center: [event.locationLng, event.locationLat],
      zoom: 14.2,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("error", () => setTileWarning(true));

    const venueEl = document.createElement("div");
    venueEl.style.cssText =
      "display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:linear-gradient(135deg,#FF4D8D,#8B5CF6,#38BDF8);border:3px solid #111522;box-shadow:0 8px 22px rgba(139,92,246,0.5);color:#fff;font-weight:800;font-size:10px;";
    venueEl.textContent = "PIN";

    new maplibregl.Marker({ element: venueEl })
      .setLngLat([event.locationLng, event.locationLat])
      .setPopup(
        new maplibregl.Popup({ offset: 22 }).setHTML(
          `<div style="font-size:12px;"><strong>${event.title}</strong><br/><span style="opacity:0.7">${event.locationName}</span></div>`,
        ),
      )
      .addTo(map);

    mapRef.current = map;
    const markers = markersRef.current;

    return () => {
      if (watchIdRef.current !== null && "geolocation" in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      markers.forEach((m) => m.remove());
      markers.clear();
      map.remove();
      mapRef.current = null;
    };
  }, [event.locationLat, event.locationLng, event.locationName, event.title]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const activeIds = new Set(locations.map((l) => l.userId));
    markersRef.current.forEach((marker, userId) => {
      if (!activeIds.has(userId)) {
        marker.remove();
        markersRef.current.delete(userId);
      }
    });

    for (const loc of locations) {
      if (!loc.isSharing || loc.lat === null || loc.lng === null) continue;
      const existing = markersRef.current.get(loc.userId);
      if (existing) {
        existing.setLngLat([loc.lng, loc.lat]);
      } else {
        const el = document.createElement("div");
        const color = AVATAR_THEMES[loc.avatarTheme]?.hex ?? "#38BDF8";
        el.style.cssText = `display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:${color};border:2.5px solid #38BDF8;box-shadow:0 6px 18px rgba(5,8,18,0.45);color:#111522;font-weight:800;font-size:11px;cursor:pointer;`;
        el.textContent = getInitials(loc.name);

        const popup = new maplibregl.Popup({ offset: 18 }).setHTML(
          `<div style="font-size:12px;"><strong>${loc.name}</strong><br/><span style="color:#38BDF8">Sharing live</span></div>`,
        );

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([loc.lng, loc.lat])
          .setPopup(popup)
          .addTo(map);
        markersRef.current.set(loc.userId, marker);
      }
    }
  }, [locations]);

  async function handleStartRealSharing() {
    if (eventEnded) return;
    setStatusError(null);
    if (!("geolocation" in navigator)) {
      setStatusError("Browser geolocation isn't available here. Use Demo pin to preview.");
      return;
    }

    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await onUpdateLocation(pos.coords.latitude, pos.coords.longitude);
          mapRef.current?.flyTo({
            center: [pos.coords.longitude, pos.coords.latitude],
            zoom: 14.8,
          });
          setDemoModeActive(false);

          if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
          }
          watchIdRef.current = navigator.geolocation.watchPosition(
            (update) => {
              void onUpdateLocation(update.coords.latitude, update.coords.longitude);
            },
            () => {},
            { enableHighAccuracy: false, maximumAge: 10000 },
          );
        } finally {
          setBusy(false);
        }
      },
      () => {
        setBusy(false);
        setStatusError(
          "Location permission denied. Allow it in browser settings or tap Demo pin below.",
        );
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  async function handleDemoPin() {
    if (eventEnded) return;
    setStatusError(null);
    setBusy(true);
    try {
      const lat = event.locationLat + (Math.random() - 0.5) * 0.008;
      const lng = event.locationLng + (Math.random() - 0.5) * 0.008;
      await onUpdateLocation(lat, lng);
      setDemoModeActive(true);
      mapRef.current?.flyTo({ center: [lng, lat], zoom: 14.6 });
    } finally {
      setBusy(false);
    }
  }

  async function handleSimulateArrival() {
    if (eventEnded) return;
    setStatusError(null);
    setBusy(true);
    try {
      // Places demo pin ~45m from meetup location so auto-attendance (<=250m) triggers on the server
      const lat = event.locationLat + 0.00035;
      const lng = event.locationLng + 0.00025;
      await onUpdateLocation(lat, lng);
      setDemoModeActive(true);
      mapRef.current?.flyTo({ center: [lng, lat], zoom: 16 });
    } finally {
      setBusy(false);
    }
  }

  async function handleStop() {
    setBusy(true);
    setStatusError(null);
    try {
      if (watchIdRef.current !== null && "geolocation" in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setDemoModeActive(false);
      await onStopSharing();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 pb-6 pt-3">
      <div className="relative h-[300px] w-full shrink-0 overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-surface shadow-[var(--card-shadow)]">
        <div ref={containerRef} className="h-full w-full" />

        <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full glass-pill px-3 py-1 text-[11px] font-semibold text-ink">
          <MapPin className="h-3 w-3 text-[#FF4D8D]" />
          {event.locationName}
        </div>

        {tileWarning && (
          <div className="absolute bottom-3 left-3 right-3 rounded-2xl glass-panel px-3 py-1.5 text-[10px] text-ink-secondary">
            Map tiles could not be loaded offline; pins remain active at saved coordinates.
          </div>
        )}
      </div>

      <section className="space-y-3 rounded-3xl glass-panel p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <Navigation className={myShare ? "h-4 w-4 text-[#38BDF8]" : "h-4 w-4 text-ink-secondary"} />
              {eventEnded
                ? "Event ended — sharing stopped"
                : myShare
                  ? "Sharing live location"
                  : "Location sharing is off"}
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
              {eventEnded
                ? "Location sharing stopped automatically when this event ended."
                : "Opt-in for this event only. Stores your latest pin with no history."}
            </p>
          </div>

          {!eventEnded && (
            <button
              type="button"
              disabled={busy}
              onClick={() => (myShare ? void handleStop() : void handleStartRealSharing())}
              aria-label={myShare ? "Stop sharing location" : "Share my location"}
              className={cn(
                "relative h-7 w-12 shrink-0 rounded-full p-0.5 transition-colors",
                myShare ? "bg-[#38BDF8]" : "bg-elevated",
              )}
            >
              <span
                className={cn(
                  "block h-6 w-6 rounded-full bg-white shadow transition-transform",
                  myShare ? "translate-x-5" : "translate-x-0",
                )}
              />
            </button>
          )}
        </div>

        {/* Auto-attendance proximity status */}
        <div className="flex items-center justify-between gap-2 rounded-2xl glass-subcard px-3 py-2 text-[11px]">
          <div className="flex items-center gap-2">
            <CheckCircle2
              className={cn(
                "h-4 w-4 shrink-0",
                myMember?.attended ? "text-[#38BDF8]" : "text-ink-muted",
              )}
            />
            <span className={myMember?.attended ? "font-semibold text-ink" : "text-ink-secondary"}>
              {myMember?.attended
                ? "Marked as Attended (within 250m of spot)"
                : myDistance !== null
                  ? `${formatDistance(myDistance)} from spot · Auto-marks within 250m`
                  : "Auto check-in marks you Attended within 250m"}
            </span>
          </div>
          {!eventEnded && !myMember?.attended && (
            <button
              type="button"
              disabled={busy}
              onClick={handleSimulateArrival}
              className="shrink-0 rounded-full border border-[#38BDF8]/35 bg-[#38BDF8]/15 px-2.5 py-1 text-[10px] font-bold text-cyan-ink hover:bg-[#38BDF8]/25 disabled:opacity-50"
            >
              Simulate arrival
            </button>
          )}
        </div>

        {!eventEnded && (
          <>
            {myShare ? (
              <div className="flex gap-2">
                <motion.button
                  type="button"
                  disabled={busy}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleStop}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#FF4D8D] py-2.5 text-xs font-bold text-white shadow-md shadow-[#FF4D8D]/25 disabled:opacity-60"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Stop sharing
                </motion.button>
                {demoModeActive && !myMember?.attended && (
                  <motion.button
                    type="button"
                    disabled={busy}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleSimulateArrival}
                    className="rounded-2xl glass-pill px-3.5 py-2.5 text-xs font-semibold text-cyan-ink hover:border-[#38BDF8]/50"
                  >
                    Arrive
                  </motion.button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <motion.button
                  type="button"
                  disabled={busy}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleStartRealSharing}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-active-bg py-2.5 text-xs font-bold text-active-fg disabled:opacity-60"
                >
                  <LocateFixed className="h-3.5 w-3.5" />
                  {busy ? "Locating..." : "Share location"}
                </motion.button>
                <motion.button
                  type="button"
                  disabled={busy}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleDemoPin}
                  className="flex items-center justify-center gap-1.5 rounded-2xl glass-pill py-2.5 text-xs font-semibold text-ink hover:border-[#38BDF8]/50 disabled:opacity-60"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#38BDF8]" />
                  Use demo pin
                </motion.button>
              </div>
            )}
          </>
        )}

        {statusError && (
          <p className="rounded-xl border border-[#FF4D8D]/40 bg-[#FF4D8D]/15 px-3 py-2 text-[11px] text-pink-ink">
            {statusError}
          </p>
        )}
      </section>

      <section className="space-y-2.5 rounded-3xl glass-panel p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
            Sharing now ({locations.length})
          </h3>
          <span className="inline-flex items-center gap-1 text-[10px] text-ink-secondary">
            <ShieldCheck className="h-3 w-3 text-[#38BDF8]" />
            Members only
          </span>
        </div>

        {locations.length === 0 ? (
          <p className="py-2 text-xs text-ink-secondary">
            No one is sharing right now. Pins appear only when someone opts in.
          </p>
        ) : (
          <ul className="space-y-2">
            {locations.map((loc) => (
              <li
                key={loc.userId}
                className="flex items-center justify-between rounded-2xl glass-subcard px-3 py-2"
              >
                <div className="flex items-center gap-2.5">
                  <Avatar name={loc.name} theme={loc.avatarTheme} size="sm" liveDot />
                  <div>
                    <div className="text-xs font-semibold text-ink">
                      {loc.userId === currentUser.id ? `${loc.name} (you)` : loc.name}
                    </div>
                    <div className="text-[10px] text-ink-secondary">
                      Last seen {formatLastSeen(loc.lastSeenAt, nowMs)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (loc.lat !== null && loc.lng !== null) {
                      mapRef.current?.flyTo({ center: [loc.lng, loc.lat], zoom: 15.2 });
                    }
                  }}
                  className="rounded-full border border-[#38BDF8]/35 bg-[#38BDF8]/15 px-2.5 py-1 text-[10px] font-semibold text-cyan-ink hover:bg-[#38BDF8]/25"
                >
                  Focus
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="pt-1 text-[10px] leading-relaxed text-ink-muted">
          Web pages can&rsquo;t reliably track location once closed or locked, so each pin displays
          its &ldquo;last seen&rdquo; time.
        </p>
      </section>
    </div>
  );
}
