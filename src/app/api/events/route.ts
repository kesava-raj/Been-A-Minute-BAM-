import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import {
  createEvent,
  getFriendsForUser,
  listEventsForUser,
  listPublicEventsForDiscovery,
} from "@/lib/store";
import type { EventGradient, EventVisibility } from "@/lib/types";

const createEventSchema = z.object({
  title: z.string().trim().min(2, "Add an event title.").max(60),
  description: z.string().trim().max(280).optional(),
  startsAt: z.string().datetime({ offset: true }).or(z.string().min(10)),
  endsAt: z.string().datetime({ offset: true }).or(z.string().min(10)),
  locationName: z.string().trim().min(2, "Add a place name.").max(80),
  locationLat: z.number().min(-90).max(90).optional(),
  locationLng: z.number().min(-180).max(180).optional(),
  gradient: z.enum(["coral-violet", "violet-lime", "amber-coral", "cyan-violet"]).optional(),
  category: z.string().trim().max(24).optional(),
  visibility: z.enum(["PRIVATE", "PUBLIC"]).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const events = await listEventsForUser(user.id);
  const publicEvents = await listPublicEventsForDiscovery(user.id);
  const friends = await getFriendsForUser(user.id);
  return NextResponse.json({ events, publicEvents, friends });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid event details." },
        { status: 400 },
      );
    }

    const startMs = new Date(parsed.data.startsAt).getTime();
    const endMs = new Date(parsed.data.endsAt).getTime();
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
      return NextResponse.json({ error: "Choose valid start and end times." }, { status: 400 });
    }
    if (endMs <= startMs) {
      return NextResponse.json(
        { error: "End time must be after the start time." },
        { status: 400 },
      );
    }

    const event = await createEvent(user.id, {
      title: parsed.data.title,
      description: parsed.data.description,
      startsAt: new Date(startMs).toISOString(),
      endsAt: new Date(endMs).toISOString(),
      locationName: parsed.data.locationName,
      locationLat: parsed.data.locationLat,
      locationLng: parsed.data.locationLng,
      gradient: (parsed.data.gradient ?? "coral-violet") as EventGradient,
      category: parsed.data.category,
      visibility: (parsed.data.visibility ?? "PRIVATE") as EventVisibility,
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create event." }, { status: 500 });
  }
}
