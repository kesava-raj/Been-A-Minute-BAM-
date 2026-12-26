import "dotenv/config";
import assert from "node:assert/strict";
import { prisma } from "../src/lib/prisma";
import {
  addMessageForMember,
  createEvent,
  createInvite,
  createUser,
  deleteEventForAdmin,
  deleteUserAndData,
  getEventDetailForMember,
  getInvitePreview,
  joinEventByInvite,
  joinPublicEvent,
  listLocationsForMember,
  listMessagesForMember,
  listPublicEventsForDiscovery,
  updateEventVisibilityForAdmin,
  upsertLocationShare,
} from "../src/lib/store";

async function main() {
  const suffix = Date.now();
  const alice = await createUser({
    email: `alice-${suffix}@test.bam`,
    password: "password123",
    name: "Alice Test",
    avatarTheme: "coral-violet",
  });
  const outsider = await createUser({
    email: `outsider-${suffix}@test.bam`,
    password: "password123",
    name: "Outsider Test",
    avatarTheme: "sky-violet",
  });
  const outsider2 = await createUser({
    email: `outsider2-${suffix}@test.bam`,
    password: "password123",
    name: "Outsider Two",
    avatarTheme: "lime-cyan",
  });

  try {
    const futureStart = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const futureEnd = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    const evt = await createEvent(alice.id, {
      title: "Private Test Meetup",
      startsAt: futureStart,
      endsAt: futureEnd,
      locationName: "Secret Roof",
    });

    // Non-member CANNOT read event, messages, locations, or create invites
    assert.equal((await getEventDetailForMember(evt.id, outsider.id)).status, 403);
    assert.equal((await listMessagesForMember(evt.id, outsider.id)).status, 403);
    assert.equal((await addMessageForMember(evt.id, outsider.id, "sneaky")).status, 403);
    assert.equal((await listLocationsForMember(evt.id, outsider.id)).status, 403);
    assert.equal(
      (await upsertLocationShare(evt.id, outsider.id, { isSharing: true, lat: 12.9, lng: 77.6 }))
        .status,
      403,
    );
    assert.equal((await createInvite(evt.id, outsider.id, 1)).status, 403);

    // Member CAN read event and share latest location (overwritten, no history)
    assert.equal((await getEventDetailForMember(evt.id, alice.id)).status, 200);
    await upsertLocationShare(evt.id, alice.id, { isSharing: true, lat: 12.97, lng: 77.59 });
    await upsertLocationShare(evt.id, alice.id, { isSharing: true, lat: 12.98, lng: 77.6 });
    const locRes = await listLocationsForMember(evt.id, alice.id);
    assert.equal(locRes.status, 200);
    if (locRes.status === 200) {
      assert.equal(locRes.locations.length, 1);
      assert.equal(locRes.locations[0].lat, 12.98);
      assert.equal(locRes.locations[0].lng, 77.6);
    }

    // Expired demo invite is rejected with 410
    assert.equal((await getInvitePreview("expired-link-demo")).status, 410);
    assert.equal((await joinEventByInvite("expired-link-demo", outsider.id)).status, 410);

    // Valid invite allows outsider to join and then read
    const invRes = await createInvite(evt.id, alice.id, 2);
    assert.equal(invRes.status, 201);
    if (invRes.status === 201) {
      assert.equal((await joinEventByInvite(invRes.invite.token, outsider.id)).status, 200);
      assert.equal((await getEventDetailForMember(evt.id, outsider.id)).status, 200);
    }

    // Private event NEVER appears in discovery and cannot be self-joined
    assert.equal(
      (await listPublicEventsForDiscovery(outsider2.id)).some((e) => e.id === evt.id),
      false,
    );
    assert.equal((await joinPublicEvent(evt.id, outsider2.id)).status, 403);

    // Public event shows in discovery WITHOUT coordinates, map, or chat until joined
    const pubEvt = await createEvent(alice.id, {
      title: "Open Public Hang",
      startsAt: futureStart,
      endsAt: futureEnd,
      locationName: "Central Lawn",
      locationLat: 12.975,
      locationLng: 77.605,
      visibility: "PUBLIC",
    });
    const discovered = (await listPublicEventsForDiscovery(outsider2.id)).find(
      (e) => e.id === pubEvt.id,
    );
    assert.ok(discovered, "Public event should appear in discovery");
    assert.equal("locationLat" in discovered, false, "Discovery must not leak locationLat");
    assert.equal("locationLng" in discovered, false, "Discovery must not leak locationLng");
    assert.equal((await listLocationsForMember(pubEvt.id, outsider2.id)).status, 403);
    assert.equal((await listMessagesForMember(pubEvt.id, outsider2.id)).status, 403);
    assert.equal((await updateEventVisibilityForAdmin(pubEvt.id, outsider2.id, "PRIVATE")).status, 403);
    assert.equal((await joinPublicEvent(pubEvt.id, outsider2.id)).status, 200);
    assert.equal((await getEventDetailForMember(pubEvt.id, outsider2.id)).status, 200);
    assert.equal((await listLocationsForMember(pubEvt.id, outsider2.id)).status, 200);
    assert.equal((await updateEventVisibilityForAdmin(pubEvt.id, alice.id, "PRIVATE")).status, 200);

    // Ended event auto-stops location sharing
    const endedEvt = await createEvent(alice.id, {
      title: "Already Ended Meetup",
      startsAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      endsAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      locationName: "Past Spot",
    });
    const endedShare = await upsertLocationShare(endedEvt.id, alice.id, {
      isSharing: true,
      lat: 12.97,
      lng: 77.59,
    });
    assert.equal(endedShare.status, 200);
    if (endedShare.status === 200) {
      assert.equal(endedShare.eventEnded, true);
      assert.equal(endedShare.location, null);
    }

    // Proximity auto-attendance (<=250m)
    const attendEvt = await createEvent(alice.id, {
      title: "Proximity Check Meetup",
      startsAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      endsAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      locationName: "Meetup Pin",
      locationLat: 12.9716,
      locationLng: 77.5946,
    });
    const farRes = await upsertLocationShare(attendEvt.id, alice.id, {
      isSharing: true,
      lat: 12.99,
      lng: 77.61,
    });
    assert.equal(farRes.status, 200);
    if (farRes.status === 200) {
      assert.equal(farRes.attended, false);
      assert.equal(farRes.newlyAttended, false);
    }
    const nearRes = await upsertLocationShare(attendEvt.id, alice.id, {
      isSharing: true,
      lat: 12.9719,
      lng: 77.5948,
    });
    assert.equal(nearRes.status, 200);
    if (nearRes.status === 200) {
      assert.equal(nearRes.attended, true);
      assert.equal(nearRes.newlyAttended, true);
      assert.ok(nearRes.attendedAt);
    }
    const repeatNearRes = await upsertLocationShare(attendEvt.id, alice.id, {
      isSharing: true,
      lat: 12.9717,
      lng: 77.5947,
    });
    assert.equal(repeatNearRes.status, 200);
    if (repeatNearRes.status === 200) {
      assert.equal(repeatNearRes.attended, true);
      assert.equal(repeatNearRes.newlyAttended, false);
    }

    await deleteEventForAdmin(attendEvt.id, alice.id);
    await deleteEventForAdmin(endedEvt.id, alice.id);
    await deleteEventForAdmin(pubEvt.id, alice.id);
    await deleteEventForAdmin(evt.id, alice.id);
    console.log(
      "PASS: All Neon PostgreSQL membership, private/public, map lock, invite expiry, latest-location, auto-end, and proximity attendance checks passed.",
    );
  } finally {
    await deleteUserAndData(alice.id);
    await deleteUserAndData(outsider.id);
    await deleteUserAndData(outsider2.id);
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
