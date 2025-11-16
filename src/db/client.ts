import { PrismaClient } from '@prisma/client';

/**
 * Singleton PrismaClient instance
 * This ensures we only have one database connection throughout the application
 */
class DatabaseClient {
  private static instance: PrismaClient;

  private constructor() {}

  public static getInstance(): PrismaClient {
    if (!DatabaseClient.instance) {
      DatabaseClient.instance = new PrismaClient({
        log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
      });
    }
    return DatabaseClient.instance;
  }

  public static async disconnect(): Promise<void> {
    if (DatabaseClient.instance) {
      await DatabaseClient.instance.$disconnect();
    }
  }
}

// Export the singleton instance
export const prisma = DatabaseClient.getInstance();

// Export disconnect method for graceful shutdown
export const disconnectDatabase = DatabaseClient.disconnect;
