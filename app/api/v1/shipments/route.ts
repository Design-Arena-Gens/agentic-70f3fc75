import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, created, badRequest, serverError } from '@/lib/api-response';
import { z } from 'zod';
import { trackingQueue } from '@/lib/queues';

export const runtime = 'nodejs';

const shipmentSchema = z.object({
  shipmentNumber: z.string().min(3),
  orderId: z.string().optional(),
  origin: z.string().min(2),
  destination: z.string().min(2),
  carrierId: z.string().optional(),
  mode: z.enum(['AIR', 'SEA', 'RAIL', 'ROAD']),
  trackingStatus: z.string().min(2),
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

export async function GET() {
  try {
    const shipments = await prisma.shipment.findMany({
      include: {
        order: true,
        carrier: true
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 200
    });
    return ok(shipments);
  } catch (error) {
    console.error(error);
    return serverError('Unable to fetch shipments');
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = shipmentSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const shipment = await prisma.shipment.create({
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

    await trackingQueue?.add('initial-status', {
      shipmentId: shipment.id,
      status: shipment.trackingStatus
    });

    return created(shipment);
  } catch (error) {
    console.error(error);
    return serverError('Unable to create shipment');
  }
}
