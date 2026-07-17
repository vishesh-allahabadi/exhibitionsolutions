# Controlled Pilot Runbook

## Scope

Use one organiser, two exhibitor booths, and 3-10 internal visitors. Do not use production customer data. Keep email and Google Sheets disabled until their credentials and destination folder have been verified.

## Preflight

1. Assign a pilot owner, floor support owner, technical incident owner, and rollback decision owner.
2. Set `DATABASE_URL`, a 32+ character `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, and Upstash credentials.
3. Keep email, Sheets, billing, and outbound webhooks disabled for the first dry run.
4. Run `npm run db:deploy`, `npm run db:backfill-booth-tokens`, `npm run pilot:seed`, and `npm run pilot:verify`.
5. Open `/api/health`; continue only when the response is `ready` in production.

## Cohort

Use one organiser, 5-10 exhibitors, and 25-100 consented visitors. Record support requests and incidents without copying visitor PII into the incident log.

## Live Flow

1. Log in with the pilot organiser account and confirm the event is `LIVE`.
2. Register one new visitor from a phone and confirm the badge QR is generated.
3. Open the first booth QR and share the visitor profile with an optional note.
4. Open the second booth magic dashboard on another phone, scan the visitor badge, and save a booth note.
5. Confirm each booth dashboard shows only its own lead details.
6. Confirm organiser analytics show counts and rankings, not visitor contact details.
7. Download the organiser workbook and verify that it contains aggregate analytics only.
8. Set the event to `COMPLETED` and disable both forms after the test window.

## Integration Gate

1. Enable Resend only after the sender domain is verified; use internal recipient addresses for the first send.
2. Enable Google Sheets only after the service account can create files in the dedicated pilot folder.
3. Approve one test booth and verify its sheet headers and one lead row before enabling integrations for all booths.
4. Reconcile every failed email or Sheet sync before declaring the pilot complete.

## Success Criteria

- Registration, badge display, booth QR sharing, and badge scanning work on mobile.
- Duplicate visitor/booth interactions do not create duplicate lead records.
- Expired or unapproved booth links are denied.
- Organiser access cannot retrieve private booth lead contact data.
- Email and Sheet failures are logged without corrupting lead records.
- No PII is used outside the controlled internal test group.
- No P0/P1 issue remains open and the rollback path has been exercised.

## Post-event review

Archive the event after the verification window. Preserve audit, scan, lead, email, Sheet sync, and incident records. Document every support intervention, its owner, resolution, and whether it changes the next release gate.

## Rollback

Disable both registration forms, set the event to `ARCHIVED`, and set `ENABLE_EMAILS=false` plus `ENABLE_GOOGLE_SHEETS=false`. Preserve logs for review; do not delete pilot records until the incident review is complete.
