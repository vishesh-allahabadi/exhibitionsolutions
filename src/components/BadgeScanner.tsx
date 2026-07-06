'use client';

import { useEffect, useRef, useState } from 'react';
import { BrowserQRCodeReader } from '@zxing/browser';

type ScanState = 'idle' | 'scanning' | 'found' | 'saving' | 'saved' | 'error';

export function BadgeScanner({ magicToken }: { magicToken: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [state, setState] = useState<ScanState>('idle');
  const [token, setToken] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (state !== 'scanning' || !videoRef.current) return;
    const reader = new BrowserQRCodeReader();
    let stopped = false;
    let controls: { stop: () => void } | undefined;
    reader.decodeFromVideoDevice(undefined, videoRef.current, (result) => {
      if (result && !stopped) {
        stopped = true;
        const text = result.getText();
        const value = text.split('/v/')[1]?.split(/[?#]/)[0] || text;
        setToken(value);
        setState('found');
        controls?.stop();
      }
    }).then((nextControls) => {
      controls = nextControls;
    }).catch((error) => {
      setMessage(error instanceof Error ? error.message : 'Camera failed');
      setState('error');
    });
    return () => {
      stopped = true;
      controls?.stop();
    };
  }, [state]);

  async function saveLead() {
    setState('saving');
    const response = await fetch(`/api/booth/${magicToken}/badge-lead`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ visitorToken: token, note })
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error || 'Could not save lead');
      setState('error');
      return;
    }
    setMessage(`Lead saved for ${data.visitorName}`);
    setState('saved');
  }

  return <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-soft"><div className="aspect-[3/4] overflow-hidden rounded-3xl bg-slate-950"><video ref={videoRef} className="h-full w-full object-cover" muted playsInline /></div>{state === 'idle' ? <button onClick={() => setState('scanning')} className="min-h-12 w-full rounded-2xl bg-slate-950 px-5 py-3 font-semibold text-white">Start camera scanner</button> : null}{state === 'scanning' ? <p className="text-sm text-slate-600">Point the camera at the visitor badge QR.</p> : null}{state === 'found' ? <div className="space-y-3"><p className="break-all text-sm text-slate-600">Badge detected: {token}</p><textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional booth note" className="w-full rounded-2xl border border-slate-200 p-3" /><button onClick={saveLead} className="min-h-12 w-full rounded-2xl bg-slate-950 px-5 py-3 font-semibold text-white">Save Lead</button></div> : null}{state === 'saving' ? <p className="text-sm text-slate-600">Saving lead...</p> : null}{message ? <p className="rounded-2xl bg-slate-100 p-3 text-sm text-slate-700">{message}</p> : null}{state === 'saved' || state === 'error' ? <button onClick={() => { setToken(''); setNote(''); setMessage(''); setState('scanning'); }} className="min-h-12 w-full rounded-2xl border border-slate-200 px-5 py-3 font-semibold text-slate-900">Scan another badge</button> : null}</div>;
}
