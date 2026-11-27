import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { changePasswordAction, logoutAction } from '@/lib/actions';
import { Header, BottomNav, Alert, coins, dateTime } from '@/components/Shell';

export const dynamic = 'force-dynamic';

export default async function AccountPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const user = await getSessionUser();
  if (!user) redirect('/login?error=' + encodeURIComponent('Please sign in first'));

  const data = db();
  const fresh = data.users.find((u) => u.id === user.id) || user;
  const myBets = data.bets.filter((b) => b.userId === user.id);

  return (
    <>
      <Header user={fresh} siteName={data.settings.siteName} />
      <main className="wrap">
        <Alert error={sp.error} ok={sp.ok} />

        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="avatar" style={{ width: 52, height: 52, fontSize: 20 }}>
              {fresh.username.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{fresh.username}</div>
              <div className="muted" style={{ fontSize: 11.5 }}>
                {fresh.role === 'admin' ? 'Administrator' : 'Player'} · joined{' '}
                {dateTime(fresh.createdAt)}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: 8,
              marginTop: 14,
            }}
          >
            <div className="card-flat" style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 800, color: 'var(--gold)' }}>{coins(fresh.balance)}</div>
              <div className="muted" style={{ fontSize: 10 }}>
                Coins
              </div>
            </div>
            <div className="card-flat" style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 800, color: 'var(--gold)' }}>{myBets.length}</div>
              <div className="muted" style={{ fontSize: 10 }}>
                Bets
              </div>
            </div>
            <div className="card-flat" style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 800, color: 'var(--gold)' }}>{fresh.inviteCode}</div>
              <div className="muted" style={{ fontSize: 10 }}>
                Invite code
              </div>
            </div>
          </div>

          {fresh.role === 'admin' ? (
            <Link href="/admin" className="btn btn-gold" style={{ width: '100%', marginTop: 12 }}>
              Open admin panel
            </Link>
          ) : null}
        </section>

        <section className="card" style={{ marginTop: 12 }}>
          <div className="section-title" style={{ margin: '0 0 8px' }}>
            Change password
          </div>
          <form action={changePasswordAction} style={{ display: 'grid', gap: 10 }}>
            <div>
              <label className="label" htmlFor="current">
                Current password
              </label>
              <input
                className="input"
                id="current"
                name="current"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="next">
                New password
              </label>
              <input
                className="input"
                id="next"
                name="next"
                type="password"
                autoComplete="new-password"
                required
              />
            </div>
            <button className="btn btn-ghost" type="submit" style={{ padding: '13px' }}>
              Update password
            </button>
          </form>
        </section>

        <section className="card" style={{ marginTop: 12 }}>
          <div className="label">Phone</div>
          <div style={{ fontSize: 14, marginBottom: 12 }}>{fresh.phone || 'Not added'}</div>
          <form action={logoutAction}>
            <button className="btn btn-red" type="submit" style={{ width: '100%', padding: '13px' }}>
              Logout
            </button>
          </form>
        </section>

        <div className="card-flat" style={{ marginTop: 14 }}>
          <div className="muted" style={{ fontSize: 11.5, lineHeight: 1.6 }}>
            {data.settings.siteName} is a virtual-coin entertainment demo. Coins cannot be bought,
            sold or exchanged for money.
          </div>
        </div>
      </main>
      <BottomNav active="account" />
    </>
  );
}
