import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { emitToEvent } from "@/lib/socket-emitter";
import { listLocationsForMember, upsertLocationShare } from "@/lib/store";

type Params = { params: Promise<{ id: string }> };

const locationSchema = z.object({
  isSharing: z.boolean(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

export async function GET(_req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const result = await listLocationsForMember(id, user.id);
  if (result.status === 404) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  if (result.status === 403) {
    return NextResponse.json({ error: "Forbidden: not a member of this group." }, { status: 403 });
  }
  return NextResponse.json({
    locations: result.locations,
    eventEnded: result.eventEnded,
    mySharing: result.mySharing,
  });
}

export async function POST(req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = locationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid location payload." }, { status: 400 });
    }
    const result = await upsertLocationShare(id, user.id, parsed.data);
    if (result.status === 404) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    if (result.status === 403) {
      return NextResponse.json({ error: "Forbidden: not a member of this group." }, { status: 403 });
    }
    if (result.status === 400) {
      return NextResponse.json({ error: "Coordinates required to share location." }, { status: 400 });
    }
    if (result.eventEnded || !parsed.data.isSharing) {
      emitToEvent(id, "location:stopped", { userId: user.id, eventEnded: result.eventEnded });
    } else if (result.location) {
      emitToEvent(id, "location:updated", result.location);
      if (result.newlyAttended) {
        emitToEvent(id, "member:attended", {
          userId: user.id,
          name: user.name,
          attendedAt: result.attendedAt,
        });
      }
    }
    return NextResponse.json({
      location: result.location,
      eventEnded: result.eventEnded,
      distanceMeters: result.distanceMeters,
      attended: result.attended,
      attendedAt: result.attendedAt,
      newlyAttended: result.newlyAttended,
    });
  } catch {
    return NextResponse.json({ error: "Could not update location." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const result = await upsertLocationShare(id, user.id, { isSharing: false });
  if (result.status === 404) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  if (result.status === 403) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  emitToEvent(id, "location:stopped", { userId: user.id });
  return NextResponse.json({ ok: true });
}
