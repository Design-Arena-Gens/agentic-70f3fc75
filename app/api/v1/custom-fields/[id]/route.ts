import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, noContent, notFound, badRequest, serverError } from '@/lib/api-response';
import { z } from 'zod';

export const runtime = 'nodejs';

const customFieldUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  isRequired: z.boolean().optional(),
  metadata: z.record(z.any()).optional()
});

interface RouteContext {
  params: {
    id: string;
  };
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const body = await request.json();
    const parsed = customFieldUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const field = await prisma.customField.update({
      where: { id: params.id },
      data: parsed.data
    });

    return ok(field);
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message.includes('Record to update not found')) {
      return notFound('Custom field not found');
    }
    return serverError('Unable to update custom field');
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    await prisma.customField.delete({
      where: { id: params.id }
    });
    return noContent();
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message.includes('Record to delete does not exist')) {
      return notFound('Custom field not found');
    }
    return serverError('Unable to delete custom field');
  }
}
