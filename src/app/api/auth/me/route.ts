import { NextResponse } from "next/server";
import { z } from "zod";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";
import { AVATAR_THEME_KEYS } from "@/lib/avatars";
import { deleteUserAndData, updateUserProfile } from "@/lib/store";
import type { AvatarTheme } from "@/lib/types";

const updateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(40),
  avatarTheme: z.enum(AVATAR_THEME_KEYS as [string, ...string[]]),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile data." },
        { status: 400 },
      );
    }
    const updated = await updateUserProfile(user.id, {
      name: parsed.data.name,
      avatarTheme: parsed.data.avatarTheme as AvatarTheme,
    });
    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "Could not update profile." }, { status: 500 });
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await deleteUserAndData(user.id);
  const res = NextResponse.json({ ok: true });
  return clearSessionCookie(res);
}
