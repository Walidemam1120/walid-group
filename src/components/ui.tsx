import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon, iconFor } from './icon';

export function EmptyState({ icon, title, hint, action }: { icon: string; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="card px-6 py-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <Icon name={iconFor(icon)} className="h-7 w-7" />
      </div>
      <p className="mt-3 text-lg font-semibold text-ink-900">{title}</p>
      {hint ? <p className="mt-1.5 text-sm leading-6 text-ink-500">{hint}</p> : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Stars({ value, count, size = 'sm' }: { value: number | string; count?: number; size?: 'sm' | 'md' }) {
  const n = Number(value || 0);
  const full = Math.round(n);
  const cls = size === 'md' ? 'text-lg' : 'text-sm';
  return (
    <span className={`inline-flex items-center gap-1 ${cls} text-accent-700`} dir="ltr">
      <span aria-hidden>{'★'.repeat(Math.max(full, 0))}{'☆'.repeat(Math.max(5 - full, 0))}</span>
      <span className="text-ink-500">{n > 0 ? n.toFixed(1) : '—'}{count ? ` (${count})` : ''}</span>
    </span>
  );
}

export function Chip({ children, tone = 'brand' }: { children: ReactNode; tone?: 'brand' | 'accent' | 'muted' | 'danger' }) {
  const tones: Record<string, string> = {
    brand: 'bg-brand-50 text-brand-700',
    accent: 'bg-accent-100 text-accent-700',
    muted: 'bg-black/5 text-ink-700',
    danger: 'bg-red-50 text-danger',
  };
  return <span className={`chip ${tones[tone]}`}>{children}</span>;
}

export function Field({
  label, name, type = 'text', defaultValue, placeholder, required, hint, inputMode, min, max, step,
}: {
  label: string; name: string; type?: string; defaultValue?: string | number; placeholder?: string;
  required?: boolean; hint?: string; inputMode?: 'text' | 'numeric' | 'tel'; min?: number; max?: number; step?: number;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input
        className="input"
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        inputMode={inputMode}
        min={min}
        max={max}
        step={step}
      />
      {hint ? <span className="mt-1 block text-xs text-ink-500">{hint}</span> : null}
    </label>
  );
}

export function TextArea({ label, name, defaultValue, placeholder, required, rows = 4 }: {
  label: string; name: string; defaultValue?: string; placeholder?: string; required?: boolean; rows?: number;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <textarea className="input min-h-[96px]" name={name} defaultValue={defaultValue} placeholder={placeholder} required={required} rows={rows} />
    </label>
  );
}

export function Select({ label, name, options, defaultValue, required, placeholder }: {
  label: string; name: string; options: { value: string; label: string }[]; defaultValue?: string; required?: boolean; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select className="input" name={name} defaultValue={defaultValue ?? ''} required={required}>
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'success' | 'error'; children: ReactNode }) {
  const tones = {
    info: 'bg-brand-50 text-brand-700 border-brand-100',
    warn: 'bg-accent-100 text-accent-700 border-accent-300',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    error: 'bg-red-50 text-danger border-red-200',
  } as const;
  return <div className={`rounded-2xl border px-4 py-3 text-sm leading-6 ${tones[tone]}`}>{children}</div>;
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-bold text-ink-900">{children}</h1>
      {sub ? <p className="mt-1 text-sm leading-6 text-ink-500">{sub}</p> : null}
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
      <span aria-hidden>‹</span> {children}
    </Link>
  );
}
