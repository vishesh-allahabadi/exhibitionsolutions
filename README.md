# Exhibition Solutions by Bigdoor Ai Labs

Domain target: `https://exhibitionsolutions.bigdoor.ai`

Production-candidate build for an organiser-led expo registration, QR badge, booth QR, and lead exchange system.

## Phase 1 includes

- Separate Next.js app/repo foundation
- Organiser signup/login and event setup
- Auto-generated branded visitor registration form
- Auto-generated branded exhibitor registration form
- Captcha-ready public forms using Cloudflare Turnstile
- Embed-friendly form routes
- Excel/CSV imports for exhibitors and visitors
- Visitor registration with browser session
- Visitor badge QR generation
- Booth QR pages
- Visitor-initiated lead sharing with optional note
- Booth-owner-initiated badge scanning
- Magic-link booth dashboard
- Private booth lead table
- Google Sheets provisioning and lead sync through a service account
- Resend email adapter
- Organiser analytics/counts only, not private visitor lead details
- Access expiry fields for booth owners and organisers
- Mobile-first UI patterns

## Privacy rule

Organisers see analytics and counts. Booth owners see only the leads generated for their own booth. Bigdoor admin can access system data for support.

## Local setup

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

## Production setup

1. Create a PostgreSQL database.
2. Add environment variables in Vercel.
3. Run `npm run db:deploy` during deploy.
4. Point `exhibitionsolutions.bigdoor.ai` to the Vercel project.
5. Configure Google service account access for Sheets/Drive.
6. Configure Cloudflare Turnstile site and secret keys.
7. Configure Resend sender domain.
8. Confirm `/api/health` returns `{"status":"ready"}`.

External side effects are disabled by default. Set `ENABLE_EMAILS=true` and
`ENABLE_GOOGLE_SHEETS=true` only after their credentials and destinations are
verified.

## Controlled pilot

The pilot scripts create and verify a repeatable internal event dataset:

```bash
npm run pilot:seed
npm run pilot:verify
```

Use a dedicated pilot database and follow [PILOT_RUNBOOK.md](./PILOT_RUNBOOK.md).
The seed resets only the event matching `PILOT_EVENT_SLUG` (default:
`bigdoor-controlled-pilot-2026`). In production,
`PILOT_ORGANISER_PASSWORD` is required.

## Important routes

### Public

- `/` landing page
- `/e/[eventSlug]/visitor-register`
- `/e/[eventSlug]/exhibitor-register`
- `/embed/[eventSlug]/visitor-register`
- `/embed/[eventSlug]/exhibitor-register`
- `/e/[eventSlug]/booth/[boothCode]`
- `/v/[visitorToken]`

### Organiser

- `/organiser/signup`
- `/organiser/login`
- `/organiser/dashboard`
- `/organiser/events/new`
- `/organiser/events/[eventId]`
- `/organiser/events/[eventId]/forms`
- `/organiser/events/[eventId]/exhibitors/upload`
- `/organiser/events/[eventId]/visitors/upload`
- `/organiser/events/[eventId]/qr-center`
- `/organiser/events/[eventId]/analytics`
- `/organiser/events/[eventId]/exports`

### Booth owner

- `/booth/[magicToken]`
- `/booth/[magicToken]/scan`
- `/booth/[magicToken]/edit`

## Out of Phase 1

- OTP verification
- WhatsApp automation
- Payment automation
- Sponsor analytics
- Floor-map heatmaps
- AI report generation
- CRM export
