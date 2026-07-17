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

## Rollback

1. Disable public event forms and external side effects.
2. Roll back the Vercel production alias to the last healthy deployment.
3. Do not reverse an additive database migration unless a reviewed down migration exists.
4. Preserve runtime logs and database records for incident review.
