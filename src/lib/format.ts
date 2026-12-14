export function money(amount: number | null | undefined, lang: 'ar' | 'en'): string {
  if (amount === null || amount === undefined) return '—';
  const n = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 0 }).format(amount);
  return lang === 'ar' ? `${n} جنيه` : `EGP ${n}`;
}

export function dateShort(value: string | Date | null | undefined, lang: 'ar' | 'en'): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

export function daysLeft(value: string | Date | null | undefined): number {
  if (!value) return 0;
  const d = typeof value === 'string' ? new Date(value) : value;
  return Math.ceil((d.getTime() - Date.now()) / 86_400_000);
}

export function timeAgo(value: string | Date, lang: 'ar' | 'en'): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  const mins = Math.floor((Date.now() - d.getTime()) / 60_000);
  if (mins < 60) return lang === 'ar' ? `قبل ${Math.max(mins, 1)} دقيقة` : `${Math.max(mins, 1)} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return lang === 'ar' ? `قبل ${hours} ساعة` : `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return lang === 'ar' ? `قبل ${days} يوم` : `${days} d ago`;
  return dateShort(d, lang);
}
