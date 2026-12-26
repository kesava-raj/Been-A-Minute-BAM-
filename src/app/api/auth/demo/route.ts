import { NextResponse } from "next/server";
import { attachSessionCookie } from "@/lib/auth";
import { DEMO_EMAIL, getUserByEmail } from "@/lib/store";

export async function POST() {
  const user = await getUserByEmail(DEMO_EMAIL);
  if (!user) {
    return NextResponse.json({ error: "Demo account not available." }, { status: 404 });
  }
  const publicUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarTheme: user.avatarTheme,
    lastHangoutLabel: user.lastHangoutLabel,
    createdAt: user.createdAt,
  };
  const res = NextResponse.json({ user: publicUser }, { status: 200 });
  return attachSessionCookie(res, user.id);
}
