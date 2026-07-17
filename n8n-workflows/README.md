# n8n workflow templates

These Workflow SDK templates are version controlled but are not created or activated in an n8n instance.

Before activation:

1. Import the selected SDK workflow into the intended n8n project.
2. Configure the webhook URL in the event integration settings.
3. Verify `x-bigdoor-signature` against the event endpoint secret before accepting a payload.
4. Add approved n8n credentials.
5. For WhatsApp, supply an approved sender, recipient policy, and approved message template.
6. Send a test delivery and confirm the delivery record in Exhibition Solutions.

The generic CRM workflow intentionally routes IDs and operational event fields. It does not add private visitor contact data to the signed webhook payload.
