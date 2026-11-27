import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { settleIfNeeded } from '@/lib/settle';
import { depositRequestAction, withdrawRequestAction } from '@/lib/actions';
import { Header, BottomNav, Alert, StatusBadge, coins, dateTime } from '@/components/Shell';

export const dynamic = 'force-dynamic';

export default async function WalletPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const user = await getSessionUser();
  if (!user) redirect('/login?error=' + encodeURIComponent('Please sign in first'));

  await settleIfNeeded();

  const data = db();
  const fresh = data.users.find((u) => u.id === user.id) || user;
  const s = data.settings;
  const myRequests = data.requests.filter((r) => r.userId === user.id).slice(0, 10);
  const myTx = data.transactions.filter((t) => t.userId === user.id).slice(0, 15);
  const pendingCount = myRequests.filter((r) => r.status === 'pending').length;

  return (
    <>
      <Header user={fresh} siteName={s.siteName} />
      <main className="wrap">
        <Alert error={sp.error} ok={sp.ok} />

        <section className="card" style={{ textAlign: 'center', padding: 18 }}>
          <div className="label" style={{ marginBottom: 2 }}>
            Available coins
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--gold)' }}>
            🪙 {coins(fresh.balance)}
          </div>
          <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
            {pendingCount > 0
              ? `${pendingCount} request waiting for admin approval`
              : 'All requests are settled'}
          </div>
        </section>

        {s.depositEnabled ? (
          <section className="card" style={{ marginTop: 12 }}>
            <div className="section-title" style={{ margin: '0 0 8px' }}>
              Recharge (virtual coins)
            </div>
            <form action={depositRequestAction} style={{ display: 'grid', gap: 10 }}>
              <div>
                <label className="label" htmlFor="deposit-amount">
                  Amount (min {s.minDeposit})
                </label>
                <input
                  className="input"
                  id="deposit-amount"
                  name="amount"
                  type="number"
                  min={s.minDeposit}
                  defaultValue={s.minDeposit}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="deposit-method">
                  Method
                </label>
                <select className="select" id="deposit-method" name="method" defaultValue="UPI / QR (demo)">
                  <option>UPI / QR (demo)</option>
                  <option>Bank transfer (demo)</option>
                  <option>Admin credit</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="deposit-ref">
                  Reference / UTR (optional)
                </label>
                <input className="input" id="deposit-ref" name="reference" placeholder="e.g. 4587xxxx" />
              </div>
              <button className="btn btn-green" type="submit" style={{ padding: '13px' }}>
                Send recharge request
              </button>
            </form>
            <div className="muted" style={{ fontSize: 11.5, marginTop: 9, lineHeight: 1.55 }}>
              {s.upiNote}
            </div>
          </section>
        ) : null}

        <section className="card" style={{ marginTop: 12 }} id="withdraw">
          <div className="section-title" style={{ margin: '0 0 8px' }}>
            Withdraw (virtual coins)
          </div>
          {s.withdrawEnabled ? (
            <form action={withdrawRequestAction} style={{ display: 'grid', gap: 10 }}>
              <div>
                <label className="label" htmlFor="withdraw-amount">
                  Amount (min {s.minWithdraw})
                </label>
                <input
                  className="input"
                  id="withdraw-amount"
                  name="amount"
                  type="number"
                  min={s.minWithdraw}
                  defaultValue={s.minWithdraw}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="withdraw-method">
                  Method
                </label>
                <select className="select" id="withdraw-method" name="method" defaultValue="UPI / QR (demo)">
                  <option>UPI / QR (demo)</option>
                  <option>Bank transfer (demo)</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="withdraw-ref">
                  UPI ID / note (optional)
                </label>
                <input className="input" id="withdraw-ref" name="reference" placeholder="demo@upi" />
              </div>
              <button className="btn btn-ghost" type="submit" style={{ padding: '13px' }}>
                Request withdrawal
              </button>
            </form>
          ) : (
            <div className="muted" style={{ fontSize: 12.5 }}>
              Withdrawals are currently disabled by the admin.
            </div>
          )}
        </section>

        <div className="section-title">My requests</div>
        <div className="card">
          {myRequests.length === 0 ? (
            <div className="muted" style={{ fontSize: 12.5 }}>
              No recharge or withdrawal requests yet.
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>When</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {myRequests.map((r) => (
                  <tr key={r.id}>
                    <td style={{ textTransform: 'capitalize' }}>{r.type}</td>
                    <td>{coins(r.amount)}</td>
                    <td className="muted">{dateTime(r.createdAt)}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="section-title">Coin statement</div>
        <div className="card">
          {myTx.length === 0 ? (
            <div className="muted" style={{ fontSize: 12.5 }}>
              No transactions yet.
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Balance</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {myTx.map((t) => (
                  <tr key={t.id}>
                    <td style={{ textTransform: 'capitalize' }}>{t.type.replace(/_/g, ' ')}</td>
                    <td style={{ color: t.amount >= 0 ? 'var(--green)' : 'var(--red)' }}>
                      {t.amount >= 0 ? '+' : ''}
                      {coins(t.amount)}
                    </td>
                    <td className="muted">{coins(t.balanceAfter)}</td>
                    <td className="muted">{dateTime(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card-flat" style={{ marginTop: 14 }}>
          <div className="muted" style={{ fontSize: 11.5, lineHeight: 1.6 }}>
            Coins have no cash value. This demo does not process real payments — recharge and
            withdrawal requests are approved manually by the admin.
          </div>
        </div>
      </main>
      <BottomNav active="wallet" />
    </>
  );
}
