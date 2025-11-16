import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { jobService } from '../services/jobService';

/**
 * Job search query parameters schema
 */
const JobSearchQuerySchema = z.object({
  text: z.string().optional(),
  subject: z.string().optional(),
  city: z.string().optional(),
  days: z.coerce.number().int().positive().optional(),
  isActive: z
    .string()
    .optional()
    .transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
});

type JobSearchQuery = z.infer<typeof JobSearchQuerySchema>;

/**
 * Job ID parameter schema
 */
const JobIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

type JobIdParam = z.infer<typeof JobIdParamSchema>;

/**
 * Register job-related routes
 */
export async function jobRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * GET /api/jobs
   * Search and filter jobs
   */
  fastify.get(
    '/',
    async (
      request: FastifyRequest<{ Querystring: JobSearchQuery }>,
      reply: FastifyReply
    ) => {
      try {
        const query = JobSearchQuerySchema.parse(request.query);

        const jobs = await jobService.searchJobs({
          text: query.text,
          subject: query.subject,
          city: query.city,
          days: query.days,
          isActive: query.isActive,
        });

        return reply.send({
          success: true,
          count: jobs.length,
          data: jobs,
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.status(400).send({
            success: false,
            error: 'Invalid query parameters',
            details: error.errors,
          });
        }

        console.error('[JobRoutes] Error searching jobs:', error);
        return reply.status(500).send({
          success: false,
          error: 'Failed to search jobs',
        });
      }
    }
  );

  /**
   * GET /api/jobs/stats
   * Get job statistics
   */
  fastify.get('/stats', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const stats = await jobService.getStatistics();

      return reply.send({
        success: true,
        data: stats,
      });
    } catch (error) {
      console.error('[JobRoutes] Error fetching statistics:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to fetch statistics',
      });
    }
  });

  /**
   * GET /api/jobs/:id
   * Get a single job by ID
   */
  fastify.get(
    '/:id',
    async (
      request: FastifyRequest<{ Params: JobIdParam }>,
      reply: FastifyReply
    ) => {
      try {
        const params = JobIdParamSchema.parse(request.params);
        const job = await jobService.getJobById(params.id);

        if (!job) {
          return reply.status(404).send({
            success: false,
            error: 'Job not found',
          });
        }

        return reply.send({
          success: true,
          data: job,
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.status(400).send({
            success: false,
            error: 'Invalid job ID',
            details: error.errors,
          });
        }

        console.error('[JobRoutes] Error fetching job:', error);
        return reply.status(500).send({
          success: false,
          error: 'Failed to fetch job',
        });
      }
    }
  );
}
