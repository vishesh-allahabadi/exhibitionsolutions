# Production Deployment Runbook

## Environment separation

- Use separate Neon databases and Vercel environment variables for Preview and Production.
- Keep preview integrations in sandbox accounts and production integrations disabled until verified.
- Never run pilot seed scripts against a customer production database.

## Preflight

1. Confirm CI passes on the exact commit being deployed.
2. Create a database backup or restore point.
3. Run `npm run db:deploy`.
4. Run `npm run db:backfill-booth-tokens` after the Phase 3 migration.
5. Build a Vercel preview from the same commit and complete the smoke checklist.
6. Confirm `/api/health` returns `ready`.

## Promotion

Promote the tested preview artifact instead of rebuilding it. Verify login, event dashboard, visitor registration, booth access, lead capture, exports, and integration status immediately after promotion.

## Commercial rollout

1. Configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `STRIPE_EVENT_PASS_PRICE_ID` with test-mode values in Preview.
2. Confirm duplicate Stripe events create one receipt and that checkout, refund, and dispute states reconcile without disabling a live event.
3. Set `ENABLE_BILLING=true` with `BILLING_ENFORCEMENT_MODE=off` for the first production release.
4. Move to `shadow` after receipt reconciliation passes. Review logged publication decisions before moving to `enforced`.
5. Replace the price, legal, proof, and support-response placeholders before public self-serve acquisition begins.

## Outbound integration rollout

1. Configure a dedicated `INTEGRATION_ENCRYPTION_KEY` and `CRON_SECRET` in each environment.
2. Keep `ENABLE_OUTBOUND_WEBHOOKS=false` while creating and testing Preview endpoints.
3. Verify one-time secret display, encrypted storage, HMAC signatures, endpoint scoping, retries, and the eight-attempt/24-hour terminal state.
4. Protect `/api/cron/webhooks` with the Vercel Cron secret and confirm unauthorized calls return `401`.
5. Enable outbound delivery independently from email and Google Sheets.
6. Keep n8n workflows disabled until their credentials and approved WhatsApp templates are installed.

## Rollback

1. Disable public event forms and external side effects.
2. Roll back the Vercel production alias to the last healthy deployment.
3. Do not reverse an additive database migration unless a reviewed down migration exists.
4. Preserve runtime logs and database records for incident review.
5. Set billing enforcement to `off` rather than removing existing entitlements or interrupting live events.
6. Set `ENABLE_OUTBOUND_WEBHOOKS=false` to stop new sends while preserving outbox and delivery history for reconciliation.
7. Rotate affected webhook, cron, Stripe, or encryption credentials if compromise is suspected.

## Stacked branch release order

1. Review and merge Phase 3-4 into `main`.
2. Rebase Phase 5-6 onto the updated `main`, rerun migrations and verification, then retarget its pull request.
3. Rebase Phase 7-8 after Phase 5-6 merges, rerun migrations and verification, then retarget its pull request.
4. Do not promote a later phase independently of its earlier schema and authorization changes.
