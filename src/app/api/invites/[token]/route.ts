import { NextResponse } from "next/server";
import { getInvitePreview } from "@/lib/store";

type Params = { params: Promise<{ token: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { token } = await params;
  const result = await getInvitePreview(token);
  if (result.status === 404) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }
  if (result.status === 410) {
    return NextResponse.json({ error: result.error }, { status: 410 });
  }
  return NextResponse.json({ preview: result.preview });
}
