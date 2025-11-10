import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { created, badRequest, serverError } from '@/lib/api-response';
import { CredentialsSchema, hashPassword } from '@/lib/auth';
import { z } from 'zod';

export const runtime = 'nodejs';

const registerSchema = CredentialsSchema.extend({
  name: z.string().min(2).optional(),
  role: z.enum(['ADMIN', 'MANAGER', 'ANALYST']).optional()
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email }
    });

    if (existing) {
      return badRequest('User already exists');
    }

    const password = await hashPassword(parsed.data.password);

    const user = await prisma.user.create({
      data: {
        email: parsed.data.email,
        name: parsed.data.name,
        password,
        role: parsed.data.role ?? 'ANALYST'
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true
      }
    });

    return created(user);
  } catch (error) {
    console.error(error);
    return serverError('Unable to register user');
  }
}
