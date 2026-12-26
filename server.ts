import "dotenv/config";
import { createServer } from "node:http";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { parseCookieHeader, SESSION_COOKIE_NAME, verifySessionToken } from "./src/lib/auth-token";
import {
  addMessageForMember,
  getUserById,
  isMemberOfEvent,
  upsertLocationShare,
} from "./src/lib/store";

const isProdFlag = process.argv.includes("--prod");
const dev = !isProdFlag && process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME ?? "localhost";
const port = Number.parseInt(process.env.PORT ?? "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

const globalForIo = globalThis as unknown as {
  __bamIo?: SocketIOServer;
};

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    handle(req, res);
  });

  const io = new SocketIOServer(httpServer, {
    path: "/api/socket",
    addTrailingSlash: false,
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL ?? `http://${hostname}:${port}`,
      credentials: true,
    },
  });

  globalForIo.__bamIo = io;

  // Authenticate every Socket.IO connection using the signed HTTP-only session cookie
  io.use(async (socket, nextFn) => {
    try {
      const cookies = parseCookieHeader(socket.request.headers.cookie);
      const token = cookies[SESSION_COOKIE_NAME];
      const userId = verifySessionToken(token);
      if (!userId) {
        nextFn(new Error("UNAUTHORIZED"));
        return;
      }
      const user = await getUserById(userId);
      if (!user) {
        nextFn(new Error("UNAUTHORIZED"));
        return;
      }
      socket.data.userId = user.id;
      socket.data.userName = user.name;
      nextFn();
    } catch {
      nextFn(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId as string;

    socket.on(
      "join-event",
      async (eventId: unknown, ack?: (res: { ok: boolean; error?: string }) => void) => {
        if (typeof eventId !== "string" || !(await isMemberOfEvent(eventId, userId))) {
          ack?.({ ok: false, error: "Forbidden" });
          return;
        }
        socket.join(`event:${eventId}`);
        ack?.({ ok: true });
      },
    );

    socket.on("leave-event", (eventId: unknown) => {
      if (typeof eventId === "string") {
        socket.leave(`event:${eventId}`);
      }
    });

    socket.on(
      "chat:send",
      async (
        payload: { eventId?: unknown; content?: unknown },
        ack?: (res: { ok: boolean; message?: unknown; error?: string }) => void,
      ) => {
        if (typeof payload?.eventId !== "string" || typeof payload?.content !== "string") {
          ack?.({ ok: false, error: "Invalid message" });
          return;
        }
        const trimmed = payload.content.trim();
        if (!trimmed || trimmed.length > 1000) {
          ack?.({ ok: false, error: "Message length invalid" });
          return;
        }
        const result = await addMessageForMember(payload.eventId, userId, trimmed);
        if (result.status !== 201) {
          ack?.({ ok: false, error: "Forbidden" });
          return;
        }
        io.to(`event:${payload.eventId}`).emit("chat:message", result.message);
        ack?.({ ok: true, message: result.message });
      },
    );

    socket.on("bam:typing", async (payload: { eventId?: unknown; isTyping?: unknown }) => {
      if (
        typeof payload?.eventId !== "string" ||
        !(await isMemberOfEvent(payload.eventId, userId))
      ) {
        return;
      }
      io.to(`event:${payload.eventId}`).emit("bam:typing", {
        isTyping: Boolean(payload.isTyping),
      });
    });

    socket.on(
      "location:update",
      async (
        payload: { eventId?: unknown; lat?: unknown; lng?: unknown },
        ack?: (res: {
          ok: boolean;
          location?: unknown;
          distanceMeters?: number | null;
          attended?: boolean;
          attendedAt?: string | null;
          newlyAttended?: boolean;
          error?: string;
        }) => void,
      ) => {
        if (
          typeof payload?.eventId !== "string" ||
          typeof payload?.lat !== "number" ||
          typeof payload?.lng !== "number"
        ) {
          ack?.({ ok: false, error: "Invalid coordinates" });
          return;
        }
        const result = await upsertLocationShare(payload.eventId, userId, {
          isSharing: true,
          lat: payload.lat,
          lng: payload.lng,
        });
        if (result.status !== 200) {
          ack?.({ ok: false, error: "Forbidden" });
          return;
        }
        if (result.eventEnded) {
          io.to(`event:${payload.eventId}`).emit("location:stopped", { userId, eventEnded: true });
          ack?.({ ok: false, error: "Event has ended" });
          return;
        }
        io.to(`event:${payload.eventId}`).emit("location:updated", result.location);
        if (result.newlyAttended) {
          io.to(`event:${payload.eventId}`).emit("member:attended", {
            userId,
            name: socket.data.userName as string,
            attendedAt: result.attendedAt,
          });
        }
        ack?.({
          ok: true,
          location: result.location,
          distanceMeters: result.distanceMeters,
          attended: result.attended,
          attendedAt: result.attendedAt,
          newlyAttended: result.newlyAttended,
        });
      },
    );

    socket.on(
      "location:stop",
      async (payload: { eventId?: unknown }, ack?: (res: { ok: boolean }) => void) => {
        if (
          typeof payload?.eventId !== "string" ||
          !(await isMemberOfEvent(payload.eventId, userId))
        ) {
          ack?.({ ok: false });
          return;
        }
        await upsertLocationShare(payload.eventId, userId, { isSharing: false });
        io.to(`event:${payload.eventId}`).emit("location:stopped", { userId });
        ack?.({ ok: true });
      },
    );
  });

  httpServer
    .once("error", (err) => {
      console.error("Server failed to start:", err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> BAM server ready on http://${hostname}:${port}`);
    });
});
