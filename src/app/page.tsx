import { getCurrentUser } from "@/lib/auth";
import {
  getFriendsForUser,
  listEventsForUser,
  listPublicEventsForDiscovery,
} from "@/lib/store";
import { AuthScreen } from "@/components/AuthScreen";
import { PulseHome } from "@/components/PulseHome";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) {
    return <AuthScreen />;
  }

  const events = await listEventsForUser(user.id);
  const publicEvents = await listPublicEventsForDiscovery(user.id);
  const friends = await getFriendsForUser(user.id);

  return (
    <PulseHome
      initialUser={user}
      initialEvents={events}
      initialPublicEvents={publicEvents}
      initialFriends={friends}
    />
  );
}
