import cron from 'node-cron';
import { config } from '../config';
import { runStellaScrape } from '../scraper/stellaScraper';
import { alertService } from '../services/alertService';

/**
 * Scheduler for automated tasks
 */
export class Scheduler {
  private scrapeTask: cron.ScheduledTask | null = null;
  private isRunning = false;

  /**
   * Start the scheduler
   */
  start(): void {
    if (this.isRunning) {
      console.log('[Scheduler] Already running');
      return;
    }

    console.log(`[Scheduler] Starting with cron schedule: ${config.scrapeCronSchedule}`);

    // Validate cron expression
    if (!cron.validate(config.scrapeCronSchedule)) {
      console.error('[Scheduler] Invalid cron expression:', config.scrapeCronSchedule);
      return;
    }

    // Schedule daily scraping and alert processing
    this.scrapeTask = cron.schedule(
      config.scrapeCronSchedule,
      async () => {
        console.log('[Scheduler] Starting scheduled scrape and alert processing...');

        try {
          // Step 1: Scrape jobs
          console.log('[Scheduler] Running job scraper...');
          const scrapeResult = await runStellaScrape();
          console.log('[Scheduler] Scrape completed:', {
            total: scrapeResult.totalScraped,
            new: scrapeResult.newJobs,
            updated: scrapeResult.updatedJobs,
            inactive: scrapeResult.inactiveJobs,
            duration: `${scrapeResult.duration}ms`,
          });

          // Step 2: Process alerts and send notifications
          console.log('[Scheduler] Processing alerts...');
          const alertResult = await alertService.processAlerts();
          console.log('[Scheduler] Alert processing completed:', alertResult);

          console.log('[Scheduler] Scheduled task completed successfully');
        } catch (error) {
          console.error('[Scheduler] Error during scheduled task:', error);
        }
      },
      {
        timezone: 'Europe/Berlin', // NRW timezone
      }
    );

    this.isRunning = true;
    console.log('[Scheduler] Started successfully');
    console.log(
      `[Scheduler] Next run: ${this.scrapeTask.nextDate()?.toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })}`
    );
  }

  /**
   * Stop the scheduler
   */
  stop(): void {
    if (this.scrapeTask) {
      this.scrapeTask.stop();
      this.scrapeTask = null;
      this.isRunning = false;
      console.log('[Scheduler] Stopped');
    }
  }

  /**
   * Run scrape and alert processing immediately (for testing)
   */
  async runNow(): Promise<void> {
    console.log('[Scheduler] Running scrape and alert processing immediately...');

    try {
      const scrapeResult = await runStellaScrape();
      console.log('[Scheduler] Scrape result:', scrapeResult);

      const alertResult = await alertService.processAlerts();
      console.log('[Scheduler] Alert result:', alertResult);
    } catch (error) {
      console.error('[Scheduler] Error during manual run:', error);
      throw error;
    }
  }

  /**
   * Get scheduler status
   */
  getStatus(): {
    isRunning: boolean;
    cronSchedule: string;
    nextRun: string | null;
  } {
    return {
      isRunning: this.isRunning,
      cronSchedule: config.scrapeCronSchedule,
      nextRun: this.scrapeTask?.nextDate()?.toISOString() || null,
    };
  }
}

// Export singleton instance
export const scheduler = new Scheduler();

/**
 * Start the scheduler
 */
export function startScheduler(): void {
  scheduler.start();
}

/**
 * Stop the scheduler
 */
export function stopScheduler(): void {
  scheduler.stop();
}
