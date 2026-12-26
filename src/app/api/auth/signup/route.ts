import { NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie } from "@/lib/auth";
import { AVATAR_THEME_KEYS } from "@/lib/avatars";
import { createUser } from "@/lib/store";

const signupSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(40),
  avatarTheme: z.enum(AVATAR_THEME_KEYS as [string, ...string[]]).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid sign-up details." },
        { status: 400 },
      );
    }

    const user = await createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      name: parsed.data.name,
      avatarTheme: (parsed.data.avatarTheme ?? "coral-violet") as
        | "coral-violet"
        | "violet-lime"
        | "lime-cyan"
        | "coral-amber"
        | "sky-violet"
        | "rose-coral",
    });

    const res = NextResponse.json({ user }, { status: 201 });
    return attachSessionCookie(res, user.id);
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Could not create account." }, { status: 500 });
  }
}
