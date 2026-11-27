import { db } from '@/lib/db';
import { settleIfNeeded } from '@/lib/settle';
import {
  adminAdjustBalanceAction,
  adminUserStatusAction,
  adminResetPasswordAction,
} from '@/lib/actions';
import { Alert, coins, dateTime } from '@/components/Shell';

export const dynamic = 'force-dynamic';

export default async function AdminUsers({ searchParams }) {
  const sp = (await searchParams) || {};
  await settleIfNeeded();

  const data = db();
  const users = [...data.users].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return (
    <>
      <Alert error={sp.error} ok={sp.ok} />

      <div className="section-title" style={{ marginTop: 4 }}>
        Manual coin adjustment
      </div>
      <div className="card">
        <form
          action={adminAdjustBalanceAction}
          style={{ display: 'grid', gap: 10, gridTemplateColumns: '1fr 1fr' }}
        >
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="label" htmlFor="adj-user">
              Username
            </label>
            <input className="input" id="adj-user" name="username" placeholder="player name" required />
          </div>
          <div>
            <label className="label" htmlFor="adj-amount">
              Amount (+/-)
            </label>
            <input className="input" id="adj-amount" name="amount" type="number" defaultValue={100} required />
          </div>
          <div>
            <label className="label" htmlFor="adj-note">
              Note
            </label>
            <input className="input" id="adj-note" name="note" placeholder="bonus / correction" />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <button className="btn btn-gold" type="submit" style={{ width: '100%' }}>
              Apply adjustment
            </button>
          </div>
        </form>
      </div>

      <div className="section-title">All accounts ({users.length})</div>
      <div className="card">
        <table className="tbl">
          <thead>
            <tr>
              <th>Player</th>
              <th>Balance</th>
              <th>Status</th>
              <th>Controls</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  {u.username}
                  <div className="muted" style={{ fontSize: 10 }}>
                    {u.role === 'admin' ? 'admin' : 'player'} · {dateTime(u.createdAt)}
                  </div>
                </td>
                <td>{coins(u.balance)}</td>
                <td>
                  <span className={u.status === 'blocked' ? 'badge badge-lose' : 'badge badge-win'}>
                    {u.status}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'grid', gap: 5 }}>
                    {u.role === 'admin' ? (
                      <span className="muted" style={{ fontSize: 10.5 }}>
                        Protected account
                      </span>
                    ) : (
                      <>
                        <form action={adminUserStatusAction} style={{ display: 'flex', gap: 5 }}>
                          <input type="hidden" name="userId" value={u.id} />
                          <input
                            type="hidden"
                            name="status"
                            value={u.status === 'blocked' ? 'active' : 'blocked'}
                          />
                          <button
                            className={u.status === 'blocked' ? 'btn btn-green btn-sm' : 'btn btn-red btn-sm'}
                            type="submit"
                          >
                            {u.status === 'blocked' ? 'Unblock' : 'Block'}
                          </button>
                        </form>
                        <form action={adminResetPasswordAction} style={{ display: 'flex', gap: 5 }}>
                          <input type="hidden" name="userId" value={u.id} />
                          <input
                            className="input input-sm"
                            name="password"
                            placeholder="new password"
                            required
                            style={{ minWidth: 120 }}
                          />
                          <button className="btn btn-ghost btn-sm" type="submit">
                            Reset
                          </button>
                        </form>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
