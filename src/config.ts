import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file
dotenv.config();

interface Config {
  // Server configuration
  port: number;
  nodeEnv: string;

  // Database
  databaseUrl: string;

  // Stella NRW Portal
  stellaBaseUrl: string;
  stellaJobsUrl: string;

  // Scraping configuration
  scraperHeadless: boolean;
  scraperTimeout: number;

  // Email configuration
  mail: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
    from: string;
  };

  // Scheduler configuration
  scrapeCronSchedule: string;
}

const getEnv = (key: string, defaultValue?: string): string => {
  const value = process.env[key];
  if (!value && defaultValue === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value || defaultValue!;
};

const getEnvNumber = (key: string, defaultValue: number): number => {
  const value = process.env[key];
  if (!value) return defaultValue;
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a number`);
  }
  return parsed;
};

const getEnvBoolean = (key: string, defaultValue: boolean): boolean => {
  const value = process.env[key];
  if (!value) return defaultValue;
  return value.toLowerCase() === 'true';
};

export const config: Config = {
  port: getEnvNumber('PORT', 3000),
  nodeEnv: getEnv('NODE_ENV', 'development'),

  databaseUrl: getEnv('DATABASE_URL', 'file:./dev.db'),

  stellaBaseUrl: getEnv(
    'STELLA_BASE_URL',
    'https://www.schulministerium.nrw.de/BiPo/Stella/online'
  ),
  stellaJobsUrl: getEnv(
    'STELLA_JOBS_URL',
    'https://www.schulministerium.nrw.de/BiPo/Stella/online'
  ),

  scraperHeadless: getEnvBoolean('SCRAPER_HEADLESS', true),
  scraperTimeout: getEnvNumber('SCRAPER_TIMEOUT', 30000),

  mail: {
    host: getEnv('MAIL_HOST', 'smtp.example.com'),
    port: getEnvNumber('MAIL_PORT', 587),
    secure: getEnvBoolean('MAIL_SECURE', false),
    user: getEnv('MAIL_USER', 'your-email@example.com'),
    pass: getEnv('MAIL_PASS', 'your-password'),
    from: getEnv('MAIL_FROM', 'stella-alerts@example.com'),
  },

  scrapeCronSchedule: getEnv('SCRAPE_CRON_SCHEDULE', '0 5 * * *'),
};

export default config;
