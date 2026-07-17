# Exhibition Solutions SaaS Roadmap

This repository is delivered through three stacked branches. Each branch must pass lint, typecheck, unit tests, a production build, migration review, and browser smoke tests before it is pushed.

## Phase 3-4: Launch and controlled pilot

- Production environment validation, CI, rate limiting, observability, token hardening, deployment runbook, and controlled pilot verification.
- Branch: `codex/phase-3-4-launch-pilot`

## Phase 5-6: Admin and event operations

- Bigdoor support controls, audited access, event staff, check-in, badge print packs, duplicate review, and booth lead workflows.
- Branch: `codex/phase-5-6-operations`

## Phase 7-8: SaaS billing and integrations

- Per-event Stripe Checkout, billing entitlements, conversion pages, signed outbound webhooks, n8n templates, retries, and post-event summaries.
- Branch: `codex/phase-7-8-saas-integrations`

No branch is merged automatically. Production integrations remain disabled until credentials, legal content, approved messaging templates, pricing, and verified proof assets are supplied.
