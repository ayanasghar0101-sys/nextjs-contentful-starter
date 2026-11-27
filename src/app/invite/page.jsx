import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { Header, BottomNav, coins, dateTime } from '@/components/Shell';

export const dynamic = 'force-dynamic';

export default async function InvitePage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?error=' + encodeURIComponent('Please sign in first'));

  const data = db();
  const fresh = data.users.find((u) => u.id === user.id) || user;
  const referred = data.users.filter((u) => u.referredBy === user.id);
  const earned = data.transactions
    .filter((t) => t.userId === user.id && t.type === 'referral_bonus')
    .reduce((sum, t) => sum + t.amount, 0);

  const h = await headers();
  const host = h.get('host') || 'localhost:3000';
  const proto = host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https';
  const link = `${proto}://${host}/register?code=${fresh.inviteCode}`;

  return (
    <>
      <Header user={fresh} siteName={data.settings.siteName} />
      <main className="wrap">
        <section className="card" style={{ padding: 18 }}>
          <div className="label">Your invitation code</div>
          <div
            style={{
              fontSize: 30,
              fontWeight: 900,
              letterSpacing: '0.14em',
              color: 'var(--gold)',
              marginBottom: 10,
            }}
          >
            {fresh.inviteCode}
          </div>
          <div className="label">Invite link</div>
          <input className="input" readOnly value={link} />
          <div className="muted" style={{ fontSize: 11.5, marginTop: 10, lineHeight: 1.55 }}>
            Every friend who registers with your code gives you{' '}
            <span className="gold" style={{ fontWeight: 700 }}>
              {coins(data.settings.referralBonus)} coins
            </span>{' '}
            instantly.
          </div>
        </section>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
          <div className="card-flat" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--gold)' }}>
              {referred.length}
            </div>
            <div className="muted" style={{ fontSize: 11 }}>
              Friends joined
            </div>
          </div>
          <div className="card-flat" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--gold)' }}>
              {coins(earned)}
            </div>
            <div className="muted" style={{ fontSize: 11 }}>
              Coins earned
            </div>
          </div>
        </div>

        <div className="section-title">Your referrals</div>
        <div className="card">
          {referred.length === 0 ? (
            <div className="muted" style={{ fontSize: 12.5 }}>
              Nobody has joined with your code yet. Share your link to start earning.
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Joined</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {referred.map((r) => (
                  <tr key={r.id}>
                    <td>{r.username}</td>
                    <td className="muted">{dateTime(r.createdAt)}</td>
                    <td>
                      <span className={r.status === 'blocked' ? 'badge badge-lose' : 'badge badge-win'}>
                        {r.status === 'blocked' ? 'Blocked' : 'Active'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
      <BottomNav active="invite" />
    </>
  );
}
