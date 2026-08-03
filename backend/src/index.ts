import Fastify from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import sensible from '@fastify/sensible';
import rateLimit from '@fastify/rate-limit';
import { config } from './config/index.js';
import { setupAuth } from './middleware/auth.js';
import { checkDatabaseConnection } from './config/database.js';

// Importar rutas (se crearán en siguientes pasos)
// import { authRoutes } from './routes/auth.js';
// import { chatRoutes } from './routes/chat.js';
// import { projectRoutes } from './routes/projects.js';
// import { fileRoutes } from './routes/files.js';
// import { githubRoutes } from './routes/github.js';

const buildApp = async () => {
  const app = Fastify({
    logger: {
      level: config.env === 'development' ? 'debug' : 'info',
    },
  });

  // Registrar plugins
  await app.register(cors, {
    origin: config.server.corsOrigin,
    credentials: true,
  });

  await app.register(sensible);

  await app.register(multipart, {
    limits: {
      fileSize: config.uploads.maxFileSizeMB * 1024 * 1024, // Convertir a bytes
    },
  });

  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  // Setup autenticación JWT
  await setupAuth(app);

  // Health check endpoint
  app.get('/health', async (request, reply) => {
    const dbHealthy = await checkDatabaseConnection();
    
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      services: {
        database: dbHealthy ? 'connected' : 'disconnected',
        redis: 'pending', // TODO: verificar Redis
      },
    };
  });

  // API routes - se registrarán cuando se creen los archivos
  // await app.register(authRoutes, { prefix: '/api/auth' });
  // await app.register(chatRoutes, { prefix: '/api/chat' });
  // await app.register(projectRoutes, { prefix: '/api/projects' });
  // await app.register(fileRoutes, { prefix: '/api/files' });
  // await app.register(githubRoutes, { prefix: '/api/github' });

  // 404 handler
  app.setNotFoundHandler((request, reply) => {
    reply.code(404).send({
      error: 'Not Found',
      message: `Route ${request.method}:${request.url} not found`,
    });
  });

  // Error handler global
  app.setErrorHandler((error, request, reply) => {
    app.log.error(error);
    
    reply.code(error.statusCode || 500).send({
      error: error.name,
      message: error.message,
      ...(config.env === 'development' && { stack: error.stack }),
    });
  });

  return app;
};

const start = async () => {
  const app = await buildApp();

  try {
    await app.listen({
      port: config.server.port,
      host: '0.0.0.0',
    });

    console.log(`
╔════════════════════════════════════════════════╗
║     🤖 AI Chat Platform - Backend Server       ║
╠════════════════════════════════════════════════╣
║  Environment: ${config.env.padEnd(27)}║
║  Port: ${String(config.server.port).padEnd(32)}║
║  CORS Origin: ${config.server.corsOrigin.padEnd(24)}║
╚════════════════════════════════════════════════╝
    `);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
