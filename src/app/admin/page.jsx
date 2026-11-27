import { db } from '@/lib/db';
import { settleIfNeeded } from '@/lib/settle';
import { adminRequestAction, adminSettleAction, adminSeedDemoBetsAction } from '@/lib/actions';
import { Alert, StatusBadge, coins, dateTime } from '@/components/Shell';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard({ searchParams }) {
  const sp = (await searchParams) || {};
  await settleIfNeeded();

  const data = db();
  const players = data.users.filter((u) => u.role !== 'admin');
  const pending = data.requests.filter((r) => r.status === 'pending');
  const wagered = data.bets.reduce((sum, b) => sum + b.amount, 0);
  const paidOut = data.bets.reduce((sum, b) => sum + (b.payout || 0), 0);
  const houseEdge = wagered - paidOut;

  const stats = [
    { label: 'Players', value: players.length, sub: `${data.users.length} accounts` },
    { label: 'Coins in wallets', value: coins(data.users.reduce((s, u) => s + u.balance, 0)), sub: 'virtual only' },
    { label: 'Bets placed', value: data.bets.length, sub: `${coins(wagered)} wagered` },
    { label: 'Pending requests', value: pending.length, sub: `${coins(pending.reduce((s, r) => s + r.amount, 0))} coins` },
    { label: 'Payouts', value: coins(paidOut), sub: 'returned to players' },
    { label: 'House result', value: coins(houseEdge), sub: houseEdge >= 0 ? 'players down' : 'players up' },
  ];

  return (
    <>
      <Alert error={sp.error} ok={sp.ok} />

      <div className="stat-grid">
        {stats.map((stat) => (
          <div key={stat.label} className="card-flat">
            <div className="label" style={{ marginBottom: 2 }}>
              {stat.label}
            </div>
            <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--gold)' }}>{stat.value}</div>
            <div className="muted" style={{ fontSize: 10 }}>
              {stat.sub}
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <form action={adminSettleAction}>
          <button className="btn btn-ghost" type="submit">
            Settle finished rounds
          </button>
        </form>
        <form action={adminSeedDemoBetsAction}>
          <button className="btn btn-ghost" type="submit">
            Generate demo bets
          </button>
        </form>
      </div>

      <div className="section-title">Pending recharge / withdraw requests</div>
      <div className="card">
        {pending.length === 0 ? (
          <div className="muted" style={{ fontSize: 12.5 }}>
            Nothing waiting for approval.
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Player</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pending.slice(0, 12).map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.username}
                    <div className="muted" style={{ fontSize: 10 }}>
                      {dateTime(r.createdAt)}
                    </div>
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{r.type}</td>
                  <td>{coins(r.amount)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <form action={adminRequestAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="decision" value="approved" />
                        <button className="btn btn-green btn-sm" type="submit">
                          Approve
                        </button>
                      </form>
                      <form action={adminRequestAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="decision" value="rejected" />
                        <button className="btn btn-red btn-sm" type="submit">
                          Reject
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="section-title">Latest bets</div>
      <div className="card">
        <table className="tbl">
          <thead>
            <tr>
              <th>Player</th>
              <th>Game</th>
              <th>Pick</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.bets.slice(0, 12).map((b) => {
              const game = data.games.find((g) => g.code === b.gameCode);
              return (
                <tr key={b.id}>
                  <td>{b.username}</td>
                  <td className="muted">{game ? game.name : b.gameCode}</td>
                  <td>{b.choice}</td>
                  <td>{coins(b.amount)}</td>
                  <td>
                    {b.status === 'won' ? (
                      <span className="badge badge-win">+{coins(b.payout)}</span>
                    ) : (
                      <StatusBadge status={b.status} />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
