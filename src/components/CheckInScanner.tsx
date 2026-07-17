'use client';

import { useEffect, useRef, useState } from 'react';
import { BrowserQRCodeReader } from '@zxing/browser';

type State = 'idle' | 'scanning' | 'saving' | 'saved' | 'error';

export function CheckInScanner({ staffToken }: { staffToken: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [state, setState] = useState<State>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (state !== 'scanning' || !videoRef.current) return;
    const reader = new BrowserQRCodeReader();
    let stopped = false;
    let controls: { stop: () => void } | undefined;
    reader.decodeFromVideoDevice(undefined, videoRef.current, async (result) => {
      if (!result || stopped) return;
      stopped = true;
      controls?.stop();
      setState('saving');
      const text = result.getText();
      const visitorToken = text.split('/v/')[1]?.split(/[?#]/)[0] || text;
      try {
        const response = await fetch(`/api/staff/${staffToken}/check-in`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ visitorToken, source: 'BADGE_SCAN' })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Check-in failed');
        setMessage(data.alreadyCheckedIn ? `${data.visitorName} was already checked in.` : `${data.visitorName} checked in.`);
        setState('saved');
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Check-in failed');
        setState('error');
      }
    }).then((nextControls) => {
      controls = nextControls;
    }).catch((error) => {
      setMessage(error instanceof Error ? error.message : 'Camera access failed');
      setState('error');
    });
    return () => {
      stopped = true;
      controls?.stop();
    };
  }, [staffToken, state]);

  return (
    <div className="space-y-4">
      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-slate-950">
        <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
      </div>
      {state === 'idle' ? <button type="button" onClick={() => setState('scanning')} className="min-h-12 w-full rounded-full bg-[#0a63ff] px-5 font-semibold text-white">Start badge scanner</button> : null}
      {state === 'scanning' ? <p className="text-sm text-slate-600">Point the camera at a visitor badge QR.</p> : null}
      {state === 'saving' ? <p className="text-sm text-slate-600">Recording check-in...</p> : null}
      {message ? <p role="status" className="rounded-xl bg-slate-100 p-3 text-sm text-slate-800">{message}</p> : null}
      {state === 'saved' || state === 'error' ? <button type="button" onClick={() => { setMessage(''); setState('scanning'); }} className="min-h-12 w-full rounded-full border border-slate-200 bg-white px-5 font-semibold text-slate-900">Scan another badge</button> : null}
    </div>
  );
}
