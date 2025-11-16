/**
 * Type definitions for job-related data structures
 */

/**
 * Represents a job scraped from the Stella NRW portal
 * This is the raw data format before saving to database
 */
export interface ScrapedJob {
  externalId: string; // Unique identifier from Stella (job ID or derived from URL)
  title: string; // Position title
  school?: string; // School name
  city?: string; // Location/City
  subject?: string; // Subject area (e.g., "Mathematik", "Deutsch", "Englisch")
  url: string; // Direct link to job posting
  rawHtml?: string; // Optional: raw HTML for debugging or additional parsing
}

/**
 * Search criteria for filtering jobs
 */
export interface JobSearchCriteria {
  text?: string; // Free text search (title, school, etc.)
  subject?: string; // Filter by subject
  city?: string; // Filter by city
  isActive?: boolean; // Filter by active status
  isNewSince?: Date; // Only jobs first seen after this date
  days?: number; // Alternative to isNewSince: jobs from last N days
}

/**
 * Alert criteria stored in the database
 * This is stored as JSON in the Alert.criteria field
 */
export interface AlertCriteria {
  subject?: string;
  city?: string;
  text?: string;
  [key: string]: string | undefined; // Allow additional custom fields
}

/**
 * Scraper statistics/results
 */
export interface ScrapeResult {
  totalScraped: number;
  newJobs: number;
  updatedJobs: number;
  inactiveJobs: number;
  duration: number; // milliseconds
  timestamp: Date;
  errors?: string[];
}
