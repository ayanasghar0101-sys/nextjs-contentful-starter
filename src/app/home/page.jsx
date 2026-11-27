import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { settleIfNeeded } from '@/lib/settle';
import { GAME_CATEGORIES } from '@/lib/game';
import { Header, BottomNav, Alert, StatusBadge, coins, timeAgo } from '@/components/Shell';

export const dynamic = 'force-dynamic';

const TYPE_HINT = {
  wingo: 'Colour · Number',
  dice: 'Big / Small · Odd / Even',
  '5d': '5 digits · sum bet',
};

function roundLabel(seconds) {
  return seconds < 60 ? `${seconds}s` : `${Math.round(seconds / 60)}m`;
}

export default async function HomePage({ searchParams }) {
  const sp = (await searchParams) || {};
  const user = await getSessionUser();
  if (!user) redirect('/login?error=' + encodeURIComponent('Please sign in first'));

  await settleIfNeeded();

  const data = db();
  const games = data.games.filter((g) => g.enabled);
  const myBets = data.bets.filter((b) => b.userId === user.id).slice(0, 6);
  const fresh = data.users.find((u) => u.id === user.id) || user;
  const s = data.settings;

  return (
    <>
      <Header user={fresh} siteName={s.siteName} />
      <main className="wrap">
        <Alert error={sp.error} ok={sp.ok} />

        {s.maintenance ? (
          <div className="err" style={{ marginBottom: 12 }}>
            Maintenance mode is on — betting is temporarily paused.
          </div>
        ) : null}

        <section className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="label" style={{ marginBottom: 2 }}>
                Wallet balance
              </div>
              <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--gold)' }}>
                🪙 {coins(fresh.balance)}
              </div>
              <div className="muted" style={{ fontSize: 11 }}>
                Hi {fresh.username} · invite code {fresh.inviteCode}
              </div>
            </div>
            <Link href="/invite" className="badge badge-pending">
              Invite &amp; earn
            </Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9, marginTop: 14 }}>
            <Link href="/wallet" className="btn btn-green">
              Recharge
            </Link>
            <Link href="/wallet#withdraw" className="btn btn-ghost">
              Withdraw
            </Link>
          </div>
        </section>

        {s.notice ? (
          <div className="card-flat" style={{ marginTop: 12 }}>
            <div style={{ fontSize: 12, lineHeight: 1.55 }}>📢 {s.notice}</div>
          </div>
        ) : null}

        <div className="section-title">Game lobby</div>

        {GAME_CATEGORIES.map((cat) => {
          const list = games.filter((g) => (g.category || 'wingo') === cat.key);
          if (!list.length) return null;
          return (
            <div key={cat.key} style={{ marginBottom: 14 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  margin: '4px 0 8px',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 14 }}>{cat.name}</div>
                <div className="muted" style={{ fontSize: 11 }}>
                  {cat.tagline}
                </div>
              </div>
              <div className="grid-games">
                {list.map((g) => (
                  <Link key={g.code} href={`/game/${g.code}`} className="game-card">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span style={{ fontSize: 20 }}>{g.icon}</span>
                      <span className="badge badge-pending">{roundLabel(g.roundSeconds)}</span>
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 13.5 }}>{g.name}</div>
                    <div className="muted" style={{ fontSize: 10.5 }}>
                      {TYPE_HINT[g.type] || 'Colour prediction'}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}

        <div className="section-title">Recent bets</div>
        <div className="card">
          {myBets.length === 0 ? (
            <div className="muted" style={{ fontSize: 12.5 }}>
              No bets yet — open any game to start.
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Game</th>
                  <th>Pick</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {myBets.map((b) => {
                  const game = data.games.find((g) => g.code === b.gameCode);
                  return (
                    <tr key={b.id}>
                      <td>{game ? game.name : b.gameCode}</td>
                      <td style={{ textTransform: 'capitalize' }}>
                        {b.choice.startsWith('n') ? b.choice.slice(1) : b.choice}
                      </td>
                      <td>{coins(b.amount)}</td>
                      <td>
                        <StatusBadge status={b.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <Link href="/history" className="btn btn-ghost" style={{ width: '100%', marginTop: 10 }}>
            View full history
          </Link>
        </div>

        <div className="card-flat" style={{ marginTop: 14 }}>
          <div className="muted" style={{ fontSize: 11.5, lineHeight: 1.6 }}>
            Virtual coins only · last activity {timeAgo(myBets[0]?.createdAt) || 'now'} · this demo
            does not handle real money.
          </div>
        </div>
      </main>
      <BottomNav active="home" />
    </>
  );
}
