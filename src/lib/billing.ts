import Stripe from 'stripe';
import type { EntitlementStatus, OrganiserRole } from '@prisma/client';
import { env } from './env';

let stripeClient: Stripe | null = null;

export function stripe() {
  if (!env.stripeSecretKey) throw new Error('Stripe is not configured');
  stripeClient ||= new Stripe(env.stripeSecretKey);
  return stripeClient;
}

export function paidEntitlement(status?: EntitlementStatus | null) {
  return status === 'ACTIVE' || status === 'WAIVED';
}

export function eventPublishDecision(input: {
  entitlementStatus?: EntitlementStatus | null;
  organiserRole: OrganiserRole;
  mode?: string;
}) {
  const mode = input.mode || env.billingEnforcementMode;
  const entitled = paidEntitlement(input.entitlementStatus) || input.organiserRole === 'ADMIN';
  if (entitled || mode === 'off') return { allowed: true, shadowBlocked: false };
  if (mode === 'shadow') return { allowed: true, shadowBlocked: true };
  return { allowed: false, shadowBlocked: false };
}

export async function configuredEventPrice() {
  if (!env.enableBilling || !env.stripeEventPassPriceId || !env.stripeSecretKey) return null;
  return stripe().prices.retrieve(env.stripeEventPassPriceId);
}

export function formatStripePrice(price: Stripe.Price | null) {
  if (!price?.unit_amount || !price.currency) return null;
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: price.currency.toUpperCase(),
    maximumFractionDigits: price.unit_amount % 100 === 0 ? 0 : 2
  }).format(price.unit_amount / 100);
}
