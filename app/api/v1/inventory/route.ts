import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, created, badRequest, serverError } from '@/lib/api-response';
import { z } from 'zod';

export const runtime = 'nodejs';

const inventorySchema = z.object({
  sku: z.string().min(3),
  warehouse: z.string().min(2),
  quantity: z.number().int().nonnegative(),
  safetyStock: z.number().int().nonnegative().optional(),
  reorderPoint: z.number().int().nonnegative().optional(),
  cost: z.number().nonnegative().optional()
});

export async function GET() {
  try {
    const items = await prisma.inventory.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 200
    });
    return ok(items);
  } catch (error) {
    console.error(error);
    return serverError('Unable to fetch inventory');
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = inventorySchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const item = await prisma.inventory.create({
      data: {
        ...parsed.data,
        safetyStock: parsed.data.safetyStock ?? 0,
        reorderPoint: parsed.data.reorderPoint ?? 0
      }
    });

    return created(item);
  } catch (error) {
    console.error(error);
    return serverError('Unable to create inventory item');
  }
}
