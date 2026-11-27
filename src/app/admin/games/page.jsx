import { db } from '@/lib/db';
import { adminSaveGameAction } from '@/lib/actions';
import { Alert } from '@/components/Shell';

export const dynamic = 'force-dynamic';

const PAYOUT_LABELS = {
  green: 'Green ×',
  red: 'Red ×',
  violet: 'Violet ×',
  number: 'Exact number ×',
  big: 'Big ×',
  small: 'Small ×',
  odd: 'Odd ×',
  even: 'Even ×',
};

export default async function AdminGames({ searchParams }) {
  const sp = (await searchParams) || {};
  const data = db();

  return (
    <>
      <Alert error={sp.error} ok={sp.ok} />
      <div className="muted" style={{ fontSize: 12, marginBottom: 8, lineHeight: 1.6 }}>
        Turn games on or off, set bet limits and payout multipliers. Results are generated
        automatically for every period; changes here apply from the next round.
      </div>

      {data.games.map((game) => (
        <section key={game.code} className="card" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 800 }}>
              {game.icon} {game.name}
            </div>
            <span className="muted" style={{ fontSize: 10.5 }}>
              {game.roundSeconds}s round · {game.type}
            </span>
          </div>

          <form action={adminSaveGameAction} style={{ display: 'grid', gap: 10, marginTop: 10 }}>
            <input type="hidden" name="code" value={game.code} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="label" htmlFor={`min-${game.code}`}>
                  Min bet
                </label>
                <input
                  className="input"
                  id={`min-${game.code}`}
                  name="minBet"
                  type="number"
                  defaultValue={game.minBet}
                />
              </div>
              <div>
                <label className="label" htmlFor={`max-${game.code}`}>
                  Max bet
                </label>
                <input
                  className="input"
                  id={`max-${game.code}`}
                  name="maxBet"
                  type="number"
                  defaultValue={game.maxBet}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {Object.keys(game.payouts || {}).map((key) => (
                <div key={key}>
                  <label className="label" htmlFor={`p-${game.code}-${key}`}>
                    {PAYOUT_LABELS[key] || key}
                  </label>
                  <input
                    className="input"
                    id={`p-${game.code}-${key}`}
                    name={`payout_${key}`}
                    type="number"
                    step="0.1"
                    defaultValue={game.payouts[key]}
                  />
                </div>
              ))}
            </div>

            <label className="check-row">
              <input type="checkbox" name="enabled" defaultChecked={game.enabled} />
              <span>Game enabled for players</span>
            </label>

            <button className="btn btn-gold" type="submit" style={{ width: '100%' }}>
              Save {game.name}
            </button>
          </form>
        </section>
      ))}
    </>
  );
}
