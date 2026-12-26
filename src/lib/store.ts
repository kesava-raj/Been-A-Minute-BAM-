import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { distanceMeters } from "./utils";
import type {
  AvatarTheme,
  DatabaseState,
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
  StoredEvent,
  StoredInvite,
  StoredLocationShare,
  StoredMessage,
  StoredUser,
} from "./types";

export const DEMO_EMAIL = "maya@bam.demo";
export const DEMO_PASSWORD = "demo-password-123";
export const ATTENDANCE_RADIUS_METERS = 250;

const globalForDemo = globalThis as unknown as {
  __bamDemoState?: DatabaseState;
};

function id(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarTheme: user.avatarTheme,
    lastHangoutLabel: user.lastHangoutLabel,
    createdAt: user.createdAt,
  };
}

function buildSeedState(): DatabaseState {
  const now = Date.now();
  const min = 60 * 1000;
  const hr = 60 * min;
  const day = 24 * hr;

  const demoHash = bcrypt.hashSync(DEMO_PASSWORD, 8);

  const users: StoredUser[] = [
    {
      id: "usr_maya",
      email: DEMO_EMAIL,
      passwordHash: demoHash,
      name: "Maya Chen",
      avatarTheme: "coral-violet",
      lastHangoutLabel: "You",
      createdAt: new Date(now - 30 * day).toISOString(),
    },
    {
      id: "usr_dev",
      email: "dev@bam.demo",
      passwordHash: demoHash,
      name: "Dev Patel",
      avatarTheme: "violet-lime",
      lastHangoutLabel: "Saw 12d ago",
      createdAt: new Date(now - 28 * day).toISOString(),
    },
    {
      id: "usr_sofia",
      email: "sofia@bam.demo",
      passwordHash: demoHash,
      name: "Sofia Rios",
      avatarTheme: "lime-cyan",
      lastHangoutLabel: "Saw 3w ago",
      createdAt: new Date(now - 25 * day).toISOString(),
    },
    {
      id: "usr_liam",
      email: "liam@bam.demo",
      passwordHash: demoHash,
      name: "Liam Brooks",
      avatarTheme: "coral-amber",
      lastHangoutLabel: "Saw 1m ago",
      createdAt: new Date(now - 21 * day).toISOString(),
    },
    {
      id: "usr_zoe",
      email: "zoe@bam.demo",
      passwordHash: demoHash,
      name: "Zoe Kim",
      avatarTheme: "sky-violet",
      lastHangoutLabel: "Saw 2m ago",
      createdAt: new Date(now - 18 * day).toISOString(),
    },
  ];

  const events: StoredEvent[] = [
    {
      id: "evt_rooftop",
      title: "Rooftop Taco Night",
      description:
        "Golden hour tacos, zero flaky texts. First round on Dev if you beat him to the terrace table.",
      startsAt: new Date(now - 15 * min).toISOString(),
      endsAt: new Date(now + 2 * hr + 45 * min).toISOString(),
      locationName: "Skyline Rooftop Bar",
      locationLat: 12.9716,
      locationLng: 77.5946,
      gradient: "coral-violet",
      category: "Food & Drinks",
      visibility: "PRIVATE",
      creatorId: "usr_maya",
      createdAt: new Date(now - 2 * day).toISOString(),
    },
    {
      id: "evt_coffee",
      title: "Sunday Trail Coffee",
      description:
        "Easy loop through the trees, iced pour-overs after, and finally catching up in person.",
      startsAt: new Date(now + 19 * hr + 20 * min).toISOString(),
      endsAt: new Date(now + 22 * hr + 20 * min).toISOString(),
      locationName: "Cubbon Park Coffee Cart",
      locationLat: 12.9763,
      locationLng: 77.5929,
      gradient: "violet-lime",
      category: "Coffee",
      visibility: "PUBLIC",
      creatorId: "usr_dev",
      createdAt: new Date(now - 1 * day).toISOString(),
    },
    {
      id: "evt_vinyl",
      title: "Vinyl & Ramen Hang",
      description:
        "Listening bar session + late-night spicy miso. Bring one record request for the queue.",
      startsAt: new Date(now + 3 * day + 4 * hr).toISOString(),
      endsAt: new Date(now + 3 * day + 7 * hr).toISOString(),
      locationName: "Nori & Vinyl Lounge",
      locationLat: 12.9784,
      locationLng: 77.6408,
      gradient: "cyan-violet",
      category: "Music",
      visibility: "PUBLIC",
      creatorId: "usr_sofia",
      createdAt: new Date(now - 18 * hr).toISOString(),
    },
    {
      id: "evt_boardgames",
      title: "Sunset Boardgame Jam",
      description:
        "Open table night — Catan, Wavelength, and fresh snacks. Join the group to unlock the map pin & chat.",
      startsAt: new Date(now + 2 * day + 1 * hr).toISOString(),
      endsAt: new Date(now + 2 * day + 4 * hr).toISOString(),
      locationName: "Lakeside Sunset Deck",
      locationLat: 12.9822,
      locationLng: 77.6194,
      gradient: "amber-coral",
      category: "Hangout",
      visibility: "PUBLIC",
      creatorId: "usr_zoe",
      createdAt: new Date(now - 8 * hr).toISOString(),
    },
    {
      id: "evt_jazz_archive",
      title: "Midtown Jazz Picnic",
      description:
        "Throwback Sunday lawn session with acoustic trio, iced matcha, and way too many brownies.",
      startsAt: new Date(now - 5 * day - 3 * hr).toISOString(),
      endsAt: new Date(now - 5 * day).toISOString(),
      locationName: "Botanical Amphitheater",
      locationLat: 12.9507,
      locationLng: 77.5848,
      gradient: "cyan-violet",
      category: "Music",
      visibility: "PRIVATE",
      creatorId: "usr_maya",
      createdAt: new Date(now - 9 * day).toISOString(),
    },
  ];

  const memberships = [
    { id: "mem_1", eventId: "evt_rooftop", userId: "usr_maya", role: "ADMIN" as const, joinedAt: new Date(now - 2 * day).toISOString(), attended: false, attendedAt: null },
    { id: "mem_2", eventId: "evt_rooftop", userId: "usr_dev", role: "MEMBER" as const, joinedAt: new Date(now - 46 * hr).toISOString(), attended: false, attendedAt: null },
    { id: "mem_3", eventId: "evt_rooftop", userId: "usr_sofia", role: "MEMBER" as const, joinedAt: new Date(now - 40 * hr).toISOString(), attended: true, attendedAt: new Date(now - 10 * min).toISOString() },
    { id: "mem_4", eventId: "evt_rooftop", userId: "usr_liam", role: "MEMBER" as const, joinedAt: new Date(now - 36 * hr).toISOString(), attended: false, attendedAt: null },
    { id: "mem_5", eventId: "evt_coffee", userId: "usr_dev", role: "ADMIN" as const, joinedAt: new Date(now - 1 * day).toISOString(), attended: false, attendedAt: null },
    { id: "mem_6", eventId: "evt_coffee", userId: "usr_maya", role: "MEMBER" as const, joinedAt: new Date(now - 22 * hr).toISOString(), attended: false, attendedAt: null },
    { id: "mem_7", eventId: "evt_coffee", userId: "usr_zoe", role: "MEMBER" as const, joinedAt: new Date(now - 20 * hr).toISOString(), attended: false, attendedAt: null },
    { id: "mem_8", eventId: "evt_vinyl", userId: "usr_sofia", role: "ADMIN" as const, joinedAt: new Date(now - 18 * hr).toISOString(), attended: false, attendedAt: null },
    { id: "mem_9", eventId: "evt_vinyl", userId: "usr_maya", role: "MEMBER" as const, joinedAt: new Date(now - 15 * hr).toISOString(), attended: false, attendedAt: null },
    { id: "mem_10", eventId: "evt_vinyl", userId: "usr_liam", role: "MEMBER" as const, joinedAt: new Date(now - 12 * hr).toISOString(), attended: false, attendedAt: null },
    { id: "mem_11", eventId: "evt_vinyl", userId: "usr_zoe", role: "MEMBER" as const, joinedAt: new Date(now - 10 * hr).toISOString(), attended: false, attendedAt: null },
    { id: "mem_12", eventId: "evt_boardgames", userId: "usr_zoe", role: "ADMIN" as const, joinedAt: new Date(now - 8 * hr).toISOString(), attended: false, attendedAt: null },
    { id: "mem_13", eventId: "evt_boardgames", userId: "usr_liam", role: "MEMBER" as const, joinedAt: new Date(now - 6 * hr).toISOString(), attended: false, attendedAt: null },
    { id: "mem_14", eventId: "evt_jazz_archive", userId: "usr_maya", role: "ADMIN" as const, joinedAt: new Date(now - 9 * day).toISOString(), attended: true, attendedAt: new Date(now - 5 * day - 2.5 * hr).toISOString() },
    { id: "mem_15", eventId: "evt_jazz_archive", userId: "usr_dev", role: "MEMBER" as const, joinedAt: new Date(now - 8 * day).toISOString(), attended: true, attendedAt: new Date(now - 5 * day - 2 * hr).toISOString() },
    { id: "mem_16", eventId: "evt_jazz_archive", userId: "usr_sofia", role: "MEMBER" as const, joinedAt: new Date(now - 8 * day).toISOString(), attended: true, attendedAt: new Date(now - 5 * day - 2.2 * hr).toISOString() },
  ];

  const invites: StoredInvite[] = [
    {
      id: "inv_demo_rooftop",
      token: "taco-night-demo",
      eventId: "evt_rooftop",
      createdById: "usr_maya",
      expiresAt: new Date(now + 7 * day).toISOString(),
      maxUses: null,
      usesCount: 1,
      createdAt: new Date(now - 6 * hr).toISOString(),
    },
    {
      id: "inv_demo_expired",
      token: "expired-link-demo",
      eventId: "evt_rooftop",
      createdById: "usr_maya",
      expiresAt: new Date(now - 2 * hr).toISOString(),
      maxUses: null,
      usesCount: 0,
      createdAt: new Date(now - 26 * hr).toISOString(),
    },
  ];

  const messages: StoredMessage[] = [
    {
      id: "msg_1",
      eventId: "evt_rooftop",
      senderId: "usr_dev",
      isBamBot: false,
      content: "We actually locked this down in under 5 minutes. Proud of us.",
      createdAt: new Date(now - 52 * min).toISOString(),
    },
    {
      id: "msg_2",
      eventId: "evt_rooftop",
      senderId: "usr_sofia",
      isBamBot: false,
      content: "Heading out now! I turned on location sharing for the meetup.",
      createdAt: new Date(now - 18 * min).toISOString(),
    },
    {
      id: "msg_3",
      eventId: "evt_rooftop",
      senderId: "usr_liam",
      isBamBot: false,
      content: "Grab a corner table near the string lights if you beat me there.",
      createdAt: new Date(now - 9 * min).toISOString(),
    },
    {
      id: "msg_4",
      eventId: "evt_coffee",
      senderId: "usr_dev",
      isBamBot: false,
      content: "Meet by the west gate cart — they have cold brew tonic on weekends.",
      createdAt: new Date(now - 4 * hr).toISOString(),
    },
    {
      id: "msg_5",
      eventId: "evt_coffee",
      senderId: "usr_zoe",
      isBamBot: false,
      content: "Count me in! Setting an actual alarm for once.",
      createdAt: new Date(now - 3 * hr).toISOString(),
    },
    {
      id: "msg_6",
      eventId: "evt_vinyl",
      senderId: "usr_sofia",
      isBamBot: false,
      content: "Dropping the listening bar spot here so we don't lose it in DMs.",
      createdAt: new Date(now - 7 * hr).toISOString(),
    },
    {
      id: "msg_7",
      eventId: "evt_boardgames",
      senderId: "usr_zoe",
      isBamBot: false,
      content: "Bringing Catan & Wavelength! Map pin unlocks once you join the group.",
      createdAt: new Date(now - 5 * hr).toISOString(),
    },
    {
      id: "msg_arch_1",
      eventId: "evt_jazz_archive",
      senderId: "usr_sofia",
      isBamBot: false,
      content: "That sunset sax set was unreal. Best Sunday we've had in months!",
      createdAt: new Date(now - 5 * day + 2 * hr).toISOString(),
    },
    {
      id: "msg_arch_2",
      eventId: "evt_jazz_archive",
      senderId: "usr_dev",
      isBamBot: false,
      content: "Still thinking about Maya's matcha brownies. We need a round two soon.",
      createdAt: new Date(now - 4 * day - 18 * hr).toISOString(),
    },
  ];

  // Maya's own location sharing starts OFF by default.
  const locationShares: StoredLocationShare[] = [
    {
      id: "loc_dev",
      eventId: "evt_rooftop",
      userId: "usr_dev",
      isSharing: true,
      lat: 12.9742,
      lng: 77.5991,
      lastSeenAt: new Date(now - 2 * min).toISOString(),
      updatedAt: new Date(now - 2 * min).toISOString(),
    },
    {
      id: "loc_sofia",
      eventId: "evt_rooftop",
      userId: "usr_sofia",
      isSharing: true,
      lat: 12.9718,
      lng: 77.5948,
      lastSeenAt: new Date(now - 45 * 1000).toISOString(),
      updatedAt: new Date(now - 45 * 1000).toISOString(),
    },
  ];

  return { users, events, memberships, invites, messages, locationShares };
}

function getState(): DatabaseState {
  if (!globalForDemo.__bamDemoState) {
    globalForDemo.__bamDemoState = buildSeedState();
  }
  const state = globalForDemo.__bamDemoState;
  const nowMs = Date.now();
  const endedIds = new Set(
    state.events.filter((e) => new Date(e.endsAt).getTime() <= nowMs).map((e) => e.id),
  );
  for (const loc of state.locationShares) {
    if (loc.isSharing && endedIds.has(loc.eventId)) {
      loc.isSharing = false;
      loc.lat = null;
      loc.lng = null;
      loc.updatedAt = new Date(nowMs).toISOString();
    }
  }
  return state;
}

export async function getUserById(userId: string): Promise<PublicUser | null> {
  const user = getState().users.find((u) => u.id === userId);
  return user ? toPublicUser(user) : null;
}

export async function getUserByEmail(email: string): Promise<StoredUser | null> {
  const normalized = email.trim().toLowerCase();
  return getState().users.find((u) => u.email.toLowerCase() === normalized) ?? null;
}

export async function createUser(input: {
  email: string;
  password: string;
  name: string;
  avatarTheme: AvatarTheme;
}): Promise<PublicUser> {
  const state = getState();
  const normalized = input.email.trim().toLowerCase();
  if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
    throw new Error("EMAIL_EXISTS");
  }
  const user: StoredUser = {
    id: id("usr"),
    email: normalized,
    passwordHash: bcrypt.hashSync(input.password, 8),
    name: input.name.trim(),
    avatarTheme: input.avatarTheme,
    lastHangoutLabel: "New on BAM",
    createdAt: new Date().toISOString(),
  };
  state.users.push(user);
  return toPublicUser(user);
}

export async function verifyCredentials(
  email: string,
  password: string,
): Promise<PublicUser | null> {
  const user = await getUserByEmail(email);
  if (!user) return null;
  return bcrypt.compareSync(password, user.passwordHash) ? toPublicUser(user) : null;
}

export async function updateUserProfile(
  userId: string,
  input: { name: string; avatarTheme: AvatarTheme },
): Promise<PublicUser | null> {
  const user = getState().users.find((u) => u.id === userId);
  if (!user) return null;
  user.name = input.name.trim();
  user.avatarTheme = input.avatarTheme;
  return toPublicUser(user);
}

export async function deleteUserAndData(userId: string): Promise<boolean> {
  const state = getState();
  if (!state.users.some((u) => u.id === userId)) return false;
  state.users = state.users.filter((u) => u.id !== userId);
  state.memberships = state.memberships.filter((m) => m.userId !== userId);
  state.locationShares = state.locationShares.filter((l) => l.userId !== userId);
  state.invites = state.invites.filter((i) => i.createdById !== userId);
  for (const msg of state.messages) {
    if (msg.senderId === userId) msg.senderId = null;
  }
  return true;
}

export async function isMemberOfEvent(eventId: string, userId: string): Promise<boolean> {
  return getState().memberships.some((m) => m.eventId === eventId && m.userId === userId);
}

export async function getFriendsForUser(userId: string): Promise<PublicUser[]> {
  const state = getState();
  const myEventIds = new Set(
    state.memberships.filter((m) => m.userId === userId).map((m) => m.eventId),
  );
  const friendIds = new Set(
    state.memberships
      .filter((m) => myEventIds.has(m.eventId) && m.userId !== userId)
      .map((m) => m.userId),
  );
  return state.users.filter((u) => friendIds.has(u.id)).map(toPublicUser);
}

function buildEventSummary(
  state: DatabaseState,
  event: StoredEvent,
  viewerId: string,
): EventSummaryDTO {
  const nowMs = Date.now();
  const startsAtMs = new Date(event.startsAt).getTime();
  const endsAtMs = new Date(event.endsAt).getTime();
  const isEnded = nowMs >= endsAtMs;

  const activeSharers = new Set(
    isEnded
      ? []
      : state.locationShares
          .filter((l) => l.eventId === event.id && l.isSharing && l.lat !== null && l.lng !== null)
          .map((l) => l.userId),
  );

  const eventMembers = state.memberships.filter((m) => m.eventId === event.id);
  const myMembership = eventMembers.find((m) => m.userId === viewerId);

  const members: EventMemberDTO[] = eventMembers
    .map((m) => {
      const u = state.users.find((usr) => usr.id === m.userId);
      if (!u) return null;
      return {
        userId: u.id,
        name: u.name,
        avatarTheme: u.avatarTheme,
        role: m.role,
        joinedAt: m.joinedAt,
        isSharingLocation: activeSharers.has(u.id),
        attended: Boolean(m.attended),
        attendedAt: m.attendedAt ?? null,
      };
    })
    .filter((m): m is EventMemberDTO => m !== null);

  const eventMessages = state.messages
    .filter((m) => m.eventId === event.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return {
    id: event.id,
    title: event.title,
    description: event.description,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    locationName: event.locationName,
    locationLat: event.locationLat,
    locationLng: event.locationLng,
    gradient: event.gradient,
    category: event.category,
    visibility: event.visibility ?? "PRIVATE",
    creatorId: event.creatorId,
    myRole: myMembership?.role ?? "MEMBER",
    memberCount: members.length,
    attendedCount: members.filter((m) => m.attended).length,
    activeLocationCount: isEnded ? 0 : activeSharers.size,
    isEnded,
    isLive: nowMs >= startsAtMs && !isEnded,
    members,
    lastMessagePreview: eventMessages[eventMessages.length - 1]?.content ?? null,
    messageCount: eventMessages.length,
  };
}

export async function listEventsForUser(userId: string): Promise<EventSummaryDTO[]> {
  const state = getState();
  const myEventIds = new Set(
    state.memberships.filter((m) => m.userId === userId).map((m) => m.eventId),
  );
  const now = Date.now();
  return state.events
    .filter((e) => myEventIds.has(e.id))
    .sort((a, b) => {
      const aEnded = new Date(a.endsAt).getTime() <= now;
      const bEnded = new Date(b.endsAt).getTime() <= now;
      if (aEnded !== bEnded) return aEnded ? 1 : -1;
      return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
    })
    .map((e) => buildEventSummary(state, e, userId));
}

export async function getEventDetailForMember(
  eventId: string,
  userId: string,
): Promise<{ status: 200; event: EventDetailDTO } | { status: 403 } | { status: 404 }> {
  const state = getState();
  const event = state.events.find((e) => e.id === eventId);
  if (!event) return { status: 404 };
  if (!state.memberships.some((m) => m.eventId === eventId && m.userId === userId)) {
    return { status: 403 };
  }
  const summary = buildEventSummary(state, event, userId);
  const invites = state.invites
    .filter((i) => i.eventId === eventId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { status: 200, event: { ...summary, invites } };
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
  const state = getState();
  const nowIso = new Date().toISOString();
  const eventId = id("evt");

  const event: StoredEvent = {
    id: eventId,
    title: input.title.trim(),
    description: (input.description ?? "").trim(),
    startsAt: new Date(input.startsAt).toISOString(),
    endsAt: new Date(input.endsAt).toISOString(),
    locationName: input.locationName.trim(),
    locationLat: input.locationLat ?? 12.9716,
    locationLng: input.locationLng ?? 77.5946,
    gradient: input.gradient ?? "coral-violet",
    category: (input.category ?? "Hangout").trim() || "Hangout",
    visibility: input.visibility ?? "PRIVATE",
    creatorId,
    createdAt: nowIso,
  };

  state.events.push(event);
  state.memberships.push({
    id: id("mem"),
    eventId,
    userId: creatorId,
    role: "ADMIN",
    joinedAt: nowIso,
    attended: false,
    attendedAt: null,
  });
  state.messages.push({
    id: id("msg"),
    eventId,
    senderId: null,
    isBamBot: true,
    content: `Plan created for ${event.title}! Share an invite link from the Plan tab, or tap the @bam orb whenever you need ideas.`,
    actionType: "summarize",
    createdAt: nowIso,
  });

  return { ...buildEventSummary(state, event, creatorId), invites: [] };
}

function buildPublicPreview(state: DatabaseState, e: StoredEvent): PublicEventPreviewDTO {
  const nowMs = Date.now();
  const host = state.users.find((u) => u.id === e.creatorId);
  const eventMembers = state.memberships.filter((m) => m.eventId === e.id);
  const participants: PublicEventParticipantDTO[] = eventMembers
    .map((m) => {
      const u = state.users.find((usr) => usr.id === m.userId);
      if (!u) return null;
      return {
        userId: u.id,
        name: u.name,
        avatarTheme: u.avatarTheme,
        attended: Boolean(m.attended),
      };
    })
    .filter((p): p is PublicEventParticipantDTO => p !== null);

  const startMs = new Date(e.startsAt).getTime();
  const endMs = new Date(e.endsAt).getTime();

  return {
    id: e.id,
    title: e.title,
    description: e.description,
    startsAt: e.startsAt,
    endsAt: e.endsAt,
    locationName: e.locationName,
    gradient: e.gradient,
    category: e.category,
    visibility: "PUBLIC",
    hostName: host?.name ?? "BAM Member",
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
  const state = getState();
  const myEventIds = new Set(
    state.memberships.filter((m) => m.userId === userId).map((m) => m.eventId),
  );
  return state.events
    .filter((e) => e.visibility === "PUBLIC" && !myEventIds.has(e.id))
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .map((e) => buildPublicPreview(state, e));
}

export async function getPublicEventPreviewById(
  eventId: string,
): Promise<{ status: 200; preview: PublicEventPreviewDTO } | { status: 403 } | { status: 404 }> {
  const state = getState();
  const event = state.events.find((e) => e.id === eventId);
  if (!event) return { status: 404 };
  if (event.visibility !== "PUBLIC") return { status: 403 };
  return { status: 200, preview: buildPublicPreview(state, event) };
}

export async function joinPublicEvent(
  eventId: string,
  userId: string,
): Promise<
  { status: 200; eventId: string; alreadyMember: boolean } | { status: 403 } | { status: 404 }
> {
  const state = getState();
  const event = state.events.find((e) => e.id === eventId);
  if (!event) return { status: 404 };
  if (event.visibility !== "PUBLIC") return { status: 403 };
  const alreadyMember = state.memberships.some(
    (m) => m.eventId === eventId && m.userId === userId,
  );
  if (!alreadyMember) {
    state.memberships.push({
      id: id("mem"),
      eventId,
      userId,
      role: "MEMBER",
      joinedAt: new Date().toISOString(),
      attended: false,
      attendedAt: null,
    });
  }
  return { status: 200, eventId, alreadyMember };
}

export async function updateEventVisibilityForAdmin(
  eventId: string,
  userId: string,
  visibility: EventVisibility,
): Promise<{ status: 200; visibility: EventVisibility } | { status: 403 } | { status: 404 }> {
  const state = getState();
  const event = state.events.find((e) => e.id === eventId);
  if (!event) return { status: 404 };
  const membership = state.memberships.find((m) => m.eventId === eventId && m.userId === userId);
  if (!membership || membership.role !== "ADMIN") return { status: 403 };
  event.visibility = visibility;
  return { status: 200, visibility };
}

export async function deleteEventForAdmin(
  eventId: string,
  userId: string,
): Promise<{ status: 200 } | { status: 403 } | { status: 404 }> {
  const state = getState();
  if (!state.events.some((e) => e.id === eventId)) return { status: 404 };
  const membership = state.memberships.find((m) => m.eventId === eventId && m.userId === userId);
  if (!membership || membership.role !== "ADMIN") return { status: 403 };
  state.events = state.events.filter((e) => e.id !== eventId);
  state.memberships = state.memberships.filter((m) => m.eventId !== eventId);
  state.invites = state.invites.filter((i) => i.eventId !== eventId);
  state.messages = state.messages.filter((m) => m.eventId !== eventId);
  state.locationShares = state.locationShares.filter((l) => l.eventId !== eventId);
  return { status: 200 };
}

export async function leaveEvent(
  eventId: string,
  userId: string,
): Promise<{ status: 200 } | { status: 400 } | { status: 403 } | { status: 404 }> {
  const state = getState();
  if (!state.events.some((e) => e.id === eventId)) return { status: 404 };
  const membership = state.memberships.find((m) => m.eventId === eventId && m.userId === userId);
  if (!membership) return { status: 403 };
  if (membership.role === "ADMIN") return { status: 400 };
  state.memberships = state.memberships.filter((m) => !(m.eventId === eventId && m.userId === userId));
  state.locationShares = state.locationShares.filter(
    (l) => !(l.eventId === eventId && l.userId === userId),
  );
  return { status: 200 };
}

export async function createInvite(
  eventId: string,
  userId: string,
  expiresInHours: number,
  maxUses: number | null = null,
): Promise<{ status: 201; invite: StoredInvite } | { status: 403 } | { status: 404 }> {
  const state = getState();
  if (!state.events.some((e) => e.id === eventId)) return { status: 404 };
  if (!(await isMemberOfEvent(eventId, userId))) return { status: 403 };
  const invite: StoredInvite = {
    id: id("inv"),
    token: crypto.randomBytes(9).toString("base64url"),
    eventId,
    createdById: userId,
    expiresAt: new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString(),
    maxUses,
    usesCount: 0,
    createdAt: new Date().toISOString(),
  };
  state.invites.push(invite);
  return { status: 201, invite };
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
  const state = getState();
  const invite = state.invites.find((i) => i.token === token);
  if (!invite) return { status: 404, error: "Invite link not found." };
  if (
    new Date(invite.expiresAt).getTime() <= Date.now() ||
    (invite.maxUses !== null && invite.usesCount >= invite.maxUses)
  ) {
    return { status: 410, error: "This invite link has expired." };
  }
  const event = state.events.find((e) => e.id === invite.eventId);
  if (!event) return { status: 404, error: "Event no longer exists." };
  const host = state.users.find((u) => u.id === event.creatorId);
  const memberCount = state.memberships.filter((m) => m.eventId === event.id).length;
  return {
    status: 200,
    preview: {
      token: invite.token,
      eventId: event.id,
      title: event.title,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      locationName: event.locationName,
      gradient: event.gradient,
      hostName: host?.name ?? "BAM Member",
      memberCount,
      expiresAt: invite.expiresAt,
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
  const state = getState();
  const invite = state.invites.find((i) => i.token === token);
  if (!invite) return { status: 404, error: "Invite link not found." };
  if (
    new Date(invite.expiresAt).getTime() <= Date.now() ||
    (invite.maxUses !== null && invite.usesCount >= invite.maxUses)
  ) {
    return { status: 410, error: "This invite link has expired." };
  }
  const event = state.events.find((e) => e.id === invite.eventId);
  if (!event) return { status: 404, error: "Event no longer exists." };
  const alreadyMember = state.memberships.some(
    (m) => m.eventId === event.id && m.userId === userId,
  );
  if (!alreadyMember) {
    state.memberships.push({
      id: id("mem"),
      eventId: event.id,
      userId,
      role: "MEMBER",
      joinedAt: new Date().toISOString(),
      attended: false,
      attendedAt: null,
    });
    invite.usesCount += 1;
  }
  return { status: 200, eventId: event.id, alreadyMember };
}

function hydrateMessage(state: DatabaseState, msg: StoredMessage): MessageDTO {
  if (msg.isBamBot) {
    return {
      id: msg.id,
      eventId: msg.eventId,
      senderId: null,
      senderName: "@bam",
      senderAvatarTheme: "violet-lime",
      isBamBot: true,
      content: msg.content,
      actionType: msg.actionType ?? null,
      createdAt: msg.createdAt,
    };
  }
  const sender = msg.senderId ? state.users.find((u) => u.id === msg.senderId) : null;
  return {
    id: msg.id,
    eventId: msg.eventId,
    senderId: msg.senderId,
    senderName: sender?.name ?? "Deleted member",
    senderAvatarTheme: sender?.avatarTheme ?? "sky-violet",
    isBamBot: false,
    content: msg.content,
    createdAt: msg.createdAt,
  };
}

export async function listMessagesForMember(
  eventId: string,
  userId: string,
): Promise<{ status: 200; messages: MessageDTO[] } | { status: 403 } | { status: 404 }> {
  const state = getState();
  if (!state.events.some((e) => e.id === eventId)) return { status: 404 };
  if (!(await isMemberOfEvent(eventId, userId))) return { status: 403 };
  const messages = state.messages
    .filter((m) => m.eventId === eventId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((m) => hydrateMessage(state, m));
  return { status: 200, messages };
}

export async function addMessageForMember(
  eventId: string,
  userId: string,
  content: string,
): Promise<{ status: 201; message: MessageDTO } | { status: 403 } | { status: 404 }> {
  const state = getState();
  if (!state.events.some((e) => e.id === eventId)) return { status: 404 };
  if (!(await isMemberOfEvent(eventId, userId))) return { status: 403 };
  const msg: StoredMessage = {
    id: id("msg"),
    eventId,
    senderId: userId,
    isBamBot: false,
    content: content.trim(),
    createdAt: new Date().toISOString(),
  };
  state.messages.push(msg);
  return { status: 201, message: hydrateMessage(state, msg) };
}

export async function addBamDemoMessage(
  eventId: string,
  content: string,
  actionType: "suggest-time" | "suggest-place" | "summarize",
): Promise<MessageDTO> {
  const state = getState();
  const msg: StoredMessage = {
    id: id("msg"),
    eventId,
    senderId: null,
    isBamBot: true,
    content,
    actionType,
    createdAt: new Date().toISOString(),
  };
  state.messages.push(msg);
  return hydrateMessage(state, msg);
}

export async function listLocationsForMember(
  eventId: string,
  userId: string,
): Promise<
  | { status: 200; locations: LocationShareDTO[]; eventEnded: boolean; mySharing: boolean }
  | { status: 403 }
  | { status: 404 }
> {
  const state = getState();
  const event = state.events.find((e) => e.id === eventId);
  if (!event) return { status: 404 };
  if (!(await isMemberOfEvent(eventId, userId))) return { status: 403 };

  const eventEnded = new Date(event.endsAt).getTime() <= Date.now();
  if (eventEnded) {
    return { status: 200, locations: [], eventEnded: true, mySharing: false };
  }

  const locations: LocationShareDTO[] = state.locationShares
    .filter((l) => l.eventId === eventId && l.isSharing && l.lat !== null && l.lng !== null)
    .map((loc) => {
      const user = state.users.find((u) => u.id === loc.userId);
      if (!user) return null;
      return {
        userId: user.id,
        name: user.name,
        avatarTheme: user.avatarTheme,
        isSharing: loc.isSharing,
        lat: loc.lat,
        lng: loc.lng,
        lastSeenAt: loc.lastSeenAt,
        updatedAt: loc.updatedAt,
      };
    })
    .filter((l): l is LocationShareDTO => l !== null);

  return {
    status: 200,
    locations,
    eventEnded: false,
    mySharing: locations.some((l) => l.userId === userId),
  };
}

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
  const state = getState();
  const event = state.events.find((e) => e.id === eventId);
  if (!event) return { status: 404 };
  const membership = state.memberships.find((m) => m.eventId === eventId && m.userId === userId);
  if (!membership) return { status: 403 };
  const user = state.users.find((u) => u.id === userId);
  if (!user) return { status: 404 };

  const eventEnded = new Date(event.endsAt).getTime() <= Date.now();
  const nowIso = new Date().toISOString();
  let row = state.locationShares.find((l) => l.eventId === eventId && l.userId === userId);

  if (!payload.isSharing || eventEnded) {
    if (row) {
      row.isSharing = false;
      row.lat = null;
      row.lng = null;
      row.updatedAt = nowIso;
    } else {
      state.locationShares.push({
        id: id("loc"),
        eventId,
        userId,
        isSharing: false,
        lat: null,
        lng: null,
        lastSeenAt: nowIso,
        updatedAt: nowIso,
      });
    }
    return {
      status: 200,
      location: null,
      eventEnded,
      distanceMeters: null,
      attended: Boolean(membership.attended),
      attendedAt: membership.attendedAt ?? null,
      newlyAttended: false,
    };
  }

  if (typeof payload.lat !== "number" || typeof payload.lng !== "number") {
    return { status: 400 };
  }

  const dist = distanceMeters(payload.lat, payload.lng, event.locationLat, event.locationLng);
  let newlyAttended = false;
  if (dist <= ATTENDANCE_RADIUS_METERS && !membership.attended) {
    membership.attended = true;
    membership.attendedAt = nowIso;
    newlyAttended = true;
  }

  if (row) {
    row.isSharing = true;
    row.lat = payload.lat;
    row.lng = payload.lng;
    row.lastSeenAt = nowIso;
    row.updatedAt = nowIso;
  } else {
    row = {
      id: id("loc"),
      eventId,
      userId,
      isSharing: true,
      lat: payload.lat,
      lng: payload.lng,
      lastSeenAt: nowIso,
      updatedAt: nowIso,
    };
    state.locationShares.push(row);
  }

  return {
    status: 200,
    eventEnded: false,
    distanceMeters: dist,
    attended: Boolean(membership.attended),
    attendedAt: membership.attendedAt ?? null,
    newlyAttended,
    location: {
      userId: user.id,
      name: user.name,
      avatarTheme: user.avatarTheme,
      isSharing: true,
      lat: row.lat,
      lng: row.lng,
      lastSeenAt: row.lastSeenAt,
      updatedAt: row.updatedAt,
    },
  };
}
