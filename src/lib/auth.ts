import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionMaxAge,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "./auth-token";
import { getUserById } from "./store";
import type { PublicUser } from "./types";

export async function getCurrentUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const userId = verifySessionToken(token);
  if (!userId) return null;
  return await getUserById(userId);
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
