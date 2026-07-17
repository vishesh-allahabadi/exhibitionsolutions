import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const slug = process.env.PILOT_EVENT_SLUG || 'bigdoor-controlled-pilot-2026';
const email = (process.env.PILOT_ORGANISER_EMAIL || 'pilot@bigdoor.ai').toLowerCase();
const generatedPassword = `Pilot-${crypto.randomBytes(10).toString('base64url')}!`;
const password = process.env.PILOT_ORGANISER_PASSWORD || generatedPassword;

if (process.env.NODE_ENV === 'production' && !process.env.PILOT_ORGANISER_PASSWORD) {
  throw new Error('PILOT_ORGANISER_PASSWORD is required in production');
}
if (password.length < 12) throw new Error('PILOT_ORGANISER_PASSWORD must be at least 12 characters');

const token = (prefix) => `${prefix}_${crypto.randomBytes(18).toString('base64url')}`;
const tokenHash = (value) => crypto.createHash('sha256').update(value).digest('hex');
const addDays = (date, days) => new Date(date.getTime() + days * 86400000);

try {
  const now = new Date();
  const organiser = await prisma.organiser.upsert({
    where: { email },
    update: {
      companyName: 'Bigdoor Ai Labs Pilot',
      contactPerson: 'Pilot Operator',
      passwordHash: await bcrypt.hash(password, 12),
      role: 'ADMIN'
    },
    create: {
      companyName: 'Bigdoor Ai Labs Pilot',
      contactPerson: 'Pilot Operator',
      email,
      phone: '+91 90000 00000',
      passwordHash: await bcrypt.hash(password, 12),
      role: 'ADMIN'
    }
  });

  const previous = await prisma.event.findUnique({ where: { slug } });
  if (previous) await prisma.event.delete({ where: { id: previous.id } });

  const event = await prisma.event.create({
    data: {
      organiserId: organiser.id,
      name: 'Bigdoor Exhibition Solutions Controlled Pilot',
      slug,
      venue: 'Bigdoor Pilot Hall',
      city: 'New Delhi',
      startDate: addDays(now, 7),
      endDate: addDays(now, 8),
      brandColor: '#0a63ff',
      contactEmail: email,
      contactPhone: '+91 90000 00000',
      consentText: 'By registering, I agree that my submitted details are shared only with booths I explicitly interact with during this controlled pilot.',
      status: 'LIVE',
      organiserAccessExpiresAt: addDays(now, 60),
      visitorFormEnabled: true,
      exhibitorFormEnabled: true
    }
  });

  const boothCredentials = [
    { qr: token('booth'), magic: token('magic') },
    { qr: token('booth'), magic: token('magic') }
  ];
  const booths = await Promise.all([
    prisma.booth.create({
      data: {
        eventId: event.id,
        boothNumber: 'P-01',
        companyName: 'Pilot Exhibitor Alpha',
        contactPerson: 'Asha Mehta',
        email: 'alpha@example.test',
        phone: '+91 91111 11111',
        category: 'Event Technology',
        profileDescription: 'Controlled pilot booth for visitor-led detail sharing.',
        boothQrToken: boothCredentials[0].qr,
        magicAccessTokenHash: tokenHash(boothCredentials[0].magic),
        status: 'QR_GENERATED',
        dashboardAccessExpiresAt: addDays(now, 38)
      }
    }),
    prisma.booth.create({
      data: {
        eventId: event.id,
        boothNumber: 'P-02',
        companyName: 'Pilot Exhibitor Beta',
        contactPerson: 'Rohan Shah',
        email: 'beta@example.test',
        phone: '+91 92222 22222',
        category: 'Exhibition Services',
        profileDescription: 'Controlled pilot booth for badge-scanner lead capture.',
        boothQrToken: boothCredentials[1].qr,
        magicAccessTokenHash: tokenHash(boothCredentials[1].magic),
        status: 'QR_GENERATED',
        dashboardAccessExpiresAt: addDays(now, 38)
      }
    })
  ]);

  const visitors = await Promise.all([
    ['Nisha Rao', '+91 93333 30001', 'nisha@example.test', 'Northstar Retail', 'Buyer', 'Mumbai', 'Event Technology'],
    ['Kabir Sen', '+91 93333 30002', 'kabir@example.test', 'ExpoWorks', 'Operations Manager', 'Bengaluru', 'Exhibition Services'],
    ['Meera Jain', '+91 93333 30003', 'meera@example.test', 'Fieldcraft', 'Founder', 'Delhi', 'Event Technology']
  ].map(([name, phone, visitorEmail, company, designation, city, interestCategory]) =>
    prisma.visitor.create({
      data: {
        eventId: event.id,
        name,
        phone,
        email: visitorEmail,
        normalizedPhone: phone.replace(/\D/g, ''),
        normalizedEmail: visitorEmail.toLowerCase(),
        company,
        designation,
        city,
        interestCategory,
        consentAccepted: true,
        badgeToken: token('badge'),
        source: 'FORM'
      }
    })
  ));

  await prisma.eventEntitlement.create({
    data: { eventId: event.id, status: 'WAIVED', provider: 'pilot' }
  });
  const staffToken = token('staff');
  const staff = await prisma.eventStaff.create({
    data: {
      eventId: event.id,
      name: 'Pilot Check-in Desk',
      role: 'CHECK_IN',
      accessTokenHash: tokenHash(staffToken),
      expiresAt: addDays(now, 10)
    }
  });
  await prisma.checkIn.create({
    data: { eventId: event.id, visitorId: visitors[0].id, staffId: staff.id, source: 'BADGE_SCAN' }
  });

  const firstLead = await prisma.lead.create({
    data: {
      eventId: event.id,
      boothId: booths[0].id,
      visitorId: visitors[0].id,
      sourceMethod: 'VISITOR_SHARED',
      visitorNote: 'Please send pilot pricing.',
      stage: 'QUALIFIED',
      nextFollowUpAt: addDays(now, 2)
    }
  });
  await prisma.leadNote.create({ data: { leadId: firstLead.id, body: 'Pilot follow-up assigned.' } });
  await prisma.lead.create({
    data: {
      eventId: event.id,
      boothId: booths[1].id,
      visitorId: visitors[1].id,
      sourceMethod: 'BOOTH_BADGE_SCAN',
      boothOwnerNote: 'Requested a follow-up demo.'
    }
  });
  await prisma.scan.createMany({
    data: [
      { eventId: event.id, boothId: booths[0].id, visitorId: visitors[0].id, scanType: 'BOOTH_QR' },
      { eventId: event.id, boothId: booths[1].id, visitorId: visitors[1].id, scanType: 'BADGE_QR' },
      { eventId: event.id, boothId: booths[0].id, visitorId: visitors[2].id, scanType: 'BOOTH_QR' }
    ]
  });

  console.log(JSON.stringify({
    organiserEmail: email,
    organiserPassword: process.env.PILOT_ORGANISER_PASSWORD ? '[provided via environment]' : password,
    eventSlug: event.slug,
    eventId: event.id,
    visitorRegistrationPath: `/e/${event.slug}/visitor-register`,
    exhibitorRegistrationPath: `/e/${event.slug}/exhibitor-register`,
    boothPath: `/e/${event.slug}/booth/${booths[0].boothQrToken}`,
    boothDashboardPath: `/booth/${boothCredentials[0].magic}`,
    staffCheckInPath: `/staff/${staffToken}/check-in`,
    visitorBadgePath: `/v/${visitors[0].badgeToken}`
  }, null, 2));
} finally {
  await prisma.$disconnect();
}
