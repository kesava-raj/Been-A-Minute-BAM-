import type { Server as SocketIOServer } from "socket.io";

const globalForIo = globalThis as unknown as {
  __bamIo?: SocketIOServer;
};

export function emitToEvent(eventId: string, eventName: string, payload: unknown): void {
  try {
    globalForIo.__bamIo?.to(`event:${eventId}`).emit(eventName, payload);
  } catch {
    // Non-fatal when running without custom Socket.IO server (e.g., standalone tests)
  }
}
