import { workflow, node, trigger, newCredential, placeholder, expr } from '@n8n/workflow-sdk';

const receiveBigdoorEvent = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2.1,
  config: {
    name: 'Receive Bigdoor Event',
    parameters: {
      httpMethod: 'POST',
      path: 'bigdoor-whatsapp-events',
      authentication: 'none',
      responseMode: 'onReceived'
    },
    position: [240, 300]
  },
  output: [{
    headers: { 'x-bigdoor-signature': 'sha256=replace-at-runtime' },
    body: {
      delivery_id: 'delivery_example',
      event_id: 'event_example',
      event: 'visitor.registered',
      schema_version: '2026-07-17',
      timestamp: '2026-07-17T00:00:00.000Z',
      retry_attempt: 1,
      data: { visitorId: 'visitor_example' }
    }
  }]
});

const normalizeBigdoorEvent = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Normalize Bigdoor Event',
    parameters: {
      mode: 'manual',
      includeOtherFields: false,
      assignments: {
        assignments: [
          { id: 'event-name', name: 'event', value: expr('{{ $json.body?.event ?? $json.event }}'), type: 'string' },
          { id: 'event-id', name: 'eventId', value: expr('{{ $json.body?.event_id ?? $json.event_id }}'), type: 'string' },
          { id: 'delivery-id', name: 'deliveryId', value: expr('{{ $json.body?.delivery_id ?? $json.delivery_id }}'), type: 'string' },
          { id: 'retry-attempt', name: 'retryAttempt', value: expr('{{ $json.body?.retry_attempt ?? $json.retry_attempt ?? 1 }}'), type: 'number' }
        ]
      }
    },
    position: [520, 300]
  },
  output: [{ event: 'visitor.registered', eventId: 'event_example', deliveryId: 'delivery_example', retryAttempt: 1 }]
});

const sendApprovedWhatsappTemplate = node({
  type: 'n8n-nodes-base.twilio',
  version: 1,
  credentials: { twilioApi: newCredential('Twilio WhatsApp') },
  config: {
    name: 'Send Approved WhatsApp Template',
    parameters: {
      resource: 'sms',
      operation: 'send',
      from: placeholder('Approved Twilio WhatsApp sender, including whatsapp: prefix'),
      to: placeholder('Approved operations recipient, including whatsapp: prefix'),
      toWhatsapp: true,
      message: placeholder('Approved WhatsApp template text for an event operations notification')
    },
    position: [820, 300]
  },
  output: [{ sid: 'message_example', status: 'queued', to: 'whatsapp:+10000000000' }]
});

export default workflow('bigdoor-whatsapp-notifications', 'Bigdoor WhatsApp Notifications')
  .add(receiveBigdoorEvent)
  .to(normalizeBigdoorEvent)
  .to(sendApprovedWhatsappTemplate);
