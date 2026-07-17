'use client';

import { useState } from 'react';

type Preview = { valid: number; invalid: number; duplicate: number; conflicting: number };

export function ImportPreviewForm({ endpoint, eventId, description }: { endpoint: string; eventId: string; description: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(mode: 'preview' | 'commit') {
    if (!file) return;
    setBusy(true);
    setMessage('');
    const form = new FormData();
    form.set('eventId', eventId);
    form.set('mode', mode);
    form.set('file', file);
    try {
      const response = await fetch(endpoint, { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Import failed');
      setPreview(data.preview);
      setErrors(data.errors || []);
      setMessage(mode === 'commit' ? `${data.imported} rows imported.` : 'Preview ready. Review the counts before importing.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Import failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm leading-6 text-slate-600">{description}</p>
      <input
        type="file"
        accept=".xlsx,.csv"
        onChange={(event) => {
          setFile(event.target.files?.[0] || null);
          setPreview(null);
          setErrors([]);
          setMessage('');
        }}
        className="w-full rounded-xl border border-slate-200 bg-white p-3"
      />
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={!file || busy} onClick={() => submit('preview')} className="min-h-11 rounded-full bg-slate-950 px-5 text-sm font-semibold text-white disabled:opacity-50">Preview rows</button>
        <button type="button" disabled={!preview || busy} onClick={() => submit('commit')} className="min-h-11 rounded-full bg-[#0a63ff] px-5 text-sm font-semibold text-white disabled:opacity-50">Import valid rows</button>
      </div>
      {preview ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(preview).map(([label, value]) => <div key={label} className="border-l-2 border-slate-200 pl-3"><p className="text-xs font-semibold uppercase text-slate-500">{label}</p><p className="text-2xl font-semibold text-slate-950">{value}</p></div>)}
        </div>
      ) : null}
      {message ? <p role="status" className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">{message}</p> : null}
      {errors.length ? <div className="max-h-48 overflow-auto rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">{errors.map((error) => <p key={error}>{error}</p>)}</div> : null}
    </div>
  );
}
