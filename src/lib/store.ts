import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { distanceMeters } from "./utils";
import type {
  AvatarTheme,
  EventDetailDTO,
  EventGradient,
  EventMemberDTO,
  EventSummaryDTO,
  EventVisibility,
  LocationShareDTO,
  MessageDTO,
  PublicEventParticipantDTO,
  PublicEventPreviewDTO,
  PublicUser,
  StoredInvite,
} from "./types";

export const DEMO_EMAIL = "maya@bam.demo";
export const DEMO_PASSWORD = "demo-password-123";
export const ATTENDANCE_RADIUS_METERS = 250;

function toPublicUser(u: {
  id: string;
  email: string;
  name: string;
  avatarTheme: string;
  lastHangoutLabel: string | null;
  createdAt: Date;
}): PublicUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    avatarTheme: u.avatarTheme as AvatarTheme,
    lastHangoutLabel: u.lastHangoutLabel ?? undefined,
    createdAt: u.createdAt.toISOString(),
  };
}

function toStoredInvite(inv: {
  id: string;
  token: string;
  eventId: string;
  createdById: string;
  expiresAt: Date;
  maxUses: number | null;
  usesCount: number;
  createdAt: Date;
}): StoredInvite {
  return {
    id: inv.id,
    token: inv.token,
    eventId: inv.eventId,
    createdById: inv.createdById,
    expiresAt: inv.expiresAt.toISOString(),
    maxUses: inv.maxUses,
    usesCount: inv.usesCount,
    createdAt: inv.createdAt.toISOString(),
  };
}

export async function getUserById(userId: string): Promise<PublicUser | null> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  return user ? toPublicUser(user) : null;
}

export async function getUserByEmail(email: string) {
  const normalized = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: normalized } });
  if (!user) return null;
  return {
    ...toPublicUser(user),
    passwordHash: user.passwordHash,
  };
}

export async function createUser(input: {
  email: string;
  password: string;
  name: string;
  avatarTheme: AvatarTheme;
}): Promise<PublicUser> {
  const normalized = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalized } });
  if (existing) {
    throw new Error("EMAIL_EXISTS");
  }
  const created = await prisma.user.create({
    data: {
      email: normalized,
      passwordHash: bcrypt.hashSync(input.password, 10),
      name: input.name.trim(),
      avatarTheme: input.avatarTheme,
      lastHangoutLabel: "New on BAM",
    },
  });
  return toPublicUser(created);
}

export async function verifyCredentials(
  email: string,
  password: string,
): Promise<PublicUser | null> {
  const user = await getUserByEmail(email);
  if (!user) return null;
  const ok = bcrypt.compareSync(password, user.passwordHash);
  if (!ok) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarTheme: user.avatarTheme,
    lastHangoutLabel: user.lastHangoutLabel,
    createdAt: user.createdAt,
  };
}

export async function updateUserProfile(
  userId: string,
  input: { name: string; avatarTheme: AvatarTheme },
): Promise<PublicUser | null> {
  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        name: input.name.trim(),
        avatarTheme: input.avatarTheme,
      },
    });
    return toPublicUser(updated);
  } catch {
    return null;
  }
}

export async function deleteUserAndData(userId: string): Promise<boolean> {
  const exists = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!exists) return false;
  await prisma.user.delete({ where: { id: userId } });
  return true;
}

export async function isMemberOfEvent(eventId: string, userId: string): Promise<boolean> {
  const row = await prisma.groupMember.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { id: true },
  });
  return Boolean(row);
}

export async function getFriendsForUser(userId: string): Promise<PublicUser[]> {
  const myMemberships = await prisma.groupMember.findMany({
    where: { userId },
    select: { eventId: true },
  });
  const eventIds = myMemberships.map((m) => m.eventId);
  if (eventIds.length === 0) return [];

  const coMembers = await prisma.groupMember.findMany({
    where: {
      eventId: { in: eventIds },
      userId: { not: userId },
    },
    include: { user: true },
    distinct: ["userId"],
  });

  return coMembers.map((cm) => toPublicUser(cm.user));
}

type FullEventRow = Awaited<ReturnType<typeof loadFullEvent>>;

async function loadFullEvent(eventId: string) {
  return prisma.event.findUnique({
    where: { id: eventId },
    include: {
      members: { include: { user: true } },
      locationShares: true,
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      invites: { orderBy: { createdAt: "desc" } },
      _count: { select: { messages: true } },
    },
  });
}

function buildEventSummaryFromRow(
  event: NonNullable<FullEventRow>,
  viewerId: string,
): EventSummaryDTO {
  const nowMs = Date.now();
  const startsAtMs = event.startsAt.getTime();
  const endsAtMs = event.endsAt.getTime();
  const isEnded = nowMs >= endsAtMs;

  const activeSharers = new Set(
    isEnded
      ? []
      : event.locationShares
          .filter((l) => l.isSharing && l.lat !== null && l.lng !== null)
          .map((l) => l.userId),
  );

  const members: EventMemberDTO[] = event.members.map((m) => ({
    userId: m.user.id,
    name: m.user.name,
    avatarTheme: m.user.avatarTheme as AvatarTheme,
    role: m.role,
    joinedAt: m.joinedAt.toISOString(),
    isSharingLocation: activeSharers.has(m.userId),
    attended: m.attended,
    attendedAt: m.attendedAt ? m.attendedAt.toISOString() : null,
  }));

  const myMembership = event.members.find((m) => m.userId === viewerId);
  const lastMsg = event.messages[0];

  return {
    id: event.id,
    title: event.title,
    description: event.description,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    locationName: event.locationName,
    locationLat: event.locationLat,
    locationLng: event.locationLng,
    gradient: event.gradient as EventGradient,
    category: event.category,
    visibility: event.visibility,
    creatorId: event.creatorId,
    myRole: myMembership?.role ?? "MEMBER",
    memberCount: members.length,
    attendedCount: members.filter((m) => m.attended).length,
    activeLocationCount: isEnded ? 0 : activeSharers.size,
    isEnded,
    isLive: nowMs >= startsAtMs && !isEnded,
    members,
    lastMessagePreview: lastMsg ? lastMsg.content : null,
    messageCount: event._count.messages,
  };
}

export async function listEventsForUser(userId: string): Promise<EventSummaryDTO[]> {
  const rows = await prisma.event.findMany({
    where: { members: { some: { userId } } },
    include: {
      members: { include: { user: true } },
      locationShares: true,
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      invites: { orderBy: { createdAt: "desc" } },
      _count: { select: { messages: true } },
    },
    orderBy: { startsAt: "asc" },
  });

  const now = Date.now();
  rows.sort((a, b) => {
    const aEnded = a.endsAt.getTime() <= now;
    const bEnded = b.endsAt.getTime() <= now;
    if (aEnded !== bEnded) return aEnded ? 1 : -1;
    return a.startsAt.getTime() - b.startsAt.getTime();
  });

  return rows.map((r) => buildEventSummaryFromRow(r, userId));
}

export async function getEventDetailForMember(
  eventId: string,
  userId: string,
): Promise<{ status: 200; event: EventDetailDTO } | { status: 403 } | { status: 404 }> {
  const row = await loadFullEvent(eventId);
  if (!row) return { status: 404 };
  if (!row.members.some((m) => m.userId === userId)) return { status: 403 };

  const summary = buildEventSummaryFromRow(row, userId);
  return {
    status: 200,
    event: {
      ...summary,
      invites: row.invites.map(toStoredInvite),
    },
  };
}

export async function createEvent(
  creatorId: string,
  input: {
    title: string;
    description?: string;
    startsAt: string;
    endsAt: string;
    locationName: string;
    locationLat?: number;
    locationLng?: number;
    gradient?: EventGradient;
    category?: string;
    visibility?: EventVisibility;
  },
): Promise<EventDetailDTO> {
  const created = await prisma.event.create({
    data: {
      title: input.title.trim(),
      description: (input.description ?? "").trim(),
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
      locationName: input.locationName.trim(),
      locationLat: input.locationLat ?? 12.9716,
      locationLng: input.locationLng ?? 77.5946,
      gradient: input.gradient ?? "coral-violet",
      category: (input.category ?? "Hangout").trim() || "Hangout",
      visibility: input.visibility ?? "PRIVATE",
      creatorId,
      members: {
        create: {
          userId: creatorId,
          role: "ADMIN",
        },
      },
      messages: {
        create: {
          isBamBot: true,
          content: `Plan created for ${input.title.trim()}! Share an invite link from the Plan tab, or tap the @bam orb whenever you need ideas.`,
          actionType: "summarize",
        },
      },
    },
    include: {
      members: { include: { user: true } },
      locationShares: true,
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      invites: { orderBy: { createdAt: "desc" } },
      _count: { select: { messages: true } },
    },
  });

  const summary = buildEventSummaryFromRow(created, creatorId);
  return { ...summary, invites: [] };
}

function buildPublicPreviewFromRow(event: {
  id: string;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  locationName: string;
  gradient: string;
  category: string;
  creator: { name: string };
  members: Array<{ attended: boolean; user: { id: string; name: string; avatarTheme: string } }>;
}): PublicEventPreviewDTO {
  const nowMs = Date.now();
  const startMs = event.startsAt.getTime();
  const endMs = event.endsAt.getTime();

  const participants: PublicEventParticipantDTO[] = event.members.map((m) => ({
    userId: m.user.id,
    name: m.user.name,
    avatarTheme: m.user.avatarTheme as AvatarTheme,
    attended: m.attended,
  }));

  // Strictly omit lat/lng, emails, chat messages, invites, and live locationShares!
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    locationName: event.locationName,
    gradient: event.gradient as EventGradient,
    category: event.category,
    visibility: "PUBLIC",
    hostName: event.creator.name,
    memberCount: participants.length,
    attendedCount: participants.filter((p) => p.attended).length,
    participants,
    isLive: nowMs >= startMs && nowMs < endMs,
    isEnded: nowMs >= endMs,
  };
}

export async function listPublicEventsForDiscovery(
  userId: string,
): Promise<PublicEventPreviewDTO[]> {
  const rows = await prisma.event.findMany({
    where: {
      visibility: "PUBLIC",
      members: { none: { userId } },
    },
    include: {
      creator: { select: { name: true } },
      members: {
        select: {
          attended: true,
          user: { select: { id: true, name: true, avatarTheme: true } },
        },
      },
    },
    orderBy: { startsAt: "asc" },
  });

  return rows.map(buildPublicPreviewFromRow);
}

export async function getPublicEventPreviewById(
  eventId: string,
): Promise<{ status: 200; preview: PublicEventPreviewDTO } | { status: 403 } | { status: 404 }> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      creator: { select: { name: true } },
      members: {
        select: {
          attended: true,
          user: { select: { id: true, name: true, avatarTheme: true } },
        },
      },
    },
  });
  if (!event) return { status: 404 };
  if (event.visibility !== "PUBLIC") return { status: 403 };
  return { status: 200, preview: buildPublicPreviewFromRow(event) };
}

export async function joinPublicEvent(
  eventId: string,
  userId: string,
): Promise<
  { status: 200; eventId: string; alreadyMember: boolean } | { status: 403 } | { status: 404 }
> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, visibility: true },
  });
  if (!event) return { status: 404 };
  if (event.visibility !== "PUBLIC") return { status: 403 };

  const existing = await prisma.groupMember.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { id: true },
  });
  if (!existing) {
    await prisma.groupMember.create({
      data: { eventId, userId, role: "MEMBER" },
    });
  }
  return { status: 200, eventId, alreadyMember: Boolean(existing) };
}

export async function updateEventVisibilityForAdmin(
  eventId: string,
  userId: string,
  visibility: EventVisibility,
): Promise<{ status: 200; visibility: EventVisibility } | { status: 403 } | { status: 404 }> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true },
  });
  if (!event) return { status: 404 };
  const membership = await prisma.groupMember.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { role: true },
  });
  if (!membership || membership.role !== "ADMIN") return { status: 403 };

  await prisma.event.update({
    where: { id: eventId },
    data: { visibility },
  });
  return { status: 200, visibility };
}

export async function deleteEventForAdmin(
  eventId: string,
  userId: string,
): Promise<{ status: 200 } | { status: 403 } | { status: 404 }> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true },
  });
  if (!event) return { status: 404 };
  const membership = await prisma.groupMember.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { role: true },
  });
  if (!membership || membership.role !== "ADMIN") return { status: 403 };

  await prisma.event.delete({ where: { id: eventId } });
  return { status: 200 };
}

export async function leaveEvent(
  eventId: string,
  userId: string,
): Promise<{ status: 200 } | { status: 400 } | { status: 403 } | { status: 404 }> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true },
  });
  if (!event) return { status: 404 };
  const membership = await prisma.groupMember.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { role: true },
  });
  if (!membership) return { status: 403 };
  if (membership.role === "ADMIN") return { status: 400 };

  await prisma.$transaction([
    prisma.locationShare.deleteMany({ where: { eventId, userId } }),
    prisma.groupMember.delete({ where: { eventId_userId: { eventId, userId } } }),
  ]);
  return { status: 200 };
}

export async function createInvite(
  eventId: string,
  userId: string,
  expiresInHours: number,
  maxUses: number | null = null,
): Promise<{ status: 201; invite: StoredInvite } | { status: 403 } | { status: 404 }> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true },
  });
  if (!event) return { status: 404 };
  if (!(await isMemberOfEvent(eventId, userId))) return { status: 403 };

  const invite = await prisma.invite.create({
    data: {
      token: crypto.randomBytes(9).toString("base64url"),
      eventId,
      createdById: userId,
      expiresAt: new Date(Date.now() + expiresInHours * 60 * 60 * 1000),
      maxUses,
    },
  });
  return { status: 201, invite: toStoredInvite(invite) };
}

export async function getInvitePreview(token: string): Promise<{
  status: 200 | 404 | 410;
  preview?: {
    token: string;
    eventId: string;
    title: string;
    startsAt: string;
    endsAt: string;
    locationName: string;
    gradient: EventGradient;
    hostName: string;
    memberCount: number;
    expiresAt: string;
  };
  error?: string;
}> {
  const invite = await prisma.invite.findUnique({
    where: { token },
    include: {
      event: {
        include: {
          creator: { select: { name: true } },
          _count: { select: { members: true } },
        },
      },
    },
  });
  if (!invite) return { status: 404, error: "Invite link not found." };

  const isExpired = invite.expiresAt.getTime() <= Date.now();
  const maxReached = invite.maxUses !== null && invite.usesCount >= invite.maxUses;
  if (isExpired || maxReached) {
    return { status: 410, error: "This invite link has expired." };
  }

  return {
    status: 200,
    preview: {
      token: invite.token,
      eventId: invite.event.id,
      title: invite.event.title,
      startsAt: invite.event.startsAt.toISOString(),
      endsAt: invite.event.endsAt.toISOString(),
      locationName: invite.event.locationName,
      gradient: invite.event.gradient as EventGradient,
      hostName: invite.event.creator.name,
      memberCount: invite.event._count.members,
      expiresAt: invite.expiresAt.toISOString(),
    },
  };
}

export async function joinEventByInvite(
  token: string,
  userId: string,
): Promise<
  | { status: 200; eventId: string; alreadyMember: boolean }
  | { status: 404; error: string }
  | { status: 410; error: string }
> {
  const invite = await prisma.invite.findUnique({
    where: { token },
    select: { id: true, eventId: true, expiresAt: true, maxUses: true, usesCount: true },
  });
  if (!invite) return { status: 404, error: "Invite link not found." };

  const isExpired = invite.expiresAt.getTime() <= Date.now();
  const maxReached = invite.maxUses !== null && invite.usesCount >= invite.maxUses;
  if (isExpired || maxReached) {
    return { status: 410, error: "This invite link has expired." };
  }

  const existing = await prisma.groupMember.findUnique({
    where: { eventId_userId: { eventId: invite.eventId, userId } },
    select: { id: true },
  });
  if (!existing) {
    await prisma.$transaction([
      prisma.groupMember.create({
        data: { eventId: invite.eventId, userId, role: "MEMBER" },
      }),
      prisma.invite.update({
        where: { id: invite.id },
        data: { usesCount: { increment: 1 } },
      }),
    ]);
  }
  return { status: 200, eventId: invite.eventId, alreadyMember: Boolean(existing) };
}

function hydrateMessageRow(m: {
  id: string;
  eventId: string;
  senderId: string | null;
  isBamBot: boolean;
  content: string;
  actionType: string | null;
  createdAt: Date;
  sender: { name: string; avatarTheme: string } | null;
}): MessageDTO {
  if (m.isBamBot) {
    return {
      id: m.id,
      eventId: m.eventId,
      senderId: null,
      senderName: "@bam",
      senderAvatarTheme: "violet-lime",
      isBamBot: true,
      content: m.content,
      actionType: (m.actionType as MessageDTO["actionType"]) ?? null,
      createdAt: m.createdAt.toISOString(),
    };
  }
  return {
    id: m.id,
    eventId: m.eventId,
    senderId: m.senderId,
    senderName: m.sender?.name ?? "Deleted member",
    senderAvatarTheme: (m.sender?.avatarTheme as AvatarTheme) ?? "sky-violet",
    isBamBot: false,
    content: m.content,
    createdAt: m.createdAt.toISOString(),
  };
}

export async function listMessagesForMember(
  eventId: string,
  userId: string,
): Promise<{ status: 200; messages: MessageDTO[] } | { status: 403 } | { status: 404 }> {
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) return { status: 404 };
  if (!(await isMemberOfEvent(eventId, userId))) return { status: 403 };

  const rows = await prisma.message.findMany({
    where: { eventId },
    include: { sender: { select: { name: true, avatarTheme: true } } },
    orderBy: { createdAt: "asc" },
  });
  return { status: 200, messages: rows.map(hydrateMessageRow) };
}

export async function addMessageForMember(
  eventId: string,
  userId: string,
  content: string,
): Promise<{ status: 201; message: MessageDTO } | { status: 403 } | { status: 404 }> {
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true } });
  if (!event) return { status: 404 };
  if (!(await isMemberOfEvent(eventId, userId))) return { status: 403 };

  const created = await prisma.message.create({
    data: { eventId, senderId: userId, isBamBot: false, content: content.trim() },
    include: { sender: { select: { name: true, avatarTheme: true } } },
  });
  return { status: 201, message: hydrateMessageRow(created) };
}

export async function addBamDemoMessage(
  eventId: string,
  content: string,
  actionType: "suggest-time" | "suggest-place" | "summarize",
): Promise<MessageDTO> {
  const created = await prisma.message.create({
    data: { eventId, senderId: null, isBamBot: true, content, actionType },
    include: { sender: { select: { name: true, avatarTheme: true } } },
  });
  return hydrateMessageRow(created);
}

export async function listLocationsForMember(
  eventId: string,
  userId: string,
): Promise<
  | { status: 200; locations: LocationShareDTO[]; eventEnded: boolean; mySharing: boolean }
  | { status: 403 }
  | { status: 404 }
> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, endsAt: true },
  });
  if (!event) return { status: 404 };
  if (!(await isMemberOfEvent(eventId, userId))) return { status: 403 };

  const eventEnded = event.endsAt.getTime() <= Date.now();
  if (eventEnded) {
    // Clean up any stale active flags for ended events
    await prisma.locationShare.updateMany({
      where: { eventId, isSharing: true },
      data: { isSharing: false, lat: null, lng: null },
    });
    return { status: 200, locations: [], eventEnded: true, mySharing: false };
  }

  const rows = await prisma.locationShare.findMany({
    where: { eventId, isSharing: true, lat: { not: null }, lng: { not: null } },
    include: { user: { select: { id: true, name: true, avatarTheme: true } } },
  });

  const locations: LocationShareDTO[] = rows.map((loc) => ({
    userId: loc.user.id,
    name: loc.user.name,
    avatarTheme: loc.user.avatarTheme as AvatarTheme,
    isSharing: loc.isSharing,
    lat: loc.lat,
    lng: loc.lng,
    lastSeenAt: loc.lastSeenAt.toISOString(),
    updatedAt: loc.updatedAt.toISOString(),
  }));

  return {
    status: 200,
    locations,
    eventEnded: false,
    mySharing: locations.some((l) => l.userId === userId),
  };
}

/**
 * Privacy rule: overwrites the single latest position row per (eventId, userId).
 * Stores NO location history. Auto-stops once event ends.
 * Marks attendee automatically when within 250m of the event meetup location.
 */
export async function upsertLocationShare(
  eventId: string,
  userId: string,
  payload: { isSharing: boolean; lat?: number; lng?: number },
): Promise<
  | {
      status: 200;
      location: LocationShareDTO | null;
      eventEnded: boolean;
      distanceMeters: number | null;
      attended: boolean;
      attendedAt: string | null;
      newlyAttended: boolean;
    }
  | { status: 400 }
  | { status: 403 }
  | { status: 404 }
> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, endsAt: true, locationLat: true, locationLng: true },
  });
  if (!event) return { status: 404 };

  const membership = await prisma.groupMember.findUnique({
    where: { eventId_userId: { eventId, userId } },
    include: { user: { select: { id: true, name: true, avatarTheme: true } } },
  });
  if (!membership) return { status: 403 };

  const eventEnded = event.endsAt.getTime() <= Date.now();
  const now = new Date();

  if (!payload.isSharing || eventEnded) {
    await prisma.locationShare.upsert({
      where: { eventId_userId: { eventId, userId } },
      update: { isSharing: false, lat: null, lng: null },
      create: { eventId, userId, isSharing: false, lat: null, lng: null, lastSeenAt: now },
    });
    return {
      status: 200,
      location: null,
      eventEnded,
      distanceMeters: null,
      attended: membership.attended,
      attendedAt: membership.attendedAt ? membership.attendedAt.toISOString() : null,
      newlyAttended: false,
    };
  }

  if (typeof payload.lat !== "number" || typeof payload.lng !== "number") {
    return { status: 400 };
  }

  const dist = distanceMeters(payload.lat, payload.lng, event.locationLat, event.locationLng);
  let attended = membership.attended;
  let attendedAt = membership.attendedAt;
  let newlyAttended = false;

  if (dist <= ATTENDANCE_RADIUS_METERS && !membership.attended) {
    const updatedMember = await prisma.groupMember.update({
      where: { id: membership.id },
      data: { attended: true, attendedAt: now },
    });
    attended = updatedMember.attended;
    attendedAt = updatedMember.attendedAt;
    newlyAttended = true;
  }

  const saved = await prisma.locationShare.upsert({
    where: { eventId_userId: { eventId, userId } },
    update: { isSharing: true, lat: payload.lat, lng: payload.lng, lastSeenAt: now },
    create: {
      eventId,
      userId,
      isSharing: true,
      lat: payload.lat,
      lng: payload.lng,
      lastSeenAt: now,
    },
  });

  return {
    status: 200,
    eventEnded: false,
    distanceMeters: dist,
    attended,
    attendedAt: attendedAt ? attendedAt.toISOString() : null,
    newlyAttended,
    location: {
      userId: membership.user.id,
      name: membership.user.name,
      avatarTheme: membership.user.avatarTheme as AvatarTheme,
      isSharing: true,
      lat: saved.lat,
      lng: saved.lng,
      lastSeenAt: saved.lastSeenAt.toISOString(),
      updatedAt: saved.updatedAt.toISOString(),
    },
  };
}
