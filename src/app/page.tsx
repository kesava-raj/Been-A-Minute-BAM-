import { getCurrentUser } from "@/lib/auth";
import {
  DEMO_EMAIL,
  getFriendsForUser,
  getUserByEmail,
  listEventsForUser,
  listPublicEventsForDiscovery,
} from "@/lib/store";
import type { EventSummaryDTO, PublicEventPreviewDTO, PublicUser } from "@/lib/types";
import { PulseHome } from "@/components/PulseHome";
import { MobileShell } from "@/components/MobileShell";

export const dynamic = "force-dynamic";

type LoadResult =
  | {
      status: "ok";
      user: PublicUser;
      events: EventSummaryDTO[];
      publicEvents: PublicEventPreviewDTO[];
      friends: PublicUser[];
      needsDemoCookie: boolean;
    }
  | { status: "missing-demo" }
  | { status: "error"; detail: string };

async function loadHomeData(): Promise<LoadResult> {
  try {
    let user = await getCurrentUser();
    let needsDemoCookie = false;

    if (!user) {
      const demo = await getUserByEmail(DEMO_EMAIL);
      if (!demo) return { status: "missing-demo" };
      user = {
        id: demo.id,
        email: demo.email,
        name: demo.name,
        avatarTheme: demo.avatarTheme,
        lastHangoutLabel: demo.lastHangoutLabel,
        createdAt: demo.createdAt,
      };
      needsDemoCookie = true;
    }

    const [events, publicEvents, friends] = await Promise.all([
      listEventsForUser(user.id),
      listPublicEventsForDiscovery(user.id),
      getFriendsForUser(user.id),
    ]);

    return { status: "ok", user, events, publicEvents, friends, needsDemoCookie };
  } catch (err) {
    console.error("[HomePage] failed:", err);
    const raw = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    const detail = raw
      .replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted-db-url]")
      .replace(/password[=:]\s*\S+/gi, "password=[redacted]")
      .slice(0, 260);
    return { status: "error", detail };
  }
}

export default async function HomePage() {
  const result = await loadHomeData();

  if (result.status === "missing-demo") {
    return (
      <MobileShell className="items-center justify-center px-6 text-center">
        <div className="space-y-3 rounded-3xl glass-panel p-6">
          <h1 className="font-display text-xl font-bold text-ink">Demo account missing</h1>
          <p className="text-xs text-ink-secondary">
            Run <code className="text-cyan-ink">npm run db:seed</code> against your database to load
            the sample demo data.
          </p>
        </div>
      </MobileShell>
    );
  }

  if (result.status === "error") {
    return (
      <MobileShell className="items-center justify-center px-6 text-center">
        <div className="space-y-3 rounded-3xl glass-panel p-6">
          <h1 className="font-display text-xl font-bold text-ink">Database connection issue</h1>
          <p className="text-xs leading-relaxed text-ink-secondary">
            Check <code className="text-cyan-ink">DATABASE_URL</code> in Vercel Environment
            Variables and redeploy.
          </p>
          <p className="rounded-xl glass-subcard p-2.5 font-mono text-[10px] text-pink-ink break-all">
            {result.detail}
          </p>
        </div>
      </MobileShell>
    );
  }

  return (
    <PulseHome
      initialUser={result.user}
      initialEvents={result.events}
      initialPublicEvents={result.publicEvents}
      initialFriends={result.friends}
      autoInitDemoCookie={result.needsDemoCookie}
    />
  );
}
