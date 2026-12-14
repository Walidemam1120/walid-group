'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { clearSession } from '@/lib/auth';

export async function setLangAction(formData: FormData) {
  const lang = String(formData.get('lang') || 'ar') === 'en' ? 'en' : 'ar';
  const jar = await cookies();
  jar.set('lang', lang, { path: '/', maxAge: 31_536_000, sameSite: 'lax' });
  const next = String(formData.get('next') || '/');
  redirect(next.startsWith('/') ? next : '/');
}

export async function logoutAction() {
  await clearSession();
  redirect('/');
}
