import { NextRequest } from 'next/server';
import { ok, created, badRequest, serverError } from '@/lib/api-response';
import { z } from 'zod';
import { connectMongo } from '@/lib/mongoose';
import { TrackingEvent } from '@/models/tracking-event';

export const runtime = 'nodejs';

const trackingEventSchema = z.object({
  shipmentId: z.string().min(1),
  status: z.string().min(2),
  location: z.string().optional(),
  coordinates: z
    .object({
      lat: z.number(),
      lng: z.number()
    })
    .optional(),
  metadata: z.record(z.any()).optional(),
  happenedAt: z.string().datetime().optional()
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const shipmentId = searchParams.get('shipmentId');

    await connectMongo();

    const query = shipmentId ? { shipmentId } : {};
    const events = await TrackingEvent.find(query).sort({ happenedAt: -1 }).limit(100).lean();

    return ok(events);
  } catch (error) {
    console.error(error);
    return serverError('Unable to fetch tracking events');
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = trackingEventSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    await connectMongo();

    const event = await TrackingEvent.create({
      ...parsed.data,
      happenedAt: parsed.data.happenedAt ? new Date(parsed.data.happenedAt) : new Date()
    });

    return created(event);
  } catch (error) {
    console.error(error);
    return serverError('Unable to create tracking event');
  }
}
