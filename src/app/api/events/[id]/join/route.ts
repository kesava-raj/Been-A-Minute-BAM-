import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { joinPublicEvent } from "@/lib/store";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const result = await joinPublicEvent(id, user.id);
  if (result.status === 404) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  if (result.status === 403) {
    return NextResponse.json(
      { error: "This event is private. You need an invite link to join." },
      { status: 403 },
    );
  }
  return NextResponse.json({ eventId: result.eventId, alreadyMember: result.alreadyMember });
}
