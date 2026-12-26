import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export interface PlaceSuggestion {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  source: "google" | "osm";
}

interface GooglePlaceResult {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
}

interface NominatimResult {
  place_id?: number | string;
  name?: string;
  display_name?: string;
  lat?: string;
  lon?: string;
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("q") ?? "").trim();

  if (query.length < 2) {
    return NextResponse.json({ places: [], provider: process.env.GOOGLE_MAPS_API_KEY ? "google" : "osm" });
  }

  const googleKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

  // 1. Prefer Google Places API (New) Text Search when GOOGLE_MAPS_API_KEY is configured
  if (googleKey) {
    try {
      const gRes = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": googleKey,
          "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location",
        },
        body: JSON.stringify({
          textQuery: query,
          maxResultCount: 5,
        }),
      });

      if (gRes.ok) {
        const data = (await gRes.json()) as { places?: GooglePlaceResult[] };
        const places: PlaceSuggestion[] = (data.places ?? [])
          .filter(
            (p) =>
              typeof p.location?.latitude === "number" &&
              typeof p.location?.longitude === "number",
          )
          .map((p, idx) => ({
            id: p.id ?? `g_${idx}`,
            name: p.displayName?.text ?? query,
            address: p.formattedAddress ?? "",
            lat: p.location!.latitude!,
            lng: p.location!.longitude!,
            source: "google",
          }));

        return NextResponse.json({ places, provider: "google" });
      }
    } catch {
      // Fall through gracefully to OSM fallback
    }
  }

  // 2. Fallback: OpenStreetMap Nominatim so live place search + coordinates work out of the box
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "5");

    const osmRes = await fetch(url.toString(), {
      headers: {
        "User-Agent": "BeenAMinute-BAM-Demo/1.0 (https://localhost:3000)",
        "Accept-Language": "en",
      },
    });

    if (!osmRes.ok) {
      return NextResponse.json({ places: [], provider: "osm" });
    }

    const raw = (await osmRes.json()) as NominatimResult[];
    const places = raw
      .map((item, idx): PlaceSuggestion | null => {
        const lat = Number.parseFloat(item.lat ?? "");
        const lng = Number.parseFloat(item.lon ?? "");
        if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
        const display = item.display_name ?? query;
        const shortName = item.name?.trim() || display.split(",")[0]?.trim() || query;
        return {
          id: String(item.place_id ?? `osm_${idx}`),
          name: shortName,
          address: display,
          lat,
          lng,
          source: "osm",
        };
      })
      .filter((p): p is PlaceSuggestion => p !== null);

    return NextResponse.json({ places, provider: "osm" });
  } catch {
    return NextResponse.json({ places: [], provider: "osm" });
  }
}
