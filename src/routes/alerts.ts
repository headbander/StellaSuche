import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { alertService } from '../services/alertService';
import { AlertCriteria } from '../types/job';

/**
 * Create alert request schema
 */
const CreateAlertSchema = z.object({
  email: z.string().email('Invalid email address'),
  criteria: z.object({
    subject: z.string().optional(),
    city: z.string().optional(),
    text: z.string().optional(),
  }),
});

type CreateAlertBody = z.infer<typeof CreateAlertSchema>;

/**
 * Get alerts by email query schema
 */
const GetAlertsByEmailSchema = z.object({
  email: z.string().email('Invalid email address').optional(),
});

type GetAlertsByEmailQuery = z.infer<typeof GetAlertsByEmailSchema>;

/**
 * Alert ID parameter schema
 */
const AlertIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

type AlertIdParam = z.infer<typeof AlertIdParamSchema>;

/**
 * Register alert-related routes
 */
export async function alertRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * GET /api/alerts
   * Get all alerts or filter by email
   */
  fastify.get(
    '/',
    async (
      request: FastifyRequest<{ Querystring: GetAlertsByEmailQuery }>,
      reply: FastifyReply
    ) => {
      try {
        const query = GetAlertsByEmailSchema.parse(request.query);

        const alerts = query.email
          ? await alertService.getAlertsByEmail(query.email)
          : await alertService.getAllAlerts();

        return reply.send({
          success: true,
          count: alerts.length,
          data: alerts.map((alert) => ({
            ...alert,
            criteria: JSON.parse(alert.criteria),
          })),
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.status(400).send({
            success: false,
            error: 'Invalid query parameters',
            details: error.errors,
          });
        }

        console.error('[AlertRoutes] Error fetching alerts:', error);
        return reply.status(500).send({
          success: false,
          error: 'Failed to fetch alerts',
        });
      }
    }
  );

  /**
   * GET /api/alerts/:id
   * Get a single alert by ID
   */
  fastify.get(
    '/:id',
    async (
      request: FastifyRequest<{ Params: AlertIdParam }>,
      reply: FastifyReply
    ) => {
      try {
        const params = AlertIdParamSchema.parse(request.params);
        const alert = await alertService.getAlertById(params.id);

        if (!alert) {
          return reply.status(404).send({
            success: false,
            error: 'Alert not found',
          });
        }

        return reply.send({
          success: true,
          data: {
            ...alert,
            criteria: JSON.parse(alert.criteria),
          },
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.status(400).send({
            success: false,
            error: 'Invalid alert ID',
            details: error.errors,
          });
        }

        console.error('[AlertRoutes] Error fetching alert:', error);
        return reply.status(500).send({
          success: false,
          error: 'Failed to fetch alert',
        });
      }
    }
  );

  /**
   * POST /api/alerts
   * Create a new alert
   */
  fastify.post(
    '/',
    async (
      request: FastifyRequest<{ Body: CreateAlertBody }>,
      reply: FastifyReply
    ) => {
      try {
        const body = CreateAlertSchema.parse(request.body);

        const alert = await alertService.createAlert(body.email, body.criteria as AlertCriteria);

        return reply.status(201).send({
          success: true,
          message: 'Alert created successfully',
          data: {
            ...alert,
            criteria: JSON.parse(alert.criteria),
          },
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.status(400).send({
            success: false,
            error: 'Invalid request body',
            details: error.errors,
          });
        }

        console.error('[AlertRoutes] Error creating alert:', error);
        return reply.status(500).send({
          success: false,
          error: 'Failed to create alert',
        });
      }
    }
  );

  /**
   * DELETE /api/alerts/:id
   * Delete an alert
   */
  fastify.delete(
    '/:id',
    async (
      request: FastifyRequest<{ Params: AlertIdParam }>,
      reply: FastifyReply
    ) => {
      try {
        const params = AlertIdParamSchema.parse(request.params);

        // Check if alert exists
        const alert = await alertService.getAlertById(params.id);
        if (!alert) {
          return reply.status(404).send({
            success: false,
            error: 'Alert not found',
          });
        }

        await alertService.deleteAlert(params.id);

        return reply.send({
          success: true,
          message: 'Alert deleted successfully',
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.status(400).send({
            success: false,
            error: 'Invalid alert ID',
            details: error.errors,
          });
        }

        console.error('[AlertRoutes] Error deleting alert:', error);
        return reply.status(500).send({
          success: false,
          error: 'Failed to delete alert',
        });
      }
    }
  );

  /**
   * POST /api/alerts/process
   * Manually trigger alert processing (for testing)
   */
  fastify.post('/process', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await alertService.processAlerts();

      return reply.send({
        success: true,
        message: 'Alerts processed successfully',
        data: result,
      });
    } catch (error) {
      console.error('[AlertRoutes] Error processing alerts:', error);
      return reply.status(500).send({
        success: false,
        error: 'Failed to process alerts',
      });
    }
  });
}
