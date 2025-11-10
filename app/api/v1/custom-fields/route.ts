import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, created, badRequest, serverError } from '@/lib/api-response';
import { z } from 'zod';

export const runtime = 'nodejs';

const customFieldSchema = z.object({
  name: z.string().min(2),
  key: z.string().min(2),
  entity: z.enum(['ORDER', 'SHIPMENT', 'CARRIER', 'INVENTORY']),
  fieldType: z.enum(['TEXT', 'NUMBER', 'DATE', 'BOOLEAN', 'JSON']),
  isRequired: z.boolean().optional(),
  metadata: z.record(z.any()).optional()
});

export async function GET() {
  try {
    const fields = await prisma.customField.findMany({
      include: {
        values: true
      }
    });
    return ok(fields);
  } catch (error) {
    console.error(error);
    return serverError('Unable to fetch custom fields');
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = customFieldSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const field = await prisma.customField.create({
      data: parsed.data
    });

    return created(field);
  } catch (error) {
    console.error(error);
    return serverError('Unable to create custom field');
  }
}
