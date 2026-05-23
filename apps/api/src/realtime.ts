import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { env } from "./config/env.js";

export let io: Server | undefined;

export function initRealtime(server: HttpServer) {
  io = new Server(server, {
    cors: { origin: env.WEB_ORIGIN, credentials: true }
  });

  io.on("connection", socket => {
    const userId = socket.handshake.auth.userId as string | undefined;
    const role = socket.handshake.auth.role as string | undefined;
    if (userId) socket.join(`user:${userId}`);
    if (role) socket.join(`role:${role}`);
  });

  return io;
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  io?.to(`user:${userId}`).emit(event, payload);
}

export function emitToRole(role: string, event: string, payload: unknown) {
  io?.to(`role:${role}`).emit(event, payload);
}

export function emitComplaintChanged(payload: unknown) {
  io?.emit("complaint:changed", payload);
}
