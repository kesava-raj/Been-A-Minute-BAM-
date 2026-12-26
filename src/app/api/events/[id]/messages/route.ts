import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { emitToEvent } from "@/lib/socket-emitter";
import { addMessageForMember, listMessagesForMember } from "@/lib/store";

type Params = { params: Promise<{ id: string }> };

const messageSchema = z.object({
  content: z.string().trim().min(1, "Type a message first.").max(1000),
});

export async function GET(_req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const result = await listMessagesForMember(id, user.id);
  if (result.status === 404) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  if (result.status === 403) {
    return NextResponse.json({ error: "Forbidden: not a member of this group." }, { status: 403 });
  }
  return NextResponse.json({ messages: result.messages });
}

export async function POST(req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  try {
    const body = await req.json();
    const parsed = messageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid message." },
        { status: 400 },
      );
    }
    const result = await addMessageForMember(id, user.id, parsed.data.content);
    if (result.status === 404) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    if (result.status === 403) {
      return NextResponse.json({ error: "Forbidden: not a member of this group." }, { status: 403 });
    }
    emitToEvent(id, "chat:message", result.message);
    return NextResponse.json({ message: result.message }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not send message." }, { status: 500 });
  }
}
