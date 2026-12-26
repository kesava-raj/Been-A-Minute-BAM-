import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { buildBamDemoReply } from "@/lib/bam-assistant";
import { emitToEvent } from "@/lib/socket-emitter";
import {
  addBamDemoMessage,
  getEventDetailForMember,
  listMessagesForMember,
} from "@/lib/store";

type Params = { params: Promise<{ id: string }> };

const bamSchema = z.object({
  action: z.enum(["suggest-time", "suggest-place", "summarize"]),
});

export async function POST(req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = bamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid @bam action." }, { status: 400 });
    }

    const detail = await getEventDetailForMember(id, user.id);
    if (detail.status === 404) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    if (detail.status === 403) {
      return NextResponse.json({ error: "Forbidden: not a member of this group." }, { status: 403 });
    }

    const msgRes = await listMessagesForMember(id, user.id);
    const messages = msgRes.status === 200 ? msgRes.messages : [];

    // Prewritten demo response — intentionally NO external AI service or API call
    const replyText = buildBamDemoReply(parsed.data.action, detail.event, messages);
    const message = await addBamDemoMessage(id, replyText, parsed.data.action);

    emitToEvent(id, "bam:typing", { isTyping: false });
    emitToEvent(id, "chat:message", message);

    return NextResponse.json({ message, demo: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not run @bam demo assistant." }, { status: 500 });
  }
}
