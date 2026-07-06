import { prisma } from './prisma';
import { syncLeadToSheet } from './sheets';
import { basicEmailShell, sendEmail } from './email';
import { absoluteUrl } from './qr';

export async function createOrUpdateLead(input: {
  eventId: string;
  boothId: string;
  visitorId: string;
  sourceMethod: 'VISITOR_SHARED' | 'BOOTH_BADGE_SCAN';
  visitorNote?: string;
  boothOwnerNote?: string;
}) {
  const lead = await prisma.lead.upsert({
    where: { boothId_visitorId: { boothId: input.boothId, visitorId: input.visitorId } },
    update: {
      lastInteractionAt: new Date(),
      visitorNote: input.visitorNote || undefined,
      boothOwnerNote: input.boothOwnerNote || undefined
    },
    create: input
  });

  await prisma.visitorAction.create({
    data: { eventId: input.eventId, boothId: input.boothId, visitorId: input.visitorId, actionType: 'LEAD_SAVED' }
  });

  await syncLeadToSheet(lead.id);

  const hydrated = await prisma.lead.findUnique({
    where: { id: lead.id },
    include: { visitor: true, booth: true, event: true }
  });

  if (hydrated) {
    await sendEmail({
      to: hydrated.booth.email,
      subject: `New lead from ${hydrated.event.name}: ${hydrated.visitor.name}`,
      html: basicEmailShell('New visitor lead', `
        <p><strong>${hydrated.visitor.name}</strong> from <strong>${hydrated.visitor.company}</strong> shared details with your booth.</p>
        <p>Phone: ${hydrated.visitor.phone}<br/>Email: ${hydrated.visitor.email}<br/>Designation: ${hydrated.visitor.designation}<br/>Interest: ${hydrated.visitor.interestCategory}</p>
        ${input.visitorNote ? `<p><strong>Visitor note:</strong> ${input.visitorNote}</p>` : ''}
        ${input.boothOwnerNote ? `<p><strong>Booth note:</strong> ${input.boothOwnerNote}</p>` : ''}
        <p><a href="${absoluteUrl(`/booth/${hydrated.booth.magicAccessToken}`)}">Open booth dashboard</a></p>
      `),
      metadata: { leadId: lead.id, boothId: input.boothId }
    });

    await sendEmail({
      to: hydrated.visitor.email,
      subject: `${hydrated.booth.companyName} booth details from ${hydrated.event.name}`,
      html: basicEmailShell('Booth details saved', `
        <p>You exchanged details with <strong>${hydrated.booth.companyName}</strong>.</p>
        <p>Booth: ${hydrated.booth.boothNumber || 'Not assigned'}<br/>Contact: ${hydrated.booth.contactPerson}<br/>Phone: ${hydrated.booth.phone || '-'}<br/>Email: ${hydrated.booth.email}</p>
        ${hydrated.booth.catalogUrl ? `<p><a href="${hydrated.booth.catalogUrl}">Open catalog</a></p>` : ''}
      `),
      metadata: { leadId: lead.id, visitorId: input.visitorId }
    });
  }

  return lead;
}
