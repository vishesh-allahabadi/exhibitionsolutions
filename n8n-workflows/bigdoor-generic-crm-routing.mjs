import { workflow, node, trigger, newCredential, placeholder, expr } from '@n8n/workflow-sdk';

const receiveBigdoorEvent = trigger({
  type: 'n8n-nodes-base.webhook',
  version: 2.1,
  config: {
    name: 'Receive Bigdoor Event',
    parameters: {
      httpMethod: 'POST',
      path: 'bigdoor-crm-events',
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
      event: 'lead.created',
      schema_version: '2026-07-17',
      timestamp: '2026-07-17T00:00:00.000Z',
      retry_attempt: 1,
      data: { leadId: 'lead_example', boothId: 'booth_example', visitorId: 'visitor_example' }
    }
  }]
});

const normalizeCrmPayload = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: {
    name: 'Normalize CRM Payload',
    parameters: {
      mode: 'manual',
      includeOtherFields: false,
      assignments: {
        assignments: [
          { id: 'event-name', name: 'event', value: expr('{{ $json.body?.event ?? $json.event }}'), type: 'string' },
          { id: 'event-id', name: 'eventId', value: expr('{{ $json.body?.event_id ?? $json.event_id }}'), type: 'string' },
          { id: 'delivery-id', name: 'deliveryId', value: expr('{{ $json.body?.delivery_id ?? $json.delivery_id }}'), type: 'string' },
          { id: 'schema-version', name: 'schemaVersion', value: expr('{{ $json.body?.schema_version ?? $json.schema_version }}'), type: 'string' },
          { id: 'event-data', name: 'data', value: expr('{{ $json.body?.data ?? $json.data ?? {} }}'), type: 'object' }
        ]
      }
    },
    position: [520, 300]
  },
  output: [{ event: 'lead.created', eventId: 'event_example', deliveryId: 'delivery_example', schemaVersion: '2026-07-17', data: { leadId: 'lead_example' } }]
});

const routeToCrm = node({
  type: 'n8n-nodes-base.httpRequest',
  version: 4.4,
  credentials: { httpHeaderAuth: newCredential('CRM API Header') },
  config: {
    name: 'Route Event to CRM',
    parameters: {
      method: 'POST',
      url: placeholder('CRM or middleware endpoint URL'),
      authentication: 'genericCredentialType',
      genericAuthType: 'httpHeaderAuth',
      sendHeaders: true,
      specifyHeaders: 'keypair',
      headerParameters: { parameters: [{ name: 'content-type', value: 'application/json' }] },
      sendBody: true,
      contentType: 'json',
      specifyBody: 'json',
      jsonBody: expr('{{ $json }}'),
      options: { timeout: 10000 }
    },
    position: [820, 300],
    onError: 'continueRegularOutput'
  },
  output: [{ accepted: true }]
});

export default workflow('bigdoor-generic-crm-routing', 'Bigdoor Generic CRM Routing')
  .add(receiveBigdoorEvent)
  .to(normalizeCrmPayload)
  .to(routeToCrm);
