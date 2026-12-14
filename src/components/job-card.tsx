import Link from 'next/link';
import { Chip } from './ui';
import { govLabel, payTypeLabel } from '@/lib/constants';
import { money, timeAgo } from '@/lib/format';
import type { Lang } from '@/lib/i18n';

export type JobRow = {
  id: string;
  title: string;
  category: string;
  governorate: string;
  area: string | null;
  pay_amount: number;
  pay_type: string;
  workers_needed: number;
  created_at: string;
  category_ar?: string | null;
  category_en?: string | null;
  company_name?: string | null;
  employer_name?: string | null;
};

export function JobCard({ job, lang }: { job: JobRow; lang: Lang }) {
  const cat = lang === 'ar' ? job.category_ar : job.category_en;
  return (
    <Link href={`/jobs/${job.id}`} className="card block px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-lg font-bold text-ink-900">{job.title}</p>
          <p className="mt-1 text-sm text-ink-500">
            {job.company_name || job.employer_name || ''}
            {job.company_name || job.employer_name ? ' · ' : ''}
            {govLabel(job.governorate, lang)}
            {job.area ? ` · ${job.area}` : ''}
          </p>
        </div>
        <div className="shrink-0 text-end">
          <p className="text-lg font-extrabold text-brand-700">{money(job.pay_amount, lang)}</p>
          <p className="text-xs text-ink-500">{payTypeLabel(job.pay_type, lang)}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {cat ? <Chip tone="brand">{cat}</Chip> : null}
        {job.workers_needed > 1 ? (
          <Chip tone="accent">
            {lang === 'ar' ? `مطلوب ${job.workers_needed} أفراد` : `${job.workers_needed} workers`}
          </Chip>
        ) : null}
        <span className="text-xs text-ink-300">{timeAgo(job.created_at, lang)}</span>
      </div>
    </Link>
  );
}
