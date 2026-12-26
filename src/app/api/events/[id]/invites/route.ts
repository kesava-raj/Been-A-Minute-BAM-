import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createInvite } from "@/lib/store";

type Params = { params: Promise<{ id: string }> };

const inviteSchema = z.object({
  expiresInHours: z.number().min(1).max(168).default(24),
});

export async function POST(req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = inviteSchema.safeParse(body);
    const hours = parsed.success ? parsed.data.expiresInHours : 24;

    const result = await createInvite(id, user.id, hours);
    if (result.status === 404) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    if (result.status === 403) {
      return NextResponse.json({ error: "Forbidden: not a member of this group." }, { status: 403 });
    }
    return NextResponse.json({ invite: result.invite }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create invite." }, { status: 500 });
  }
}
