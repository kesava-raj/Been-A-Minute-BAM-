import { NextResponse } from "next/server";
import { getInvitePreview } from "@/lib/store";

type Params = { params: Promise<{ token: string }> };

export async function GET(_req: Request, { params }: Params) {
  try {
    const { token } = await params;
    const result = await getInvitePreview(token);
    if (result.status === 404) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }
    if (result.status === 410) {
      return NextResponse.json({ error: result.error }, { status: 410 });
    }
    return NextResponse.json({ preview: result.preview });
  } catch (err) {
    console.error("[GET /api/invites/[token]] failed:", err);
    return NextResponse.json({ error: "Database connection error." }, { status: 500 });
  }
}
