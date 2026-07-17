'use client';

import { useState } from 'react';

type Endpoint = {
  id: string;
  name: string;
  url: string;
  secretLast4: string;
  enabled: boolean;
};

export function WebhookManager({ eventId, initialEndpoints }: { eventId: string; initialEndpoints: Endpoint[] }) {
  const [endpoints, setEndpoints] = useState(initialEndpoints);
  const [secret, setSecret] = useState('');
  const [message, setMessage] = useState('');

  async function call(payload: Record<string, string>) {
    setMessage('Working...');
    const response = await fetch(`/api/events/${eventId}/webhooks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error || 'Webhook action failed');
      return null;
    }
    setMessage(payload.action === 'test' ? 'Test delivery recorded.' : 'Webhook settings updated.');
    if (data.secret) setSecret(data.secret);
    if (data.endpoint) {
      setEndpoints((current) => {
        const existing = current.some((endpoint) => endpoint.id === data.endpoint.id);
        return existing
          ? current.map((endpoint) => endpoint.id === data.endpoint.id ? data.endpoint : endpoint)
          : [data.endpoint, ...current];
      });
    }
    if (payload.action === 'disable') {
      setEndpoints((current) => current.map((endpoint) => endpoint.id === payload.endpointId ? { ...endpoint, enabled: false } : endpoint));
    }
    return data;
  }

  return (
    <div className="space-y-6">
      {secret ? (
        <div className="border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-950">Copy this signing secret now. It will not be shown again.</p>
          <p className="mt-2 break-all font-mono text-sm text-amber-950">{secret}</p>
        </div>
      ) : null}
      <form className="grid gap-3 sm:grid-cols-[180px_1fr_auto]" onSubmit={async (event) => {
        event.preventDefault();
        const formElement = event.currentTarget;
        setSecret('');
        const form = new FormData(formElement);
        const result = await call({ action: 'create', name: String(form.get('name') || ''), url: String(form.get('url') || '') });
        if (result) formElement.reset();
      }}>
        <input name="name" required placeholder="Endpoint name" className="min-h-11 border border-slate-200 px-3" />
        <input name="url" required type="url" placeholder="https://automation.example/webhook" className="min-h-11 border border-slate-200 px-3" />
        <button className="min-h-11 bg-slate-950 px-5 text-sm font-semibold text-white">Create endpoint</button>
      </form>
      <div className="space-y-3">
        {endpoints.map((endpoint) => (
          <div key={endpoint.id} className="grid gap-3 border border-slate-200 p-4 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="font-semibold text-slate-950">{endpoint.name} · {endpoint.enabled ? 'Enabled' : 'Disabled'}</p>
              <p className="mt-1 break-all text-sm text-slate-600">{endpoint.url}</p>
              <p className="mt-1 text-xs text-slate-500">Signing secret ends in {endpoint.secretLast4}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => call({ action: 'test', endpointId: endpoint.id })} disabled={!endpoint.enabled} className="min-h-10 border border-slate-200 px-4 text-sm font-semibold disabled:opacity-50">Send test</button>
              <button type="button" onClick={() => { setSecret(''); call({ action: 'rotate', endpointId: endpoint.id }); }} className="min-h-10 border border-slate-200 px-4 text-sm font-semibold">Rotate secret</button>
              <button type="button" onClick={() => call({ action: 'disable', endpointId: endpoint.id })} disabled={!endpoint.enabled} className="min-h-10 border border-slate-200 px-4 text-sm font-semibold disabled:opacity-50">Disable</button>
            </div>
          </div>
        ))}
        {!endpoints.length ? <p className="text-sm text-slate-600">No webhook endpoints configured.</p> : null}
      </div>
      {message ? <p role="status" className="text-sm text-slate-600">{message}</p> : null}
    </div>
  );
}
