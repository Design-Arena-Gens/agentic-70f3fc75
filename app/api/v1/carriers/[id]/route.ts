import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, noContent, notFound, badRequest, serverError } from '@/lib/api-response';
import { z } from 'zod';

export const runtime = 'nodejs';

const carrierUpdateSchema = z.object({
  modes: z.array(z.enum(['AIR', 'SEA', 'RAIL', 'ROAD'])).optional(),
  apiCredentials: z.record(z.any()).optional(),
  rateCards: z.record(z.any()).optional(),
  performanceMetrics: z.record(z.any()).optional()
});

interface RouteContext {
  params: {
    id: string;
  };
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const carrier = await prisma.carrier.findUnique({
      where: { id: params.id },
      include: {
        shipments: true
      }
    });

    if (!carrier) {
      return notFound('Carrier not found');
    }

    return ok(carrier);
  } catch (error) {
    console.error(error);
    return serverError('Unable to fetch carrier');
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const body = await request.json();
    const parsed = carrierUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const carrier = await prisma.carrier.update({
      where: { id: params.id },
      data: parsed.data,
      include: {
        shipments: true
      }
    });

    return ok(carrier);
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message.includes('Record to update not found')) {
      return notFound('Carrier not found');
    }
    return serverError('Unable to update carrier');
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    await prisma.carrier.delete({
      where: { id: params.id }
    });
    return noContent();
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message.includes('Record to delete does not exist')) {
      return notFound('Carrier not found');
    }
    return serverError('Unable to delete carrier');
  }
}
