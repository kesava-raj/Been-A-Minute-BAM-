import { getCurrentUser } from "@/lib/auth";
import {
  getFriendsForUser,
  listEventsForUser,
  listPublicEventsForDiscovery,
} from "@/lib/store";
import { PulseHome } from "@/components/PulseHome";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = (await getCurrentUser())!;

  const [events, publicEvents, friends] = await Promise.all([
    listEventsForUser(user.id),
    listPublicEventsForDiscovery(user.id),
    getFriendsForUser(user.id),
  ]);

  return (
    <PulseHome
      initialUser={user}
      initialEvents={events}
      initialPublicEvents={publicEvents}
      initialFriends={friends}
    />
  );
}
