import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { logoutAction } from '@/lib/actions';

export const dynamic = 'force-dynamic';

const TABS = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/requests', label: 'Requests' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/games', label: 'Games' },
  { href: '/admin/settings', label: 'Settings' },
];

export default async function AdminLayout({ children }) {
  const user = await getSessionUser();
  if (!user) redirect('/login?error=' + encodeURIComponent('Admin sign-in required'));
  if (user.role !== 'admin') redirect('/home?error=' + encodeURIComponent('Admin access only'));

  const data = db();
  const pending = data.requests.filter((r) => r.status === 'pending').length;

  return (
    <>
      <header className="hdr">
        <div className="hdr-inner">
          <div>
            <div className="brand" style={{ fontSize: 16 }}>
              {data.settings.siteName} · Admin
            </div>
            <div className="muted" style={{ fontSize: 10.5 }}>
              signed in as {user.username}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <Link href="/home" className="chip">
              Site
            </Link>
            <form action={logoutAction}>
              <button className="chip chip-danger" type="submit">
                Logout
              </button>
            </form>
          </div>
        </div>
        <div className="admin-tabs">
          {TABS.map((tab) => (
            <Link key={tab.href} href={tab.href} className="admin-tab">
              {tab.label}
              {tab.href === '/admin/requests' && pending > 0 ? (
                <span className="admin-tab-dot">{pending}</span>
              ) : null}
            </Link>
          ))}
        </div>
      </header>
      <main className="wrap">{children}</main>
    </>
  );
}
