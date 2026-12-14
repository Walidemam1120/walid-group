import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { requireRole, displayPhone } from '@/lib/auth';
import { q } from '@/lib/db';
import { govLabel } from '@/lib/constants';
import { dateShort } from '@/lib/format';
import { Chip, EmptyState, PageTitle } from '@/components/ui';
import { setUserFlags } from '@/actions/admin';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  await requireRole('admin');
  const sp = await searchParams;
  const role = sp.role || '';
  const users = await q<{
    id: string; name: string | null; phone: string | null; pi_username: string | null; role: string; governorate: string | null;
    suspended: boolean; verified_badge: boolean; phone_verified: boolean; created_at: string; company_name: string | null;
  }>(
    `SELECT u.id, u.name, u.phone, u.pi_username, u.role, u.governorate, u.suspended, u.verified_badge, u.phone_verified, u.created_at, ep.company_name
       FROM users u LEFT JOIN employer_profiles ep ON ep.user_id = u.id
      WHERE ($1 = '' OR u.role = $1)
      ORDER BY u.created_at DESC LIMIT 100`,
    [role],
  );

  return (
    <div className="space-y-4">
      <PageTitle>{T('المستخدمون', 'Users')}</PageTitle>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { v: '', ar: 'الكل', en: 'All' },
          { v: 'worker', ar: 'عمال', en: 'Workers' },
          { v: 'employer', ar: 'أصحاب عمل', en: 'Employers' },
          { v: 'admin', ar: 'إدارة', en: 'Admins' },
        ].map((f) => (
          <Link
            key={f.v}
            href={`/admin/users${f.v ? `?role=${f.v}` : ''}`}
            className={`chip whitespace-nowrap ${role === f.v ? 'bg-brand-600 text-white' : 'bg-white text-ink-700 border border-ink-300/50'}`}
          >
            {f[lang]}
          </Link>
        ))}
      </div>

      {users.length === 0 ? (
        <EmptyState icon="👥" title={T('مفيش مستخدمين', 'No users')} />
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u.id} className="card p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold text-ink-900">{u.company_name || u.name || '—'}</p>
                  <p className="text-xs text-ink-500" dir="ltr">π {u.pi_username || '—'}{u.phone ? ` · ${displayPhone(u.phone)}` : ''} · {govLabel(u.governorate, lang)} · {dateShort(u.created_at, lang)}</p>
                </div>
                <div className="flex shrink-0 flex-wrap justify-end gap-1">
                  <Chip tone="muted">{u.role}</Chip>
                  {u.suspended ? <Chip tone="danger">{T('موقوف', 'Suspended')}</Chip> : null}
                  {u.verified_badge ? <Chip tone="brand">{T('موثّق', 'Verified')}</Chip> : null}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(['suspended', 'verified_badge', 'phone_verified'] as const).map((field) => (
                  <form key={field} action={setUserFlags}>
                    <input type="hidden" name="user_id" value={u.id} />
                    <input type="hidden" name="field" value={field} />
                    <input type="hidden" name="value" value={u[field] ? '0' : '1'} />
                    <button className="btn-secondary btn-sm">
                      {field === 'suspended'
                        ? u.suspended ? T('رفع الإيقاف', 'Unsuspend') : T('إيقاف', 'Suspend')
                        : field === 'verified_badge'
                          ? u.verified_badge ? T('شيل التوثيق', 'Unverify') : T('توثيق الهوية', 'Verify ID')
                          : u.phone_verified ? T('إلغاء توثيق الرقم', 'Unverify phone') : T('توثيق الرقم', 'Verify phone')}
                    </button>
                  </form>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
