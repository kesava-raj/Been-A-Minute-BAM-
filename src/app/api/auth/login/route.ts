import { NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie } from "@/lib/auth";
import { verifyCredentials } from "@/lib/store";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid login details." },
        { status: 400 },
      );
    }

    const user = await verifyCredentials(parsed.data.email, parsed.data.password);
    if (!user) {
      return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
    }

    const res = NextResponse.json({ user }, { status: 200 });
    return attachSessionCookie(res, user.id);
  } catch {
    return NextResponse.json({ error: "Could not log in." }, { status: 500 });
  }
}
