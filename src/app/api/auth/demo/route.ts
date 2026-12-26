import { NextResponse } from "next/server";
import { attachSessionCookie } from "@/lib/auth";
import { DEMO_EMAIL, getUserByEmail } from "@/lib/store";

function sanitizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  // Never leak database credentials or connection URIs in responses
  return raw
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted-db-url]")
    .replace(/password[=:]\s*\S+/gi, "password=[redacted]")
    .slice(0, 220);
}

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
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code ?? "")
        : "";
    return NextResponse.json(
      {
        error: "Could not start demo session (database connection error).",
        code: code || undefined,
        detail: sanitizeErrorMessage(err),
      },
      { status: 500 },
    );
  }
}
