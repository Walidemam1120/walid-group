import { cookies } from 'next/headers';

export type Lang = 'ar' | 'en';

export async function getLang(): Promise<Lang> {
  const jar = await cookies();
  return jar.get('lang')?.value === 'en' ? 'en' : 'ar';
}

export function tr(lang: Lang) {
  return (ar: string, en: string) => (lang === 'ar' ? ar : en);
}

export const dirOf = (lang: Lang) => (lang === 'ar' ? 'rtl' : 'ltr');

export type Translator = ReturnType<typeof tr>;
