# Exhibition Solutions SaaS Roadmap

This repository is delivered through three stacked branches. Each branch must pass lint, typecheck, unit tests, a production build, migration review, and browser smoke tests before it is pushed. No branch is merged automatically.

## Delivery stack

| Delivery | Branch | Review base | Status |
| --- | --- | --- | --- |
| Phase 3-4 | `codex/phase-3-4-launch-pilot` | `main` | Implemented and pushed |
| Phase 5-6 | `codex/phase-5-6-operations` | Phase 3-4 branch | Implemented and pushed |
| Phase 7-8 | `codex/phase-7-8-saas-integrations` | Phase 5-6 branch | Implemented and verified |

After an earlier pull request merges, rebase the next branch onto `main`, resolve its migration ordering, rerun all checks, and retarget its pull request to `main`.

## Phase 3: Production launch hardening

- Vercel/Neon environment separation, production configuration validation, CI, health and integration status.
- PII-safe structured request logs, request IDs, Web Analytics, and Speed Insights.
- Upstash rate limits for authentication, registration, lead capture, and imports.
- Hashed booth bearer tokens with rotation and a non-breaking migration path.
- Independent production flags for email, Google Sheets, billing, and outbound webhooks.
- Backup, migration, preview promotion, and rollback procedures.

## Phase 4: Controlled production pilot

- Pilot runbook covering preflight, activation order, floor ownership, incident handling, rollback, reconciliation, and review.
- One organiser, 5-10 booths, and 25-100 consented or synthetic visitors.
- End-to-end verification of registration, badge and booth QR flows, lead privacy, analytics, exports, email, and Sheets.
- Completion gates prohibit P0/P1 issues, cross-tenant PII exposure, and unreconciled integration failures.
- Pilot archive preserves audit and operational records.

## Phase 5: Bigdoor admin and support

- Separate organiser/admin roles with explicit admin promotion and no public admin assignment.
- Admin views for accounts, events, booths, integrations, billing, access expiry, and audit history.
- Audited support actions for access extension, booth token rotation, delivery retries, billing waivers, and event archive.
- Time-limited, reason-required support grants for private lead access.
- Organiser impersonation is intentionally excluded.

## Phase 6: Event operations

- Expiring and revocable event staff links scoped to `CHECK_IN` or `OPS`.
- Idempotent badge/search check-in with counts and timestamps.
- Individual and A4 badge PDFs with tested QR identity targets.
- Normalized identity matching, duplicate review, and import preview before commit.
- Booth-owned lead stages, notes, follow-up dates, filters, search, and exports.

## Phase 7: Self-serve commercial readiness

- One-time per-event Stripe Checkout using a configured Stripe Price ID.
- Free draft events; `LIVE` publication uses paid or admin-waived entitlements under `off`, `shadow`, or `enforced` policy.
- Idempotent Stripe webhook receipts for checkout, refund, and dispute events.
- Billing review states do not automatically interrupt a live event.
- Pricing, checkout, billing, receipt, demo, privacy, and terms surfaces.
- Unverified pricing, proof, and legal content remain explicitly labeled placeholders.

## Phase 8: Automation and integrations

- Transactional database outbox, encrypted endpoint secrets, HMAC-signed deliveries, and delivery history.
- Versioned events for visitor registration, exhibitor approval, lead creation/update, and event completion.
- Immediate delivery plus protected Vercel Cron retries: eight attempts within 24 hours using exponential backoff.
- Organiser endpoint creation, one-time secret display, rotation, test delivery, disable, and failure review.
- Disabled n8n templates for WhatsApp notifications and generic CRM routing.
- Deterministic post-event summaries and exports without generated claims.

## Production activation gates

1. Supply separate Preview and Production Neon, Upstash, Stripe, email, Google, and Vercel credentials.
2. Replace pricing, legal, proof, and customer-support placeholders with reviewed content.
3. Configure the production Stripe Price and webhook; verify test-mode receipts and refund/dispute review.
4. Move billing from `off` to `shadow`, review publication decisions, then move to `enforced`.
5. Enable email, Sheets, and outbound webhooks independently after reconciliation tests pass.
6. Add approved WhatsApp templates and n8n credentials before activating either workflow.
7. Promote only an already-tested preview artifact and retain rollback and database restore points.
