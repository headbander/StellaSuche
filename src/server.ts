import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import formbody from '@fastify/formbody';
import { jobRoutes } from './routes/jobs';
import { alertRoutes } from './routes/alerts';

/**
 * Build and configure Fastify server
 */
export async function buildServer(): Promise<FastifyInstance> {
  const fastify = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'development' ? 'info' : 'warn',
      transport:
        process.env.NODE_ENV === 'development'
          ? {
              target: 'pino-pretty',
              options: {
                translateTime: 'HH:MM:ss Z',
                ignore: 'pid,hostname',
              },
            }
          : undefined,
    },
  });

  // Register plugins
  await fastify.register(cors, {
    origin: true, // Allow all origins in development - configure for production
    credentials: true,
  });

  await fastify.register(formbody);

  // Health check endpoint
  fastify.get('/health', async () => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  });

  // API information endpoint
  fastify.get('/', async () => {
    return {
      name: 'Stella Suche API',
      version: '1.0.0',
      description: 'Job scraper and search platform for Stella NRW teaching positions',
      endpoints: {
        health: '/health',
        jobs: '/api/jobs',
        alerts: '/api/alerts',
        stats: '/api/jobs/stats',
      },
    };
  });

  // Register API routes
  await fastify.register(jobRoutes, { prefix: '/api/jobs' });
  await fastify.register(alertRoutes, { prefix: '/api/alerts' });

  // 404 handler
  fastify.setNotFoundHandler((request, reply) => {
    reply.status(404).send({
      success: false,
      error: 'Route not found',
      path: request.url,
    });
  });

  // Global error handler
  fastify.setErrorHandler((error, request, reply) => {
    fastify.log.error(error);

    reply.status(error.statusCode || 500).send({
      success: false,
      error: error.message || 'Internal Server Error',
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
    });
  });

  return fastify;
}
