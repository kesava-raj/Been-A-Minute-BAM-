import { getCurrentUser } from "@/lib/auth";
import { getInvitePreview } from "@/lib/store";
import { InviteJoinView } from "@/components/InviteJoinView";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }> };

export default async function InvitePage({ params }: Props) {
  const { token } = await params;
  const user = await getCurrentUser();
  const result = await getInvitePreview(token);

  if (result.status !== 200 || !result.preview) {
    return <InviteJoinView currentUser={user} error={result.error} />;
  }

  return <InviteJoinView currentUser={user} preview={result.preview} />;
}
