export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatCountdown(startsAt: string, endsAt: string, nowMs = Date.now()): {
  label: string;
  state: "upcoming" | "live" | "ended";
} {
  const start = new Date(startsAt).getTime();
  const end = new Date(endsAt).getTime();

  if (nowMs >= end) {
    return { label: "Ended", state: "ended" };
  }
  if (nowMs >= start) {
    const minsLeft = Math.max(1, Math.round((end - nowMs) / 60000));
    if (minsLeft < 60) {
      return { label: `Live · ${minsLeft}m left`, state: "live" };
    }
    const hrsLeft = Math.floor(minsLeft / 60);
    const remMins = minsLeft % 60;
    return { label: `Live · ${hrsLeft}h ${remMins}m left`, state: "live" };
  }

  const diffSec = Math.max(0, Math.floor((start - nowMs) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;

  if (days > 0) {
    return { label: `In ${days}d ${hours}h`, state: "upcoming" };
  }
  if (hours > 0) {
    return { label: `In ${hours}h ${mins}m`, state: "upcoming" };
  }
  if (mins > 0) {
    return { label: `In ${mins}m ${secs}s`, state: "upcoming" };
  }
  return { label: `In ${secs}s`, state: "upcoming" };
}

export function formatEventTime(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export function formatClockTime(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export function formatLastSeen(iso: string, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (diffSec < 15) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function formatExpiryRemaining(expiresAt: string, nowMs = Date.now()): string {
  const diffMs = new Date(expiresAt).getTime() - nowMs;
  if (diffMs <= 0) return "Expired";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `Expires in ${Math.max(1, mins)}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 48) return `Expires in ${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `Expires in ${days}d`;
}

/**
 * Distance in meters between two WGS84 coordinates (Haversine formula).
 */
export function distanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}
