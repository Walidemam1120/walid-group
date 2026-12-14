'use client';

import { useRef, useState } from 'react';
import { Icon } from './icon';

/** Resizes an image in the browser and puts the data URL in a hidden input. Keeps uploads small (no storage service needed). */
export function ImageInput({
  name, label, initial, round, hint,
}: { name: string; label: string; initial?: string | null; round?: boolean; hint?: string }) {
  const [value, setValue] = useState<string>(initial || '');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function pick(file: File) {
    setBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const img = document.createElement('img');
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('bad image'));
        img.src = dataUrl;
      });
      const max = 720;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setValue(canvas.toDataURL('image/jpeg', 0.82));
      } else {
        setValue(dataUrl);
      }
    } catch {
      setValue('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <span className="label">{label}</span>
      <input type="hidden" name={name} value={value} />
      <div className="flex items-center gap-3">
        <div className={`flex h-20 w-20 items-center justify-center overflow-hidden border border-ink-300/60 bg-white text-2xl ${round ? 'rounded-full' : 'rounded-2xl'}`}>
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <Icon name="camera" className="h-7 w-7 text-ink-300" />
          )}
        </div>
        <div className="flex flex-col gap-1">
          <button type="button" className="btn-secondary btn-sm" onClick={() => inputRef.current?.click()} disabled={busy}>
            {busy ? '...' : value ? 'تغيير الصورة / Change' : 'اختيار صورة / Choose'}
          </button>
          {value ? (
            <button type="button" className="text-xs font-semibold text-danger" onClick={() => setValue('')}>
              حذف / Remove
            </button>
          ) : null}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void pick(f);
        }}
      />
      {hint ? <span className="mt-1 block text-xs text-ink-500">{hint}</span> : null}
    </div>
  );
}
