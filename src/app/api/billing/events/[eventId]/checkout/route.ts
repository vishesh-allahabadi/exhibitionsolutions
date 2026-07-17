import { NextResponse } from 'next/server';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { stripe } from '@/lib/billing';
import { env } from '@/lib/env';
import { prisma } from '@/lib/prisma';
import { withRequestLog } from '@/lib/telemetry';

export async function POST(request: Request, context: { params: Promise<{ eventId: string }> }) {
  return withRequestLog(request, '/api/billing/events/[eventId]/checkout', async () => {
    const organiser = await currentOrganiser();
    if (!organiser) return NextResponse.redirect(new URL('/organiser/login', request.url), { status: 303 });
    const { eventId } = await context.params;
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: { entitlement: true }
    });
    if (!event || !organiserCanAccessEvent(event, organiser.id)) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    if (!env.enableBilling || !env.stripeEventPassPriceId || !env.stripeSecretKey) {
      return NextResponse.json({ error: 'Checkout is not enabled for this environment' }, { status: 503 });
    }
    if (event.entitlement && ['ACTIVE', 'WAIVED'].includes(event.entitlement.status)) {
      return NextResponse.redirect(new URL(`/organiser/events/${event.id}/billing`, request.url), { status: 303 });
    }

    const session = await stripe().checkout.sessions.create({
      mode: 'payment',
      customer_email: organiser.email,
      client_reference_id: event.id,
      line_items: [{ price: env.stripeEventPassPriceId, quantity: 1 }],
      metadata: { eventId: event.id, organiserId: organiser.id },
      success_url: `${env.appUrl}/organiser/events/${event.id}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.appUrl}/organiser/events/${event.id}/billing/cancel`
    });
    await prisma.eventEntitlement.upsert({
      where: { eventId: event.id },
      update: {
        status: 'PENDING',
        provider: 'stripe',
        checkoutSessionId: session.id,
        priceId: env.stripeEventPassPriceId,
        reviewRequiredAt: null
      },
      create: {
        eventId: event.id,
        status: 'PENDING',
        provider: 'stripe',
        checkoutSessionId: session.id,
        priceId: env.stripeEventPassPriceId
      }
    });
    if (!session.url) return NextResponse.json({ error: 'Stripe did not return a checkout URL' }, { status: 502 });
    return NextResponse.redirect(session.url, { status: 303 });
  });
}
