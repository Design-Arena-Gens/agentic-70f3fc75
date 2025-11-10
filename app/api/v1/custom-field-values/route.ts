import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, created, badRequest, serverError } from '@/lib/api-response';
import { z } from 'zod';

export const runtime = 'nodejs';

const valueSchema = z.object({
  customFieldId: z.string().cuid(),
  entityId: z.string().min(1),
  value: z.any()
});

export async function GET() {
  try {
    const values = await prisma.customFieldValue.findMany({
      include: {
        customField: true
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 300
    });
    return ok(values);
  } catch (error) {
    console.error(error);
    return serverError('Unable to fetch custom field values');
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = valueSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const value = await prisma.customFieldValue.upsert({
      where: {
        customFieldId_entityId: {
          customFieldId: parsed.data.customFieldId,
          entityId: parsed.data.entityId
        }
      },
      update: {
        value: parsed.data.value as unknown as object
      },
      create: {
        customFieldId: parsed.data.customFieldId,
        entityId: parsed.data.entityId,
        value: parsed.data.value as unknown as object
      },
      include: {
        customField: true
      }
    });

    return created(value);
  } catch (error) {
    console.error(error);
    return serverError('Unable to upsert custom field value');
  }
}
