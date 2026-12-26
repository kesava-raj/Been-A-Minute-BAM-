import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import {
  getEventDetailForMember,
  getPublicEventPreviewById,
  listLocationsForMember,
  listMessagesForMember,
} from "@/lib/store";
import { EventWorkspace } from "@/components/EventWorkspace";
import { MobileShell } from "@/components/MobileShell";
import { PublicEventGate } from "@/components/PublicEventGate";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function EventPage({ params }: Props) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/");
  }

  const { id } = await params;
  const detail = await getEventDetailForMember(id, user.id);

  // Non-member visiting a PUBLIC event gets metadata-only preview (NO map, NO chat, NO coordinates)
  if (detail.status === 403) {
    const publicPreview = await getPublicEventPreviewById(id);
    if (publicPreview.status === 200) {
      return <PublicEventGate preview={publicPreview.preview} />;
    }
  }

  if (detail.status === 404 || detail.status === 403) {
    return (
      <MobileShell className="items-center justify-center px-6 text-center">
        <div className="space-y-4 rounded-3xl glass-panel p-6">
          <Lock className="mx-auto h-10 w-10 text-[#FF4D8D]" />
          <h1 className="font-display text-xl font-extrabold text-ink">
            {detail.status === 404 ? "Event not found" : "Private event · Members only"}
          </h1>
          <p className="text-xs leading-relaxed text-ink-secondary">
            {detail.status === 404
              ? "This plan may have been deleted."
              : "You need an invite link to view this private event, its map, and its group chat."}
          </p>
          <Link
            href="/"
            className="inline-block rounded-full bg-active-bg px-5 py-2.5 text-xs font-bold text-active-fg"
          >
            Back to Pulse
          </Link>
        </div>
      </MobileShell>
    );
  }

  const messagesRes = await listMessagesForMember(id, user.id);
  const isArchived = detail.event.isEnded;
  const locationsRes = isArchived ? null : await listLocationsForMember(id, user.id);

  return (
    <EventWorkspace
      currentUser={user}
      initialEvent={detail.event}
      initialMessages={messagesRes.status === 200 ? messagesRes.messages : []}
      initialLocations={locationsRes && locationsRes.status === 200 ? locationsRes.locations : []}
      initialEventEnded={
        isArchived || (locationsRes && locationsRes.status === 200 ? locationsRes.eventEnded : false)
      }
    />
  );
}
