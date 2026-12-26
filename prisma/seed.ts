import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString || connectionString.includes("PASTE_YOUR_NEON")) {
  throw new Error("DATABASE_URL is not configured in .env");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const DEMO_PASSWORD = "demo-password-123";

async function main() {
  const now = Date.now();
  const min = 60 * 1000;
  const hr = 60 * min;
  const day = 24 * hr;

  const demoHash = bcrypt.hashSync(DEMO_PASSWORD, 10);

  const users = [
    {
      id: "usr_maya",
      email: "maya@bam.demo",
      name: "Maya Chen",
      avatarTheme: "coral-violet",
      lastHangoutLabel: "You",
    },
    {
      id: "usr_dev",
      email: "dev@bam.demo",
      name: "Dev Patel",
      avatarTheme: "violet-lime",
      lastHangoutLabel: "Saw 12d ago",
    },
    {
      id: "usr_sofia",
      email: "sofia@bam.demo",
      name: "Sofia Rios",
      avatarTheme: "lime-cyan",
      lastHangoutLabel: "Saw 3w ago",
    },
    {
      id: "usr_liam",
      email: "liam@bam.demo",
      name: "Liam Brooks",
      avatarTheme: "coral-amber",
      lastHangoutLabel: "Saw 1m ago",
    },
    {
      id: "usr_zoe",
      email: "zoe@bam.demo",
      name: "Zoe Kim",
      avatarTheme: "sky-violet",
      lastHangoutLabel: "Saw 2m ago",
    },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        id: u.id,
        email: u.email,
        passwordHash: demoHash,
        name: u.name,
        avatarTheme: u.avatarTheme,
        lastHangoutLabel: u.lastHangoutLabel,
      },
    });
  }

  const events = [
    {
      id: "evt_rooftop",
      title: "Rooftop Taco Night",
      description:
        "Golden hour tacos, zero flaky texts. First round on Dev if you beat him to the terrace table.",
      startsAt: new Date(now - 15 * min),
      endsAt: new Date(now + 2 * hr + 45 * min),
      locationName: "Skyline Rooftop Bar",
      locationLat: 12.9716,
      locationLng: 77.5946,
      gradient: "coral-violet",
      category: "Food & Drinks",
      visibility: "PRIVATE" as const,
      creatorId: "usr_maya",
    },
    {
      id: "evt_coffee",
      title: "Sunday Trail Coffee",
      description:
        "Easy loop through the trees, iced pour-overs after, and finally catching up in person.",
      startsAt: new Date(now + 19 * hr + 20 * min),
      endsAt: new Date(now + 22 * hr + 20 * min),
      locationName: "Cubbon Park Coffee Cart",
      locationLat: 12.9763,
      locationLng: 77.5929,
      gradient: "violet-lime",
      category: "Coffee",
      visibility: "PUBLIC" as const,
      creatorId: "usr_dev",
    },
    {
      id: "evt_vinyl",
      title: "Vinyl & Ramen Hang",
      description:
        "Listening bar session + late-night spicy miso. Bring one record request for the queue.",
      startsAt: new Date(now + 3 * day + 4 * hr),
      endsAt: new Date(now + 3 * day + 7 * hr),
      locationName: "Nori & Vinyl Lounge",
      locationLat: 12.9784,
      locationLng: 77.6408,
      gradient: "cyan-violet",
      category: "Music",
      visibility: "PUBLIC" as const,
      creatorId: "usr_sofia",
    },
    {
      id: "evt_boardgames",
      title: "Sunset Boardgame Jam",
      description:
        "Open table night — Catan, Wavelength, and fresh snacks. Join the group to unlock the map pin & chat.",
      startsAt: new Date(now + 2 * day + 1 * hr),
      endsAt: new Date(now + 2 * day + 4 * hr),
      locationName: "Lakeside Sunset Deck",
      locationLat: 12.9822,
      locationLng: 77.6194,
      gradient: "amber-coral",
      category: "Hangout",
      visibility: "PUBLIC" as const,
      creatorId: "usr_zoe",
    },
    {
      id: "evt_jazz_archive",
      title: "Midtown Jazz Picnic",
      description:
        "Throwback Sunday lawn session with acoustic trio, iced matcha, and way too many brownies.",
      startsAt: new Date(now - 5 * day - 3 * hr),
      endsAt: new Date(now - 5 * day),
      locationName: "Botanical Amphitheater",
      locationLat: 12.9507,
      locationLng: 77.5848,
      gradient: "cyan-violet",
      category: "Music",
      visibility: "PRIVATE" as const,
      creatorId: "usr_maya",
    },
  ];

  for (const e of events) {
    await prisma.event.upsert({
      where: { id: e.id },
      update: {},
      create: e,
    });
  }

  const memberships = [
    { eventId: "evt_rooftop", userId: "usr_maya", role: "ADMIN" as const, attended: false, attendedAt: null },
    { eventId: "evt_rooftop", userId: "usr_dev", role: "MEMBER" as const, attended: false, attendedAt: null },
    { eventId: "evt_rooftop", userId: "usr_sofia", role: "MEMBER" as const, attended: true, attendedAt: new Date(now - 10 * min) },
    { eventId: "evt_rooftop", userId: "usr_liam", role: "MEMBER" as const, attended: false, attendedAt: null },
    { eventId: "evt_coffee", userId: "usr_dev", role: "ADMIN" as const, attended: false, attendedAt: null },
    { eventId: "evt_coffee", userId: "usr_maya", role: "MEMBER" as const, attended: false, attendedAt: null },
    { eventId: "evt_coffee", userId: "usr_zoe", role: "MEMBER" as const, attended: false, attendedAt: null },
    { eventId: "evt_vinyl", userId: "usr_sofia", role: "ADMIN" as const, attended: false, attendedAt: null },
    { eventId: "evt_vinyl", userId: "usr_maya", role: "MEMBER" as const, attended: false, attendedAt: null },
    { eventId: "evt_vinyl", userId: "usr_liam", role: "MEMBER" as const, attended: false, attendedAt: null },
    { eventId: "evt_vinyl", userId: "usr_zoe", role: "MEMBER" as const, attended: false, attendedAt: null },
    { eventId: "evt_boardgames", userId: "usr_zoe", role: "ADMIN" as const, attended: false, attendedAt: null },
    { eventId: "evt_boardgames", userId: "usr_liam", role: "MEMBER" as const, attended: false, attendedAt: null },
    { eventId: "evt_jazz_archive", userId: "usr_maya", role: "ADMIN" as const, attended: true, attendedAt: new Date(now - 5 * day - 2.5 * hr) },
    { eventId: "evt_jazz_archive", userId: "usr_dev", role: "MEMBER" as const, attended: true, attendedAt: new Date(now - 5 * day - 2 * hr) },
    { eventId: "evt_jazz_archive", userId: "usr_sofia", role: "MEMBER" as const, attended: true, attendedAt: new Date(now - 5 * day - 2.2 * hr) },
  ];

  for (const m of memberships) {
    await prisma.groupMember.upsert({
      where: { eventId_userId: { eventId: m.eventId, userId: m.userId } },
      update: {},
      create: m,
    });
  }

  await prisma.invite.upsert({
    where: { token: "taco-night-demo" },
    update: {},
    create: {
      token: "taco-night-demo",
      eventId: "evt_rooftop",
      createdById: "usr_maya",
      expiresAt: new Date(now + 7 * day),
      usesCount: 1,
    },
  });

  await prisma.invite.upsert({
    where: { token: "expired-link-demo" },
    update: {},
    create: {
      token: "expired-link-demo",
      eventId: "evt_rooftop",
      createdById: "usr_maya",
      expiresAt: new Date(now - 2 * hr),
      usesCount: 0,
    },
  });

  const existingMsgs = await prisma.message.count();
  if (existingMsgs === 0) {
    await prisma.message.createMany({
      data: [
        {
          eventId: "evt_rooftop",
          senderId: "usr_dev",
          content: "We actually locked this down in under 5 minutes. Proud of us.",
          createdAt: new Date(now - 52 * min),
        },
        {
          eventId: "evt_rooftop",
          senderId: "usr_sofia",
          content: "Heading out now! I turned on location sharing for the meetup.",
          createdAt: new Date(now - 18 * min),
        },
        {
          eventId: "evt_rooftop",
          senderId: "usr_liam",
          content: "Grab a corner table near the string lights if you beat me there.",
          createdAt: new Date(now - 9 * min),
        },
        {
          eventId: "evt_coffee",
          senderId: "usr_dev",
          content: "Meet by the west gate cart — they have cold brew tonic on weekends.",
          createdAt: new Date(now - 4 * hr),
        },
        {
          eventId: "evt_coffee",
          senderId: "usr_zoe",
          content: "Count me in! Setting an actual alarm for once.",
          createdAt: new Date(now - 3 * hr),
        },
        {
          eventId: "evt_vinyl",
          senderId: "usr_sofia",
          content: "Dropping the listening bar spot here so we don't lose it in DMs.",
          createdAt: new Date(now - 7 * hr),
        },
        {
          eventId: "evt_boardgames",
          senderId: "usr_zoe",
          content: "Bringing Catan & Wavelength! Map pin unlocks once you join the group.",
          createdAt: new Date(now - 5 * hr),
        },
        {
          eventId: "evt_jazz_archive",
          senderId: "usr_sofia",
          content: "That sunset sax set was unreal. Best Sunday we've had in months!",
          createdAt: new Date(now - 5 * day + 2 * hr),
        },
        {
          eventId: "evt_jazz_archive",
          senderId: "usr_dev",
          content: "Still thinking about Maya's matcha brownies. We need a round two soon.",
          createdAt: new Date(now - 4 * day - 18 * hr),
        },
      ],
    });
  }

  // Privacy rule: Maya's location sharing starts OFF by default.
  // Two friends opted in on the live event so the Map preview is lively.
  await prisma.locationShare.upsert({
    where: { eventId_userId: { eventId: "evt_rooftop", userId: "usr_dev" } },
    update: {},
    create: {
      eventId: "evt_rooftop",
      userId: "usr_dev",
      isSharing: true,
      lat: 12.9742,
      lng: 77.5991,
      lastSeenAt: new Date(now - 2 * min),
    },
  });

  await prisma.locationShare.upsert({
    where: { eventId_userId: { eventId: "evt_rooftop", userId: "usr_sofia" } },
    update: {},
    create: {
      eventId: "evt_rooftop",
      userId: "usr_sofia",
      isSharing: true,
      lat: 12.9718,
      lng: 77.5948,
      lastSeenAt: new Date(now - 45 * 1000),
    },
  });

  console.log("Seeded BAM demo data to PostgreSQL successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
