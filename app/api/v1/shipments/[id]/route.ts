import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, noContent, notFound, badRequest, serverError } from '@/lib/api-response';
import { z } from 'zod';
import { trackingQueue } from '@/lib/queues';

export const runtime = 'nodejs';

const shipmentUpdateSchema = z.object({
  origin: z.string().min(2).optional(),
  destination: z.string().min(2).optional(),
  carrierId: z.string().optional(),
  mode: z.enum(['AIR', 'SEA', 'RAIL', 'ROAD']).optional(),
  trackingStatus: z.string().min(2).optional(),
  weightKg: z.number().optional(),
  gpsCoordinates: z
    .object({
      lat: z.number(),
      lng: z.number()
    })
    .array()
    .optional(),
  milestones: z.array(z.record(z.string(), z.any())).optional(),
  eta: z.string().datetime().optional(),
  actualDelivery: z.string().datetime().optional()
});

interface RouteContext {
  params: {
    id: string;
  };
}

export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    const shipment = await prisma.shipment.findUnique({
      where: { id: params.id },
      include: {
        order: true,
        carrier: true
      }
    });

    if (!shipment) {
      return notFound('Shipment not found');
    }

    return ok(shipment);
  } catch (error) {
    console.error(error);
    return serverError('Unable to fetch shipment');
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const body = await request.json();
    const parsed = shipmentUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const shipment = await prisma.shipment.update({
      where: { id: params.id },
      data: {
        ...parsed.data,
        eta: parsed.data.eta ? new Date(parsed.data.eta) : undefined,
        actualDelivery: parsed.data.actualDelivery ? new Date(parsed.data.actualDelivery) : undefined
      },
      include: {
        order: true,
        carrier: true
      }
    });

    if (parsed.data.trackingStatus) {
      await trackingQueue?.add('tracking-update', {
        shipmentId: shipment.id,
        status: shipment.trackingStatus
      });
    }

    return ok(shipment);
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message.includes('Record to update not found')) {
      return notFound('Shipment not found');
    }
    return serverError('Unable to update shipment');
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    await prisma.shipment.delete({
      where: { id: params.id }
    });
    return noContent();
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message.includes('Record to delete does not exist')) {
      return notFound('Shipment not found');
    }
    return serverError('Unable to delete shipment');
  }
}
