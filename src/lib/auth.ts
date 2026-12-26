import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionMaxAge,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "./auth-token";
import { DEMO_EMAIL, getUserByEmail, getUserById } from "./store";
import type { PublicUser } from "./types";

/**
 * Pure instant-demo mode: returns the signed-in user if a session cookie exists,
 * otherwise seamlessly defaults to the seeded demo account (Maya Chen) so there is
 * zero login gate on the MVP demo.
 */
export async function getCurrentUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const userId = verifySessionToken(token);
  if (userId) {
    const found = await getUserById(userId);
    if (found) return found;
  }

  const demo = await getUserByEmail(DEMO_EMAIL);
  if (!demo) return null;
  return {
    id: demo.id,
    email: demo.email,
    name: demo.name,
    avatarTheme: demo.avatarTheme,
    lastHangoutLabel: demo.lastHangoutLabel,
    createdAt: demo.createdAt,
  };
}

export function attachSessionCookie(res: NextResponse, userId: string): NextResponse {
  const token = createSessionToken(userId);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false,
    maxAge: getSessionMaxAge(),
  });
  return res;
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
