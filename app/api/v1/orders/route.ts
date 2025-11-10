import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, created, badRequest, serverError } from '@/lib/api-response';
import { z } from 'zod';

export const runtime = 'nodejs';

const orderSchema = z.object({
  orderNumber: z.string().min(3),
  customerRef: z.string().optional(),
  pickupDate: z.string().datetime().optional(),
  deliveryDate: z.string().datetime().optional(),
  amount: z.number().nonnegative().optional(),
  status: z.enum(['PENDING', 'CONFIRMED', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional()
});

export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      include: {
        shipments: {
          orderBy: { createdAt: 'desc' }
        },
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 100
    });
    return ok(orders);
  } catch (error) {
    console.error(error);
    return serverError('Unable to fetch orders');
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = orderSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const order = await prisma.order.create({
      data: {
        ...parsed.data,
        pickupDate: parsed.data.pickupDate ? new Date(parsed.data.pickupDate) : undefined,
        deliveryDate: parsed.data.deliveryDate ? new Date(parsed.data.deliveryDate) : undefined
      }
    });

    return created(order);
  } catch (error) {
    console.error(error);
    return serverError('Unable to create order');
  }
}
