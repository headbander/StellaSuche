import { Alert, Job } from '@prisma/client';
import { prisma } from '../db/client';
import { AlertCriteria } from '../types/job';
import { emailService } from './emailService';
import { jobService } from './jobService';

/**
 * Service for managing job alerts and notifications
 */
export class AlertService {
  /**
   * Create a new alert
   */
  async createAlert(email: string, criteria: AlertCriteria): Promise<Alert> {
    return prisma.alert.create({
      data: {
        email,
        criteria: JSON.stringify(criteria),
        isActive: true,
      },
    });
  }

  /**
   * Get all alerts
   */
  async getAllAlerts(): Promise<Alert[]> {
    return prisma.alert.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get alerts for a specific email
   */
  async getAlertsByEmail(email: string): Promise<Alert[]> {
    return prisma.alert.findMany({
      where: {
        email,
        isActive: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get a single alert by ID
   */
  async getAlertById(id: number): Promise<Alert | null> {
    return prisma.alert.findUnique({
      where: { id },
    });
  }

  /**
   * Delete an alert
   */
  async deleteAlert(id: number): Promise<void> {
    await prisma.alert.update({
      where: { id },
      data: { isActive: false },
    });
  }

  /**
   * Check if a job matches the alert criteria
   */
  private jobMatchesCriteria(job: Job, criteria: AlertCriteria): boolean {
    // Check subject
    if (criteria.subject) {
      if (!job.subject || !job.subject.toLowerCase().includes(criteria.subject.toLowerCase())) {
        return false;
      }
    }

    // Check city
    if (criteria.city) {
      if (!job.city || !job.city.toLowerCase().includes(criteria.city.toLowerCase())) {
        return false;
      }
    }

    // Check text (searches in title and school)
    if (criteria.text) {
      const searchText = criteria.text.toLowerCase();
      const titleMatch = job.title.toLowerCase().includes(searchText);
      const schoolMatch = job.school?.toLowerCase().includes(searchText);
      if (!titleMatch && !schoolMatch) {
        return false;
      }
    }

    return true;
  }

  /**
   * Find matching jobs for an alert
   */
  async findMatchingJobs(alert: Alert): Promise<Job[]> {
    const criteria: AlertCriteria = JSON.parse(alert.criteria);

    // Get jobs that were first seen after the last notification
    // If no notification was sent yet, get jobs from the last 24 hours
    const sinceDate = alert.lastNotified || new Date(Date.now() - 24 * 60 * 60 * 1000);

    const jobs = await jobService.searchJobs({
      subject: criteria.subject,
      city: criteria.city,
      text: criteria.text,
      isNewSince: sinceDate,
      isActive: true,
    });

    // Additional filtering with custom criteria
    return jobs.filter((job) => this.jobMatchesCriteria(job, criteria));
  }

  /**
   * Process all alerts and send notifications
   * This should be called by the scheduler daily
   */
  async processAlerts(): Promise<{
    processed: number;
    sent: number;
    errors: number;
  }> {
    console.log('[AlertService] Processing alerts...');

    const alerts = await this.getAllAlerts();
    let processedCount = 0;
    let sentCount = 0;
    let errorCount = 0;

    for (const alert of alerts) {
      processedCount++;

      try {
        const matchingJobs = await this.findMatchingJobs(alert);

        if (matchingJobs.length > 0) {
          // Send email notification
          const criteria: AlertCriteria = JSON.parse(alert.criteria);
          await emailService.sendJobAlertEmail(alert.email, matchingJobs, criteria);

          // Update lastNotified timestamp
          await prisma.alert.update({
            where: { id: alert.id },
            data: { lastNotified: new Date() },
          });

          sentCount++;
          console.log(
            `[AlertService] Sent alert to ${alert.email} with ${matchingJobs.length} jobs`
          );
        } else {
          console.log(`[AlertService] No new matching jobs for alert ${alert.id}`);
        }
      } catch (error) {
        errorCount++;
        console.error(`[AlertService] Error processing alert ${alert.id}:`, error);
      }
    }

    console.log(
      `[AlertService] Processing complete: ${processedCount} alerts processed, ${sentCount} emails sent, ${errorCount} errors`
    );

    return { processed: processedCount, sent: sentCount, errors: errorCount };
  }
}

// Export singleton instance
export const alertService = new AlertService();
