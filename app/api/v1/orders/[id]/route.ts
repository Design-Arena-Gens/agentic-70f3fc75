import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, noContent, notFound, badRequest, serverError } from '@/lib/api-response';
import { z } from 'zod';

export const runtime = 'nodejs';

const orderUpdateSchema = z.object({
  customerRef: z.string().optional(),
  pickupDate: z.string().datetime().optional(),
  deliveryDate: z.string().datetime().optional(),
  amount: z.number().nonnegative().optional(),
  status: z.enum(['PENDING', 'CONFIRMED', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional()
});

interface RouteContext {
  params: {
    id: string;
  };
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        shipments: true
      }
    });

    if (!order) {
      return notFound('Order not found');
    }

    return ok(order);
  } catch (error) {
    console.error(error);
    return serverError('Unable to fetch order');
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const body = await request.json();
    const parsed = orderUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const order = await prisma.order.update({
      where: { id: params.id },
      data: {
        ...parsed.data,
        pickupDate: parsed.data.pickupDate ? new Date(parsed.data.pickupDate) : undefined,
        deliveryDate: parsed.data.deliveryDate ? new Date(parsed.data.deliveryDate) : undefined
      }
    });

    return ok(order);
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message.includes('Record to update not found')) {
      return notFound('Order not found');
    }
    return serverError('Unable to update order');
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    await prisma.order.delete({
      where: { id: params.id }
    });
    return noContent();
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message.includes('Record to delete does not exist')) {
      return notFound('Order not found');
    }
    return serverError('Unable to delete order');
  }
}
