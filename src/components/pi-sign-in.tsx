'use client';

import { useState } from 'react';
import { initPi } from '@/lib/pi-client';

export function PiSignIn({
  role, sandbox, label, busyLabel, hint, noAccount, errorLabel,
}: {
  role?: 'worker' | 'employer';
  sandbox: boolean;
  label: string;
  busyLabel: string;
  hint: string;
  noAccount?: string;
  errorLabel: string;
}) {
  const [state, setState] = useState<'idle' | 'working' | 'error' | 'noaccount'>('idle');

  async function signIn() {
    setState('working');
    try {
      const sdk = await initPi(sandbox);
      const auth = await sdk.authenticate(['username']);
      const res = await fetch('/api/pi/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: auth.accessToken, role }),
      });
      const data = (await res.json().catch(() => ({}))) as { redirect?: string; error?: string };
      if (data.error === 'no_account') {
        setState('noaccount');
        return;
      }
      if (!res.ok) throw new Error(data.error || 'pi_auth_failed');
      window.location.assign(data.redirect && data.redirect.startsWith('/') ? data.redirect : '/');
    } catch {
      setState('error');
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={signIn} disabled={state === 'working'} className="btn-accent w-full text-xl">
        {state === 'working' ? busyLabel : `π  ${label}`}
      </button>
      {state === 'error' ? <p className="rounded-2xl bg-red-50 px-3 py-2 text-sm font-bold text-danger">{errorLabel}</p> : null}
      {state === 'noaccount' && noAccount ? <p className="rounded-2xl bg-accent-100 px-3 py-2 text-sm font-semibold text-accent-700">{noAccount}</p> : null}
      <p className="text-center text-[11px] leading-5 text-ink-300">{hint}</p>
    </div>
  );
}
