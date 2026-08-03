import Redis from 'ioredis';
import { config } from '../config/index.js';

let redisClient: Redis | null = null;

export const getRedis = (): Redis => {
  if (!redisClient) {
    redisClient = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

    redisClient.on('error', (err) => {
      console.error('Redis error:', err);
    });

    redisClient.on('connect', () => {
      console.log('✓ Connected to Redis');
    });
  }
  return redisClient;
};

// Cache helpers para sesiones de chat activas
export const cache = {
  // Guardar mensaje en streaming (TTL: 5 minutos)
  setStreamingMessage: async (sessionId: string, messageId: string, content: string) => {
    const key = `stream:${sessionId}:${messageId}`;
    await getRedis().setex(key, 300, content);
  },

  // Obtener mensaje en streaming
  getStreamingMessage: async (sessionId: string, messageId: string): Promise<string | null> => {
    const key = `stream:${sessionId}:${messageId}`;
    return await getRedis().get(key);
  },

  // Eliminar mensaje después de completar
  deleteStreamingMessage: async (sessionId: string, messageId: string) => {
    const key = `stream:${sessionId}:${messageId}`;
    await getRedis().del(key);
  },

  // Rate limiting por usuario
  checkRateLimit: async (userId: string, limit: number = 60, windowSeconds: number = 60): Promise<boolean> => {
    const key = `ratelimit:${userId}`;
    const current = await getRedis().incr(key);
    
    if (current === 1) {
      await getRedis().expire(key, windowSeconds);
    }
    
    return current <= limit;
  },

  // Guardar estado de sesión activa
  setActiveSession: async (sessionId: string, userId: string) => {
    const key = `active_session:${sessionId}`;
    await getRedis().setex(key, 1800, userId); // 30 minutos
  },

  // Verificar si sesión está activa
  isActiveSession: async (sessionId: string): Promise<boolean> => {
    const key = `active_session:${sessionId}`;
    return (await getRedis().exists(key)) === 1;
  },
};
