import crypto from 'node:crypto';
import type Stripe from 'stripe';
import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import { stripe } from '@/lib/billing';
import { env } from '@/lib/env';
import { prisma } from '@/lib/prisma';
import { withRequestLog } from '@/lib/telemetry';

function referenceId(value: string | { id: string } | null) {
  return typeof value === 'string' ? value : value?.id || null;
}

export async function POST(request: Request) {
  return withRequestLog(request, '/api/webhooks/stripe', async () => {
    if (!env.stripeWebhookSecret || !env.stripeSecretKey) {
      return NextResponse.json({ error: 'Stripe webhooks are not configured' }, { status: 503 });
    }
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');
    if (!signature) return NextResponse.json({ error: 'Missing Stripe signature' }, { status: 400 });

    let stripeEvent: Stripe.Event;
    try {
      stripeEvent = stripe().webhooks.constructEvent(body, signature, env.stripeWebhookSecret);
    } catch {
      return NextResponse.json({ error: 'Invalid Stripe signature' }, { status: 400 });
    }

    try {
      const result = await prisma.$transaction(async (tx) => {
        const existing = await tx.stripeWebhookReceipt.findUnique({
          where: { stripeEventId: stripeEvent.id }
        });
        if (existing) return { duplicate: true };

        const receipt = await tx.stripeWebhookReceipt.create({
          data: {
            stripeEventId: stripeEvent.id,
            type: stripeEvent.type,
            payloadHash: crypto.createHash('sha256').update(body).digest('hex')
          }
        });
        let eventId: string | null = null;

        if (stripeEvent.type === 'checkout.session.completed') {
          const session = stripeEvent.data.object as Stripe.Checkout.Session;
          eventId = session.metadata?.eventId || session.client_reference_id || null;
          if (eventId) {
            await tx.eventEntitlement.upsert({
              where: { eventId },
              update: {
                status: 'ACTIVE',
                provider: 'stripe',
                providerCustomerId: referenceId(session.customer),
                checkoutSessionId: session.id,
                paymentIntentId: referenceId(session.payment_intent),
                priceId: env.stripeEventPassPriceId,
                amount: session.amount_total,
                currency: session.currency,
                paidAt: new Date(),
                reviewRequiredAt: null
              },
              create: {
                eventId,
                status: 'ACTIVE',
                provider: 'stripe',
                providerCustomerId: referenceId(session.customer),
                checkoutSessionId: session.id,
                paymentIntentId: referenceId(session.payment_intent),
                priceId: env.stripeEventPassPriceId,
                amount: session.amount_total,
                currency: session.currency,
                paidAt: new Date()
              }
            });
          }
        } else if (stripeEvent.type === 'charge.refunded') {
          const charge = stripeEvent.data.object as Stripe.Charge;
          const paymentIntentId = referenceId(charge.payment_intent);
          const entitlement = paymentIntentId
            ? await tx.eventEntitlement.findFirst({ where: { paymentIntentId } })
            : null;
          if (entitlement) {
            eventId = entitlement.eventId;
            await tx.eventEntitlement.update({
              where: { id: entitlement.id },
              data: { status: 'REFUNDED', reviewRequiredAt: new Date() }
            });
          }
        } else if (stripeEvent.type === 'charge.dispute.created') {
          const dispute = stripeEvent.data.object as Stripe.Dispute;
          const paymentIntentId = referenceId(dispute.payment_intent);
          const entitlement = paymentIntentId
            ? await tx.eventEntitlement.findFirst({ where: { paymentIntentId } })
            : null;
          if (entitlement) {
            eventId = entitlement.eventId;
            await tx.eventEntitlement.update({
              where: { id: entitlement.id },
              data: { status: 'DISPUTED', reviewRequiredAt: new Date() }
            });
          }
        }

        if (eventId) {
          await tx.stripeWebhookReceipt.update({ where: { id: receipt.id }, data: { eventId } });
        }
        return { duplicate: false };
      });
      return NextResponse.json({ received: true, duplicate: result.duplicate });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return NextResponse.json({ received: true, duplicate: true });
      }
      throw error;
    }
  });
}
