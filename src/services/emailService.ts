import nodemailer, { Transporter } from 'nodemailer';
import { Job } from '@prisma/client';
import { config } from '../config';
import { AlertCriteria } from '../types/job';

/**
 * Service for sending email notifications
 */
export class EmailService {
  private transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.mail.host,
      port: config.mail.port,
      secure: config.mail.secure,
      auth: {
        user: config.mail.user,
        pass: config.mail.pass,
      },
    });
  }

  /**
   * Verify email configuration
   */
  async verify(): Promise<boolean> {
    try {
      await this.transporter.verify();
      console.log('[EmailService] Mail server connection verified');
      return true;
    } catch (error) {
      console.error('[EmailService] Mail server connection failed:', error);
      return false;
    }
  }

  /**
   * Generate HTML email content for job alert
   */
  private generateJobAlertHtml(jobs: Job[], criteria: AlertCriteria): string {
    const criteriaStr = Object.entries(criteria)
      .filter(([_, value]) => value)
      .map(([key, value]) => `${key}: "${value}"`)
      .join(', ');

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #0066cc; color: white; padding: 20px; text-align: center; }
    .job-card { border: 1px solid #ddd; margin: 15px 0; padding: 15px; border-radius: 5px; }
    .job-title { font-size: 18px; font-weight: bold; color: #0066cc; margin-bottom: 10px; }
    .job-details { margin: 5px 0; color: #666; }
    .job-link { display: inline-block; margin-top: 10px; padding: 8px 16px; background-color: #0066cc; color: white; text-decoration: none; border-radius: 3px; }
    .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Neue Stellenangebote bei Stella NRW</h1>
    </div>

    <p>Hallo,</p>
    <p>wir haben <strong>${jobs.length}</strong> neue Stellenangebote gefunden, die zu Ihrem Suchauftrag passen:</p>
    <p><strong>Suchkriterien:</strong> ${criteriaStr || 'Alle Stellen'}</p>

    ${jobs
      .map(
        (job) => `
    <div class="job-card">
      <div class="job-title">${job.title}</div>
      ${job.school ? `<div class="job-details">📚 Schule: ${job.school}</div>` : ''}
      ${job.city ? `<div class="job-details">📍 Ort: ${job.city}</div>` : ''}
      ${job.subject ? `<div class="job-details">📖 Fach: ${job.subject}</div>` : ''}
      <a href="${job.url}" class="job-link">Stellenangebot ansehen</a>
    </div>
    `
      )
      .join('')}

    <div class="footer">
      <p>Diese E-Mail wurde automatisch von Stella Suche generiert.</p>
      <p>Sie erhalten diese Benachrichtigung, weil Sie einen Suchauftrag erstellt haben.</p>
    </div>
  </div>
</body>
</html>
    `.trim();
  }

  /**
   * Generate plain text email content for job alert
   */
  private generateJobAlertText(jobs: Job[], criteria: AlertCriteria): string {
    const criteriaStr = Object.entries(criteria)
      .filter(([_, value]) => value)
      .map(([key, value]) => `${key}: "${value}"`)
      .join(', ');

    let text = `Neue Stellenangebote bei Stella NRW\n\n`;
    text += `Hallo,\n\n`;
    text += `wir haben ${jobs.length} neue Stellenangebote gefunden, die zu Ihrem Suchauftrag passen:\n`;
    text += `Suchkriterien: ${criteriaStr || 'Alle Stellen'}\n\n`;
    text += `---\n\n`;

    jobs.forEach((job, index) => {
      text += `${index + 1}. ${job.title}\n`;
      if (job.school) text += `   Schule: ${job.school}\n`;
      if (job.city) text += `   Ort: ${job.city}\n`;
      if (job.subject) text += `   Fach: ${job.subject}\n`;
      text += `   Link: ${job.url}\n\n`;
    });

    text += `---\n\n`;
    text += `Diese E-Mail wurde automatisch von Stella Suche generiert.\n`;
    text += `Sie erhalten diese Benachrichtigung, weil Sie einen Suchauftrag erstellt haben.\n`;

    return text;
  }

  /**
   * Send job alert email
   */
  async sendJobAlertEmail(
    email: string,
    jobs: Job[],
    criteria: AlertCriteria
  ): Promise<void> {
    const subject = `Stella NRW: ${jobs.length} neue ${jobs.length === 1 ? 'Stelle' : 'Stellen'} gefunden`;
    const html = this.generateJobAlertHtml(jobs, criteria);
    const text = this.generateJobAlertText(jobs, criteria);

    try {
      await this.transporter.sendMail({
        from: config.mail.from,
        to: email,
        subject,
        text,
        html,
      });

      console.log(`[EmailService] Alert email sent to ${email} with ${jobs.length} jobs`);
    } catch (error) {
      console.error(`[EmailService] Failed to send email to ${email}:`, error);
      throw error;
    }
  }

  /**
   * Send test email
   */
  async sendTestEmail(to: string): Promise<void> {
    await this.transporter.sendMail({
      from: config.mail.from,
      to,
      subject: 'Stella Suche - Test Email',
      text: 'Dies ist eine Test-E-Mail von Stella Suche. Ihr E-Mail-Service funktioniert!',
      html: '<p>Dies ist eine <strong>Test-E-Mail</strong> von Stella Suche. Ihr E-Mail-Service funktioniert!</p>',
    });

    console.log(`[EmailService] Test email sent to ${to}`);
  }
}

// Export singleton instance
export const emailService = new EmailService();
