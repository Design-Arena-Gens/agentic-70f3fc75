import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, noContent, notFound, badRequest, serverError } from '@/lib/api-response';
import { z } from 'zod';

export const runtime = 'nodejs';

const inventoryUpdateSchema = z.object({
  warehouse: z.string().min(2).optional(),
  quantity: z.number().int().nonnegative().optional(),
  safetyStock: z.number().int().nonnegative().optional(),
  reorderPoint: z.number().int().nonnegative().optional(),
  cost: z.number().nonnegative().optional()
});

interface RouteContext {
  params: {
    id: string;
  };
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const body = await request.json();
    const parsed = inventoryUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const item = await prisma.inventory.update({
      where: { id: params.id },
      data: parsed.data
    });

    return ok(item);
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message.includes('Record to update not found')) {
      return notFound('Inventory item not found');
    }
    return serverError('Unable to update inventory item');
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    await prisma.inventory.delete({
      where: { id: params.id }
    });
    return noContent();
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message.includes('Record to delete does not exist')) {
      return notFound('Inventory item not found');
    }
    return serverError('Unable to delete inventory item');
  }
}
