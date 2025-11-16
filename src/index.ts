import { config } from './config';
import { buildServer } from './server';
import { startScheduler, stopScheduler } from './jobs/scheduler';
import { disconnectDatabase } from './db/client';

/**
 * Main application entry point
 */
async function main() {
  try {
    console.log('='.repeat(60));
    console.log('🚀 Starting Stella Suche Application');
    console.log('='.repeat(60));
    console.log(`Environment: ${config.nodeEnv}`);
    console.log(`Port: ${config.port}`);
    console.log(`Stella URL: ${config.stellaJobsUrl}`);
    console.log(`Scrape Schedule: ${config.scrapeCronSchedule}`);
    console.log('='.repeat(60));

    // Build and start Fastify server
    const server = await buildServer();

    await server.listen({
      port: config.port,
      host: '0.0.0.0', // Listen on all network interfaces
    });

    console.log(`✅ Server started successfully on http://localhost:${config.port}`);
    console.log('');
    console.log('Available endpoints:');
    console.log(`  - GET  http://localhost:${config.port}/`);
    console.log(`  - GET  http://localhost:${config.port}/health`);
    console.log(`  - GET  http://localhost:${config.port}/api/jobs`);
    console.log(`  - GET  http://localhost:${config.port}/api/jobs/stats`);
    console.log(`  - GET  http://localhost:${config.port}/api/jobs/:id`);
    console.log(`  - GET  http://localhost:${config.port}/api/alerts`);
    console.log(`  - POST http://localhost:${config.port}/api/alerts`);
    console.log(`  - POST http://localhost:${config.port}/api/alerts/process`);
    console.log('');

    // Start the scheduler for automated scraping
    console.log('⏰ Starting job scheduler...');
    startScheduler();
    console.log('');

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      console.log('');
      console.log(`\n${signal} received. Starting graceful shutdown...`);

      try {
        // Stop scheduler
        console.log('Stopping scheduler...');
        stopScheduler();

        // Close server
        console.log('Closing server...');
        await server.close();

        // Disconnect database
        console.log('Disconnecting database...');
        await disconnectDatabase();

        console.log('✅ Graceful shutdown completed');
        process.exit(0);
      } catch (error) {
        console.error('❌ Error during shutdown:', error);
        process.exit(1);
      }
    };

    // Handle shutdown signals
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

    // Handle uncaught errors
    process.on('uncaughtException', (error) => {
      console.error('❌ Uncaught Exception:', error);
      shutdown('UNCAUGHT_EXCEPTION');
    });

    process.on('unhandledRejection', (reason, promise) => {
      console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
      shutdown('UNHANDLED_REJECTION');
    });
  } catch (error) {
    console.error('❌ Failed to start application:', error);
    process.exit(1);
  }
}

// Start the application
main();
