/**
 * Browser side of the Pi SDK: loads pi-sdk.js on demand and calls Pi.init once.
 * Only used from client components after the server says Pi is configured.
 */

export type PiSdk = {
  init: (options: { version: string; sandbox?: boolean }) => Promise<void>;
  authenticate: (
    scopes: string[],
    onIncompletePaymentFound?: (payment: { identifier: string }) => void,
  ) => Promise<{ accessToken: string; user: { uid: string; username?: string } }>;
};

declare global {
  interface Window {
    Pi?: PiSdk;
  }
}

const SDK_URL = 'https://sdk.minepi.com/pi-sdk.js';

let sdkPromise: Promise<PiSdk> | null = null;
let initPromise: Promise<void> | null = null;
let initSandbox: boolean | null = null;

export function loadPiSdk(): Promise<PiSdk> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Pi SDK needs a browser'));
  if (window.Pi) return Promise.resolve(window.Pi);
  if (!sdkPromise) {
    sdkPromise = new Promise<PiSdk>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-pi-sdk]');
      const script = existing ?? document.createElement('script');
      script.addEventListener('load', () => {
        if (window.Pi) resolve(window.Pi);
        else reject(new Error('Pi SDK did not load'));
      });
      script.addEventListener('error', () => reject(new Error('Pi SDK failed to load')));
      if (!existing) {
        script.src = SDK_URL;
        script.async = true;
        script.dataset.piSdk = 'true';
        document.head.appendChild(script);
      }
    });
    sdkPromise.catch(() => {
      sdkPromise = null;
    });
  }
  return sdkPromise;
}

export async function initPi(sandbox: boolean): Promise<PiSdk> {
  const sdk = await loadPiSdk();
  if (!initPromise || initSandbox !== sandbox) {
    initSandbox = sandbox;
    initPromise = Promise.resolve(sdk.init({ version: '2.0', sandbox })).then(() => undefined);
  }
  await initPromise;
  return sdk;
}
