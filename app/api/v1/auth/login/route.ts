import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ok, badRequest, serverError } from '@/lib/api-response';
import { CredentialsSchema, verifyPassword, signJwt } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = CredentialsSchema.safeParse(body);

    if (!parsed.success) {
      return badRequest(parsed.error.message);
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email }
    });

    if (!user) {
      return badRequest('Invalid credentials');
    }

    const valid = await verifyPassword(parsed.data.password, user.password);

    if (!valid) {
      return badRequest('Invalid credentials');
    }

    const token = signJwt({
      sub: user.id,
      email: user.email,
      scopes: [user.role]
    });

    return ok({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    console.error(error);
    return serverError('Unable to login');
  }
}
