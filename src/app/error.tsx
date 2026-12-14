'use client';

import { Icon } from '@/components/icon';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md space-y-3 py-10 text-center">
      <Icon name="tools" className="mx-auto h-10 w-10 text-brand-700" />
      <h1 className="text-xl font-bold text-ink-900">حصلت مشكلة في السيرفر</h1>
      <p className="text-sm leading-6 text-ink-500">
        لو التطبيق لسه متظبطش، لازم قاعدة بيانات PostgreSQL تتوصل (DATABASE_URL). جرّب تاني بعد شوية.
        <br />
        Something went wrong. If this is a fresh deployment, a PostgreSQL database still needs to be connected.
      </p>
      <button onClick={reset} className="btn-primary w-full">جرّب تاني / Try again</button>
    </div>
  );
}
