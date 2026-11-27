import { db } from '@/lib/db';
import { settleIfNeeded } from '@/lib/settle';
import { adminRequestAction } from '@/lib/actions';
import { Alert, StatusBadge, coins, dateTime } from '@/components/Shell';

export const dynamic = 'force-dynamic';

export default async function AdminRequests({ searchParams }) {
  const sp = (await searchParams) || {};
  await settleIfNeeded();

  const data = db();
  const pending = data.requests.filter((r) => r.status === 'pending');
  const history = data.requests.filter((r) => r.status !== 'pending').slice(0, 40);

  return (
    <>
      <Alert error={sp.error} ok={sp.ok} />

      <div className="section-title" style={{ marginTop: 4 }}>
        Waiting for approval ({pending.length})
      </div>
      <div className="card">
        {pending.length === 0 ? (
          <div className="muted" style={{ fontSize: 12.5 }}>
            No pending requests. New recharge/withdraw requests from players appear here.
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Player</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Decision</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.username}
                    <div className="muted" style={{ fontSize: 10 }}>
                      {dateTime(r.createdAt)}
                    </div>
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{r.type}</td>
                  <td>{coins(r.amount)}</td>
                  <td className="muted">
                    {r.method}
                    {r.reference ? ` · ${r.reference}` : ''}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <form action={adminRequestAction} style={{ display: 'flex', gap: 4 }}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="decision" value="approved" />
                        <button className="btn btn-green btn-sm" type="submit">
                          Approve
                        </button>
                      </form>
                      <form action={adminRequestAction} style={{ display: 'flex', gap: 4 }}>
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

      <div className="section-title">Processed requests</div>
      <div className="card">
        {history.length === 0 ? (
          <div className="muted" style={{ fontSize: 12.5 }}>
            No processed requests yet.
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Player</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Status</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {history.map((r) => (
                <tr key={r.id}>
                  <td>{r.username}</td>
                  <td style={{ textTransform: 'capitalize' }}>{r.type}</td>
                  <td>{coins(r.amount)}</td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="muted">{dateTime(r.updatedAt || r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
