import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { settleIfNeeded } from '@/lib/settle';
import { Header, BottomNav, StatusBadge, ColourDots, coins, dateTime } from '@/components/Shell';

export const dynamic = 'force-dynamic';

function choiceText(choice) {
  if (!choice) return '-';
  if (choice.startsWith('n')) return `No. ${choice.slice(1)}`;
  return choice.charAt(0).toUpperCase() + choice.slice(1);
}

export default async function HistoryPage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?error=' + encodeURIComponent('Please sign in first'));

  await settleIfNeeded();

  const data = db();
  const fresh = data.users.find((u) => u.id === user.id) || user;
  const bets = data.bets.filter((b) => b.userId === user.id).slice(0, 60);
  const won = bets.filter((b) => b.status === 'won').length;
  const lost = bets.filter((b) => b.status === 'lost').length;
  const wagered = bets.reduce((sum, b) => sum + b.amount, 0);
  const returned = bets.reduce((sum, b) => sum + (b.payout || 0), 0);

  return (
    <>
      <Header user={fresh} siteName={data.settings.siteName} />
      <main className="wrap">
        <section className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <div className="label" style={{ marginBottom: 2 }}>
              Total bets
            </div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{bets.length}</div>
          </div>
          <div>
            <div className="label" style={{ marginBottom: 2 }}>
              Won / Lost
            </div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>
              <span style={{ color: 'var(--green)' }}>{won}</span> /{' '}
              <span style={{ color: 'var(--red)' }}>{lost}</span>
            </div>
          </div>
          <div>
            <div className="label" style={{ marginBottom: 2 }}>
              Wagered
            </div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{coins(wagered)}</div>
          </div>
          <div>
            <div className="label" style={{ marginBottom: 2 }}>
              Returned
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--gold)' }}>
              {coins(returned)}
            </div>
          </div>
        </section>

        <div className="section-title">Bet history</div>
        <div className="card">
          {bets.length === 0 ? (
            <div className="muted" style={{ fontSize: 12.5 }}>
              No bets recorded yet.
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Game</th>
                  <th>Period</th>
                  <th>Pick</th>
                  <th>Result</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {bets.map((b) => {
                  const game = data.games.find((g) => g.code === b.gameCode);
                  return (
                    <tr key={b.id}>
                      <td>{game ? game.name : b.gameCode}</td>
                      <td className="muted">{String(b.period).slice(-6)}</td>
                      <td>{choiceText(b.choice)}</td>
                      <td>
                        {b.result ? (
                          <span style={{ display: 'inline-flex', gap: 5, alignItems: 'center' }}>
                            <strong>{b.result.label}</strong>
                            <ColourDots colours={b.result.colours} />
                          </span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>
                        {b.status === 'won' ? (
                          <span className="badge badge-win">+{coins(b.payout)}</span>
                        ) : b.status === 'pending' ? (
                          <StatusBadge status="pending" />
                        ) : (
                          <StatusBadge status={b.status} />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="section-title">Coin statement</div>
        <div className="card">
          <table className="tbl">
            <thead>
              <tr>
                <th>Type</th>
                <th>Amount</th>
                <th>Note</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {data.transactions
                .filter((t) => t.userId === user.id)
                .slice(0, 40)
                .map((t) => (
                  <tr key={t.id}>
                    <td style={{ textTransform: 'capitalize' }}>{t.type.replace(/_/g, ' ')}</td>
                    <td style={{ color: t.amount >= 0 ? 'var(--green)' : 'var(--red)' }}>
                      {t.amount >= 0 ? '+' : ''}
                      {coins(t.amount)}
                    </td>
                    <td className="muted">{t.note}</td>
                    <td className="muted">{dateTime(t.createdAt)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </main>
      <BottomNav active="history" />
    </>
  );
}
