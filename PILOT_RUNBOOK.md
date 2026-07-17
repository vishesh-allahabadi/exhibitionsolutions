# Controlled Pilot Runbook

## Scope

Use one organiser, two exhibitor booths, and 3-10 internal visitors. Do not use production customer data. Keep email and Google Sheets disabled until their credentials and destination folder have been verified.

## Preflight

1. Set `DATABASE_URL`, a 32+ character `AUTH_SECRET`, and `NEXT_PUBLIC_APP_URL`.
2. Keep `ENABLE_EMAILS=false` and `ENABLE_GOOGLE_SHEETS=false` for the first dry run.
3. Run `npm run db:deploy`, `npm run pilot:seed`, and `npm run pilot:verify`.
4. Open `/api/health`; continue only when the response is `ready` in production.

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

## Success Criteria

- Registration, badge display, booth QR sharing, and badge scanning work on mobile.
- Duplicate visitor/booth interactions do not create duplicate lead records.
- Expired or unapproved booth links are denied.
- Organiser access cannot retrieve private booth lead contact data.
- Email and Sheet failures are logged without corrupting lead records.
- No PII is used outside the controlled internal test group.

## Rollback

Disable both registration forms, set the event to `ARCHIVED`, and set `ENABLE_EMAILS=false` plus `ENABLE_GOOGLE_SHEETS=false`. Preserve logs for review; do not delete pilot records until the incident review is complete.
