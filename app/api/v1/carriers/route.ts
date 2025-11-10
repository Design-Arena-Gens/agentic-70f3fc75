import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, created, badRequest, serverError } from '@/lib/api-response';
import { z } from 'zod';

export const runtime = 'nodejs';

const carrierSchema = z.object({
  name: z.string().min(3),
  modes: z.array(z.enum(['AIR', 'SEA', 'RAIL', 'ROAD'])).min(1),
  apiCredentials: z.record(z.any()).optional(),
  rateCards: z.record(z.any()).optional(),
  performanceMetrics: z.record(z.any()).optional()
});

export async function GET() {
  try {
    const carriers = await prisma.carrier.findMany({
      include: {
        shipments: true
      },
      orderBy: { name: 'asc' }
    });
    return ok(carriers);
  } catch (error) {
    console.error(error);
    return serverError('Unable to fetch carriers');
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = carrierSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const carrier = await prisma.carrier.create({
      data: parsed.data,
      include: {
        shipments: true
      }
    });

    return created(carrier);
  } catch (error) {
    console.error(error);
    return serverError('Unable to create carrier');
  }
}
