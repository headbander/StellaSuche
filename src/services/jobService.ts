import { Job } from '@prisma/client';
import { prisma } from '../db/client';
import { ScrapedJob, JobSearchCriteria } from '../types/job';

/**
 * Service for managing job data
 */
export class JobService {
  /**
   * Upsert jobs from scraping results
   * Creates new jobs or updates existing ones based on externalId
   */
  async upsertJobs(scrapedJobs: ScrapedJob[]): Promise<{ new: number; updated: number }> {
    let newCount = 0;
    let updatedCount = 0;

    for (const job of scrapedJobs) {
      const existing = await prisma.job.findUnique({
        where: { externalId: job.externalId },
      });

      if (existing) {
        // Update existing job
        await prisma.job.update({
          where: { externalId: job.externalId },
          data: {
            title: job.title,
            school: job.school,
            city: job.city,
            subject: job.subject,
            url: job.url,
            lastSeen: new Date(),
            isActive: true,
            rawHtml: job.rawHtml,
          },
        });
        updatedCount++;
      } else {
        // Create new job
        await prisma.job.create({
          data: {
            externalId: job.externalId,
            title: job.title,
            school: job.school,
            city: job.city,
            subject: job.subject,
            url: job.url,
            firstSeen: new Date(),
            lastSeen: new Date(),
            isActive: true,
            rawHtml: job.rawHtml,
          },
        });
        newCount++;
      }
    }

    return { new: newCount, updated: updatedCount };
  }

  /**
   * Mark jobs as inactive if they weren't seen in the latest scrape
   */
  async markInactiveJobs(scrapedExternalIds: string[]): Promise<number> {
    const result = await prisma.job.updateMany({
      where: {
        externalId: {
          notIn: scrapedExternalIds,
        },
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });

    return result.count;
  }

  /**
   * Search for jobs based on criteria
   */
  async searchJobs(criteria: JobSearchCriteria): Promise<Job[]> {
    const where: any = {};

    // Active status filter
    if (criteria.isActive !== undefined) {
      where.isActive = criteria.isActive;
    } else {
      // Default to active jobs only
      where.isActive = true;
    }

    // Subject filter
    if (criteria.subject) {
      where.subject = {
        contains: criteria.subject,
        mode: 'insensitive',
      };
    }

    // City filter
    if (criteria.city) {
      where.city = {
        contains: criteria.city,
        mode: 'insensitive',
      };
    }

    // Text search (searches in title and school)
    if (criteria.text) {
      where.OR = [
        { title: { contains: criteria.text, mode: 'insensitive' } },
        { school: { contains: criteria.text, mode: 'insensitive' } },
      ];
    }

    // Date filter - jobs first seen after a certain date
    if (criteria.isNewSince) {
      where.firstSeen = {
        gte: criteria.isNewSince,
      };
    } else if (criteria.days) {
      // Alternative: jobs from last N days
      const sinceDate = new Date();
      sinceDate.setDate(sinceDate.getDate() - criteria.days);
      where.firstSeen = {
        gte: sinceDate,
      };
    }

    return prisma.job.findMany({
      where,
      orderBy: {
        firstSeen: 'desc',
      },
    });
  }

  /**
   * Get a single job by ID
   */
  async getJobById(id: number): Promise<Job | null> {
    return prisma.job.findUnique({
      where: { id },
    });
  }

  /**
   * Get all jobs
   */
  async getAllJobs(): Promise<Job[]> {
    return prisma.job.findMany({
      where: { isActive: true },
      orderBy: { firstSeen: 'desc' },
    });
  }

  /**
   * Get statistics about jobs
   */
  async getStatistics(): Promise<{
    total: number;
    active: number;
    inactive: number;
    addedToday: number;
  }> {
    const [total, active, inactive, addedToday] = await Promise.all([
      prisma.job.count(),
      prisma.job.count({ where: { isActive: true } }),
      prisma.job.count({ where: { isActive: false } }),
      prisma.job.count({
        where: {
          firstSeen: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
    ]);

    return { total, active, inactive, addedToday };
  }
}

// Export singleton instance
export const jobService = new JobService();
