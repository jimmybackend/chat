import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import fastifyJwt from '@fastify/jwt';
import { config } from '../config/index.js';

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
  
  interface FastifyRequest {
    user?: {
      id: string;
      email: string;
      name: string;
    };
  }
}

export const setupAuth = async (app: FastifyInstance) => {
  // Registrar plugin JWT
  app.register(fastifyJwt, {
    secret: config.jwt.secret,
    sign: {
      expiresIn: config.jwt.expiresIn,
    },
  });

  // Decorator para autenticación
  app.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.code(401).send({ error: 'Unauthorized', message: 'Token inválido o expirado' });
    }
  });

  // Hook global para rutas protegidas (se aplica con preHandler)
  app.addHook('onRequest', (request, reply, done) => {
    // Solo verificar rutas que empiecen con /api/
    if (request.url.startsWith('/api/') && !request.url.startsWith('/api/auth/')) {
      request.jwtVerify()
        .then(() => done())
        .catch((err) => {
          reply.code(401).send({ error: 'Unauthorized', message: 'Token requerido' });
        });
    } else {
      done();
    }
  });
};

// Helper para generar tokens
export const generateTokens = (payload: { id: string; email: string; name: string }) => {
  const jwt = require('@fastify/jwt');
  
  const accessToken = jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
  
  const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
  });
  
  return { accessToken, refreshToken };
};
