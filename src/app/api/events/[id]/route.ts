import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import {
  deleteEventForAdmin,
  getEventDetailForMember,
  updateEventVisibilityForAdmin,
} from "@/lib/store";

type Params = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  visibility: z.enum(["PRIVATE", "PUBLIC"]),
});

export async function GET(_req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const result = await getEventDetailForMember(id, user.id);
  if (result.status === 404) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  if (result.status === 403) {
    return NextResponse.json({ error: "Forbidden: not a member of this group." }, { status: 403 });
  }
  return NextResponse.json({ event: result.event });
}

export async function PATCH(req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid visibility setting." }, { status: 400 });
    }
    const result = await updateEventVisibilityForAdmin(id, user.id, parsed.data.visibility);
    if (result.status === 404) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    if (result.status === 403) {
      return NextResponse.json(
        { error: "Only the group admin can change event visibility." },
        { status: 403 },
      );
    }
    return NextResponse.json({ visibility: result.visibility });
  } catch {
    return NextResponse.json({ error: "Could not update event visibility." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const result = await deleteEventForAdmin(id, user.id);
  if (result.status === 404) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  if (result.status === 403) {
    return NextResponse.json({ error: "Only the group admin can delete this event." }, { status: 403 });
  }
  return NextResponse.json({ ok: true });
}
