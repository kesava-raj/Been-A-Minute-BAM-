export type GroupRole = "ADMIN" | "MEMBER";

export type EventVisibility = "PRIVATE" | "PUBLIC";

export type AvatarTheme =
  | "coral-violet"
  | "violet-lime"
  | "lime-cyan"
  | "coral-amber"
  | "sky-violet"
  | "rose-coral";

export type EventGradient =
  | "coral-violet"
  | "violet-lime"
  | "amber-coral"
  | "cyan-violet";

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  avatarTheme: AvatarTheme;
  lastHangoutLabel?: string;
  createdAt: string;
}

export interface StoredUser extends PublicUser {
  passwordHash: string;
}

export interface StoredEvent {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  locationName: string;
  locationLat: number;
  locationLng: number;
  gradient: EventGradient;
  category: string;
  visibility: EventVisibility;
  creatorId: string;
  createdAt: string;
}

export interface StoredMembership {
  id: string;
  eventId: string;
  userId: string;
  role: GroupRole;
  joinedAt: string;
  attended?: boolean;
  attendedAt?: string | null;
}

export interface StoredInvite {
  id: string;
  token: string;
  eventId: string;
  createdById: string;
  expiresAt: string;
  maxUses: number | null;
  usesCount: number;
  createdAt: string;
}

export interface StoredMessage {
  id: string;
  eventId: string;
  senderId: string | null;
  isBamBot: boolean;
  content: string;
  actionType?: "suggest-time" | "suggest-place" | "summarize" | null;
  createdAt: string;
}

export interface StoredLocationShare {
  id: string;
  eventId: string;
  userId: string;
  isSharing: boolean;
  lat: number | null;
  lng: number | null;
  lastSeenAt: string;
  updatedAt: string;
}

export interface DatabaseState {
  users: StoredUser[];
  events: StoredEvent[];
  memberships: StoredMembership[];
  invites: StoredInvite[];
  messages: StoredMessage[];
  locationShares: StoredLocationShare[];
}

export interface EventMemberDTO {
  userId: string;
  name: string;
  avatarTheme: AvatarTheme;
  role: GroupRole;
  joinedAt: string;
  isSharingLocation: boolean;
  attended: boolean;
  attendedAt: string | null;
}

export interface MessageDTO {
  id: string;
  eventId: string;
  senderId: string | null;
  senderName: string;
  senderAvatarTheme: AvatarTheme | null;
  isBamBot: boolean;
  content: string;
  actionType?: "suggest-time" | "suggest-place" | "summarize" | null;
  createdAt: string;
}

export interface LocationShareDTO {
  userId: string;
  name: string;
  avatarTheme: AvatarTheme;
  isSharing: boolean;
  lat: number | null;
  lng: number | null;
  lastSeenAt: string;
  updatedAt: string;
}

export interface EventSummaryDTO {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  locationName: string;
  locationLat: number;
  locationLng: number;
  gradient: EventGradient;
  category: string;
  visibility: EventVisibility;
  creatorId: string;
  myRole: GroupRole;
  memberCount: number;
  attendedCount: number;
  activeLocationCount: number;
  isEnded: boolean;
  isLive: boolean;
  members: EventMemberDTO[];
  lastMessagePreview: string | null;
  messageCount: number;
}

export interface EventDetailDTO extends EventSummaryDTO {
  invites: StoredInvite[];
}

export interface PublicEventParticipantDTO {
  userId: string;
  name: string;
  avatarTheme: AvatarTheme;
  attended: boolean;
}

/**
 * Public discovery preview shown ONLY before joining a PUBLIC event.
 * Intentionally omits coordinates (locationLat/locationLng), emails,
 * chat messages, invites, and live location shares.
 */
export interface PublicEventPreviewDTO {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  locationName: string;
  gradient: EventGradient;
  category: string;
  visibility: "PUBLIC";
  hostName: string;
  memberCount: number;
  attendedCount: number;
  participants: PublicEventParticipantDTO[];
  isLive: boolean;
  isEnded: boolean;
}
