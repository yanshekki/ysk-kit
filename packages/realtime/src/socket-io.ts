import type { Server as HttpServer } from 'node:http';
import { createAdapter } from '@socket.io/redis-adapter';
import { verifyAccessToken } from '@ysk-kit/auth';
import { Server } from 'socket.io';
import { type IRealtimePort, SOCKET_IO_REDIS_KEY } from './port.js';
import { Redis, type RedisClient } from './redis-ctor.js';

export type AttachSocketIoOpts = {
  jwtSecret: string;
  corsOrigins: string[];
  redisUrl?: string;
  lookupSession?: (sid: string) => Promise<boolean>;
};

export const attachSocketIoRealtime = (
  httpServer: HttpServer,
  opts: AttachSocketIoOpts,
): IRealtimePort => {
  const io = new Server(httpServer, {
    cors: { origin: opts.corsOrigins, credentials: true },
  });
  let pub: RedisClient | undefined;
  let sub: RedisClient | undefined;
  if (opts.redisUrl) {
    pub = new Redis(opts.redisUrl, { maxRetriesPerRequest: null });
    sub = pub.duplicate();
    io.adapter(createAdapter(pub, sub, { key: SOCKET_IO_REDIS_KEY }));
  }
  const handshakeHits = new Map<string, number[]>();
  const handshakeWindowMs = 60_000;
  const handshakeMax = 30;
  io.use((socket, next) => {
    const ip = socket.handshake.address || 'unknown';
    const now = Date.now();
    const recent = (handshakeHits.get(ip) ?? []).filter((at) => at > now - handshakeWindowMs);
    if (recent.length >= handshakeMax) {
      next(new Error('rate_limited'));
      return;
    }
    recent.push(now);
    handshakeHits.set(ip, recent);
    next();
  });
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string') {
      next(new Error('unauthorized'));
      return;
    }
    try {
      const claims = await verifyAccessToken(token, opts.jwtSecret);
      if (opts.lookupSession && !(await opts.lookupSession(claims.sid))) {
        next(new Error('unauthorized'));
        return;
      }
      socket.data.userId = claims.sub;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });
  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    void socket.join(`user:${userId}`);
  });
  return {
    async emitToUser(userId, event, payload) {
      io.to(`user:${userId}`).emit(event, payload);
    },
    async close() {
      await io.close();
      await pub?.quit();
      await sub?.quit();
    },
  };
};
