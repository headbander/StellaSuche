import { chromium, Browser, Page } from 'playwright';
import { config } from '../config';
import { ScrapedJob, ScrapeResult } from '../types/job';
import { jobService } from '../services/jobService';

/**
 * Stella NRW Job Portal Scraper
 *
 * This scraper uses Playwright to navigate the Stella portal and extract job postings.
 * The actual selectors and navigation logic need to be customized based on the real portal structure.
 *
 * TODO: Update the following after exploring the actual Stella portal:
 * 1. Job listing URL (update STELLA_JOBS_URL in .env)
 * 2. CSS selectors for job cards and details
 * 3. Pagination logic (if applicable)
 * 4. Cookie/session handling (if required)
 */
export class StellaScraper {
  private browser: Browser | null = null;

  /**
   * Initialize browser
   */
  private async initBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await chromium.launch({
        headless: config.scraperHeadless,
        timeout: config.scraperTimeout,
      });
    }
    return this.browser;
  }

  /**
   * Close browser
   */
  async closeBrowser(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  /**
   * Wait and accept cookies if present
   * TODO: Customize based on actual cookie banner structure
   */
  private async handleCookies(page: Page): Promise<void> {
    try {
      // Common cookie banner selectors - adjust based on actual site
      const cookieSelectors = [
        'button:has-text("Akzeptieren")',
        'button:has-text("Accept")',
        'button:has-text("Zustimmen")',
        '.cookie-accept',
        '#cookie-accept',
      ];

      for (const selector of cookieSelectors) {
        const button = await page.$(selector);
        if (button) {
          await button.click();
          console.log('[StellaScraper] Accepted cookies');
          await page.waitForTimeout(1000);
          break;
        }
      }
    } catch (error) {
      // Cookie handling is optional - continue even if it fails
      console.log('[StellaScraper] No cookie banner found or already accepted');
    }
  }

  /**
   * Extract job data from a job card element
   * TODO: Update selectors based on actual HTML structure
   */
  private async extractJobFromCard(page: Page, cardElement: any): Promise<ScrapedJob | null> {
    try {
      // TODO: Customize these selectors based on the actual Stella portal structure
      // These are generic examples - inspect the actual page to find the correct selectors

      const title =
        (await cardElement.$eval('.job-title', (el: Element) => el.textContent?.trim())) ||
        (await cardElement.$eval('h3', (el: Element) => el.textContent?.trim())) ||
        '';

      const school =
        (await cardElement.$eval('.job-school', (el: Element) => el.textContent?.trim()).catch(() => null)) ||
        null;

      const city =
        (await cardElement.$eval('.job-city', (el: Element) => el.textContent?.trim()).catch(() => null)) ||
        (await cardElement.$eval('.job-location', (el: Element) => el.textContent?.trim()).catch(() => null)) ||
        null;

      const subject =
        (await cardElement.$eval('.job-subject', (el: Element) => el.textContent?.trim()).catch(() => null)) ||
        null;

      const url =
        (await cardElement.$eval('a', (el: Element) => (el as HTMLAnchorElement).href).catch(() => '')) ||
        '';

      // Generate external ID from URL or other unique identifier
      // TODO: Adjust based on actual job ID structure
      const externalId = url.split('/').pop() || `job-${Date.now()}-${Math.random()}`;

      if (!title || !url) {
        console.warn('[StellaScraper] Skipping job card - missing title or URL');
        return null;
      }

      return {
        externalId,
        title,
        school: school || undefined,
        city: city || undefined,
        subject: subject || undefined,
        url,
      };
    } catch (error) {
      console.error('[StellaScraper] Error extracting job from card:', error);
      return null;
    }
  }

  /**
   * Scrape jobs from a single page
   * TODO: Update selectors and pagination logic
   */
  private async scrapePage(page: Page): Promise<ScrapedJob[]> {
    const jobs: ScrapedJob[] = [];

    try {
      // Wait for job listings to load
      // TODO: Update selector based on actual page structure
      await page.waitForSelector('.job-card, .job-listing, .stellenangebot', {
        timeout: 10000,
      }).catch(() => {
        console.warn('[StellaScraper] Job listing selector not found - check if page structure changed');
      });

      // Find all job cards
      // TODO: Update selector to match actual job card elements
      const jobCards = await page.$$('.job-card, .job-listing, .stellenangebot');

      console.log(`[StellaScraper] Found ${jobCards.length} job cards on page`);

      for (const card of jobCards) {
        const job = await this.extractJobFromCard(page, card);
        if (job) {
          jobs.push(job);
        }
      }
    } catch (error) {
      console.error('[StellaScraper] Error scraping page:', error);
    }

    return jobs;
  }

  /**
   * Main scraping function
   */
  async scrape(): Promise<ScrapeResult> {
    const startTime = Date.now();
    const allJobs: ScrapedJob[] = [];
    const errors: string[] = [];

    try {
      console.log('[StellaScraper] Starting scrape...');

      const browser = await this.initBrowser();
      const page = await browser.newPage();

      // Set user agent to avoid bot detection
      await page.setUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      );

      // Navigate to Stella jobs page
      console.log(`[StellaScraper] Navigating to ${config.stellaJobsUrl}`);
      await page.goto(config.stellaJobsUrl, {
        waitUntil: 'networkidle',
        timeout: config.scraperTimeout,
      });

      // Handle cookie consent
      await this.handleCookies(page);

      // Scrape first page
      const firstPageJobs = await this.scrapePage(page);
      allJobs.push(...firstPageJobs);

      // TODO: Implement pagination if the portal has multiple pages
      // Example pagination logic (customize based on actual site):
      /*
      let hasNextPage = true;
      let pageNum = 1;

      while (hasNextPage && pageNum < 10) { // Limit to 10 pages as safety
        const nextButton = await page.$('button.next-page, a.next-page');
        if (nextButton) {
          await nextButton.click();
          await page.waitForTimeout(2000);
          const pageJobs = await this.scrapePage(page);
          allJobs.push(...pageJobs);
          pageNum++;
        } else {
          hasNextPage = false;
        }
      }
      */

      console.log(`[StellaScraper] Scraped ${allJobs.length} total jobs`);

      // Save jobs to database
      const { new: newJobs, updated: updatedJobs } = await jobService.upsertJobs(allJobs);

      // Mark jobs as inactive if they weren't found in this scrape
      const scrapedIds = allJobs.map((job) => job.externalId);
      const inactiveCount = await jobService.markInactiveJobs(scrapedIds);

      const duration = Date.now() - startTime;

      console.log(`[StellaScraper] Scrape complete in ${duration}ms`);
      console.log(`[StellaScraper] New: ${newJobs}, Updated: ${updatedJobs}, Inactive: ${inactiveCount}`);

      return {
        totalScraped: allJobs.length,
        newJobs,
        updatedJobs,
        inactiveJobs: inactiveCount,
        duration,
        timestamp: new Date(),
        errors: errors.length > 0 ? errors : undefined,
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      errors.push(errorMsg);
      console.error('[StellaScraper] Fatal error during scraping:', error);

      return {
        totalScraped: allJobs.length,
        newJobs: 0,
        updatedJobs: 0,
        inactiveJobs: 0,
        duration: Date.now() - startTime,
        timestamp: new Date(),
        errors,
      };
    } finally {
      await this.closeBrowser();
    }
  }
}

/**
 * Standalone function to run scraper
 * Can be called from scheduler or run directly
 */
export async function runStellaScrape(): Promise<ScrapeResult> {
  const scraper = new StellaScraper();
  const result = await scraper.scrape();
  return result;
}

// Allow running this file directly for testing
if (require.main === module) {
  console.log('Running Stella scraper standalone...');
  runStellaScrape()
    .then((result) => {
      console.log('Scrape result:', result);
      process.exit(0);
    })
    .catch((error) => {
      console.error('Scrape failed:', error);
      process.exit(1);
    });
}
