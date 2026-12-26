import { NextResponse } from "next/server";
import { attachSessionCookie } from "@/lib/auth";
import { DEMO_EMAIL, getUserByEmail } from "@/lib/store";

export async function POST() {
  try {
    const user = await getUserByEmail(DEMO_EMAIL);
    if (!user) {
      return NextResponse.json(
        { error: "Demo account not found in database. Run prisma db seed." },
        { status: 404 },
      );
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
  } catch (err) {
    console.error("[POST /api/auth/demo] failed:", err);
    const msg = err instanceof Error ? err.message : "Database error";
    return NextResponse.json(
      {
        error: msg.includes("DATABASE_URL")
          ? "DATABASE_URL is not configured in Vercel Environment Variables."
          : "Could not start demo session (database connection error).",
      },
      { status: 500 },
    );
  }
}
