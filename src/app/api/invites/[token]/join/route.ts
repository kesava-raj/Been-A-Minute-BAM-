import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { joinEventByInvite } from "@/lib/store";

type Params = { params: Promise<{ token: string }> };

export async function POST(_req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in or create an account to join." }, { status: 401 });
  }
  const { token } = await params;
  const result = await joinEventByInvite(token, user.id);
  if (result.status === 404) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }
  if (result.status === 410) {
    return NextResponse.json({ error: result.error }, { status: 410 });
  }
  return NextResponse.json({ eventId: result.eventId, alreadyMember: result.alreadyMember });
}
