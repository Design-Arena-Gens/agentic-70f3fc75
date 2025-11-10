import { NextRequest } from 'next/server';
import { optimizationQueue } from '@/lib/queues';
import { ok, created, badRequest } from '@/lib/api-response';
import { z } from 'zod';

export const runtime = 'nodejs';

const optimizationRequestSchema = z.object({
  shipmentIds: z.array(z.string()).min(1),
  strategy: z.enum(['COST', 'CARBON', 'TIME']).default('TIME'),
  constraints: z.record(z.any()).optional()
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = optimizationRequestSchema.safeParse(body);

  if (!parsed.success) {
    return badRequest(parsed.error.message);
  }

  const job = await optimizationQueue?.add('optimize', parsed.data, {
    removeOnComplete: true,
    removeOnFail: true
  });

  if (!job) {
    return ok({
      message: 'Optimization queue disabled; run a worker to process this job.',
      payload: parsed.data
    });
  }

  return created({
    jobId: job.id,
    state: await job.getState()
  });
}
