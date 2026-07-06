import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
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
  const token = randomToken('org');
  const jar = await cookies();
  jar.set(ORGANISER_COOKIE, `${organiserId}.${token}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 14
  });
}

export async function currentOrganiser() {
  const jar = await cookies();
  const raw = jar.get(ORGANISER_COOKIE)?.value;
  const organiserId = raw?.split('.')[0];
  if (!organiserId) return null;
  return prisma.organiser.findUnique({ where: { id: organiserId } });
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
    where: { sessionTokenHash: hashToken(token), expiresAt: { gt: new Date() } },
    include: { visitor: true }
  });
  return session?.visitor ?? null;
}
