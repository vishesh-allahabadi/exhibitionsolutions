import { prisma } from './prisma';

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function normalizePhone(value: string) {
  return value.replace(/\D/g, '');
}

export async function visitorIdentityMatch(eventId: string, phone: string, email: string) {
  const normalizedPhone = normalizePhone(phone);
  const normalizedEmail = normalizeEmail(email);
  const [phoneMatch, emailMatch] = await Promise.all([
    prisma.visitor.findFirst({ where: { eventId, normalizedPhone } }),
    prisma.visitor.findFirst({ where: { eventId, normalizedEmail } })
  ]);

  if (!phoneMatch && !emailMatch) return { kind: 'new' as const, normalizedPhone, normalizedEmail };
  if (phoneMatch && emailMatch && phoneMatch.id === emailMatch.id) {
    return { kind: 'same' as const, visitor: phoneMatch, normalizedPhone, normalizedEmail };
  }
  return {
    kind: 'conflict' as const,
    primaryVisitor: phoneMatch || emailMatch,
    conflictingVisitor: phoneMatch && emailMatch && phoneMatch.id !== emailMatch.id ? emailMatch : null,
    normalizedPhone,
    normalizedEmail,
    matchFields: {
      phone: Boolean(phoneMatch),
      email: Boolean(emailMatch)
    }
  };
}

export async function recordDuplicateConflict(input: {
  eventId: string;
  name: string;
  phone: string;
  email: string;
  primaryVisitorId?: string;
  conflictingVisitorId?: string;
  matchFields: { phone: boolean; email: boolean };
}) {
  return prisma.duplicateReview.create({
    data: {
      eventId: input.eventId,
      primaryVisitorId: input.primaryVisitorId,
      conflictingVisitorId: input.conflictingVisitorId,
      candidateName: input.name,
      candidatePhoneLast4: normalizePhone(input.phone).slice(-4),
      candidateEmailDomain: normalizeEmail(input.email).split('@')[1] || null,
      matchFields: input.matchFields
    }
  });
}

export async function mergeDuplicateReview(reviewId: string, eventId: string) {
  return prisma.$transaction(async (tx) => {
    const review = await tx.duplicateReview.findFirst({
      where: { id: reviewId, eventId, status: 'OPEN' }
    });
    if (!review?.primaryVisitorId || !review.conflictingVisitorId) {
      throw new Error('This review does not contain two mergeable visitor records');
    }
    const primaryId = review.primaryVisitorId;
    const duplicateId = review.conflictingVisitorId;

    const duplicateLeads = await tx.lead.findMany({ where: { visitorId: duplicateId } });
    for (const lead of duplicateLeads) {
      const existing = await tx.lead.findUnique({
        where: { boothId_visitorId: { boothId: lead.boothId, visitorId: primaryId } }
      });
      if (existing) {
        await tx.leadNote.updateMany({ where: { leadId: lead.id }, data: { leadId: existing.id } });
        await tx.lead.update({
          where: { id: existing.id },
          data: {
            visitorNote: existing.visitorNote || lead.visitorNote,
            boothOwnerNote: existing.boothOwnerNote || lead.boothOwnerNote,
            lastInteractionAt: existing.lastInteractionAt > lead.lastInteractionAt ? existing.lastInteractionAt : lead.lastInteractionAt
          }
        });
        await tx.lead.delete({ where: { id: lead.id } });
      } else {
        await tx.lead.update({ where: { id: lead.id }, data: { visitorId: primaryId } });
      }
    }

    const [primaryCheckIn, duplicateCheckIn] = await Promise.all([
      tx.checkIn.findUnique({ where: { eventId_visitorId: { eventId, visitorId: primaryId } } }),
      tx.checkIn.findUnique({ where: { eventId_visitorId: { eventId, visitorId: duplicateId } } })
    ]);
    if (duplicateCheckIn) {
      if (primaryCheckIn) await tx.checkIn.delete({ where: { id: duplicateCheckIn.id } });
      else await tx.checkIn.update({ where: { id: duplicateCheckIn.id }, data: { visitorId: primaryId } });
    }

    await Promise.all([
      tx.visitorSession.updateMany({ where: { visitorId: duplicateId }, data: { visitorId: primaryId } }),
      tx.scan.updateMany({ where: { visitorId: duplicateId }, data: { visitorId: primaryId } }),
      tx.visitorAction.updateMany({ where: { visitorId: duplicateId }, data: { visitorId: primaryId } })
    ]);
    await tx.visitor.delete({ where: { id: duplicateId } });
    return tx.duplicateReview.update({
      where: { id: review.id },
      data: { status: 'MERGED', resolution: `Merged into visitor ${primaryId}`, resolvedAt: new Date() }
    });
  });
}
