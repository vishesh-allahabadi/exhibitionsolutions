import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { jwtVerify, SignJWT } from 'jose';
import { prisma } from './prisma';
import { env } from './env';
import { addDays, hashToken, randomToken } from './tokens';

const ORGANISER_COOKIE = 'es_org_session';
const VISITOR_COOKIE_PREFIX = 'es_visitor_';

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createOrganiserSession(organiserId: string) {
  const token = await new SignJWT({ type: 'organiser' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(organiserId)
    .setIssuedAt()
    .setExpirationTime('14d')
    .sign(new TextEncoder().encode(env.authSecret));
  const jar = await cookies();
  jar.set(ORGANISER_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 14
  });
}

export async function currentOrganiser() {
  const jar = await cookies();
  const token = jar.get(ORGANISER_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(env.authSecret), {
      algorithms: ['HS256']
    });
    if (payload.type !== 'organiser' || !payload.sub) return null;
    return prisma.organiser.findUnique({ where: { id: payload.sub } });
  } catch {
    return null;
  }
}

export async function currentAdmin() {
  const organiser = await currentOrganiser();
  return organiser?.role === 'ADMIN' ? organiser : null;
}

export async function clearOrganiserSession() {
  const jar = await cookies();
  jar.delete(ORGANISER_COOKIE);
}

export async function createVisitorSession(visitorId: string, eventId: string, eventSlug: string) {
  const token = randomToken('vis');
  const expiresAt = addDays(new Date(), 7);
  await prisma.visitorSession.create({
    data: {
      visitorId,
      eventId,
      sessionTokenHash: hashToken(token),
      expiresAt
    }
  });
  const jar = await cookies();
  jar.set(`${VISITOR_COOKIE_PREFIX}${eventSlug}`, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
}

export async function currentVisitorForEvent(eventSlug: string) {
  const jar = await cookies();
  const token = jar.get(`${VISITOR_COOKIE_PREFIX}${eventSlug}`)?.value;
  if (!token) return null;
  const session = await prisma.visitorSession.findFirst({
    where: {
      sessionTokenHash: hashToken(token),
      expiresAt: { gt: new Date() },
      visitor: { event: { slug: eventSlug } }
    },
    include: { visitor: true }
  });
  return session?.visitor ?? null;
}
