import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { getSession } from '@/lib/auth';
import { unreadCount } from '@/lib/data';
import { APP_NAME_AR, APP_NAME_EN } from '@/lib/constants';
import { logoutAction, setLangAction } from '@/actions/session';
import { Icon } from './icon';

export async function Header({ path }: { path: string }) {
  const lang = await getLang();
  const T = tr(lang);
  const user = await getSession();
  const unread = user ? await unreadCount(user.id) : 0;
  const other = lang === 'ar' ? 'en' : 'ar';

  return (
    <header className="sticky top-0 z-20 border-b border-black/5 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-lg font-black text-white">و</span>
          <span className="text-base font-bold leading-5 text-ink-900">
            {T(APP_NAME_AR, APP_NAME_EN)}
            <span className="block text-[11px] font-medium text-ink-500">{T('وظائف وعمالة في مصر', 'Jobs & workers in Egypt')}</span>
          </span>
        </Link>
        <div className="flex items-center gap-1.5">
          <form action={setLangAction}>
            <input type="hidden" name="lang" value={other} />
            <input type="hidden" name="next" value={path} />
            <button className="rounded-xl border border-ink-300/50 px-2.5 py-1.5 text-xs font-bold text-ink-700">
              {other === 'en' ? 'EN' : 'ع'}
            </button>
          </form>
          {user ? (
            <>
              <Link href="/notifications" className="relative rounded-xl border border-ink-300/50 px-2.5 py-1.5 text-sm" aria-label={T('التنبيهات', 'Notifications')}>
                <Icon name="bell" className="h-5 w-5" />
                {unread > 0 ? (
                  <span className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-white">
                    {unread}
                  </span>
                ) : null}
              </Link>
              <form action={logoutAction}>
                <button className="rounded-xl px-2 py-1.5 text-xs font-semibold text-ink-500">{T('خروج', 'Log out')}</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="btn-secondary btn-sm">{T('دخول', 'Sign in')}</Link>
          )}
        </div>
      </div>
    </header>
  );
}
