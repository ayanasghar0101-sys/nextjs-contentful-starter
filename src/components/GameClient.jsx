'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

const NUM_COLOURS = {
  0: ['red', 'violet'],
  1: ['green'],
  2: ['red'],
  3: ['green'],
  4: ['red'],
  5: ['green', 'violet'],
  6: ['red'],
  7: ['green'],
  8: ['red'],
  9: ['green'],
};

const AMOUNTS = [10, 50, 100, 500, 1000, 5000];

const LABELS = {
  green: 'Green',
  red: 'Red',
  violet: 'Violet',
  big: 'Big',
  small: 'Small',
  odd: 'Odd',
  even: 'Even',
};

function label(choice) {
  if (!choice) return '';
  if (choice.startsWith('n')) return `No. ${choice.slice(1)}`;
  return LABELS[choice] || choice;
}

function dotStyle(colour) {
  return {
    background:
      colour === 'green' ? 'var(--green)' : colour === 'red' ? 'var(--red)' : 'var(--violet)',
  };
}

function coins(value) {
  return Number(value || 0).toLocaleString('en-IN');
}

export default function GameClient({ initial, siblings = [] }) {
  const [state, setState] = useState(initial);
  const [tab, setTab] = useState('colour');
  const [choice, setChoice] = useState(null);
  const [amount, setAmount] = useState(initial.game.minBet || 10);
  const [skew, setSkew] = useState(0);
  const [tick, setTick] = useState(() => Date.now());
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/state?code=${initial.game.code}`, { cache: 'no-store' });
      if (!res.ok) return;
      const payload = await res.json();
      setSkew(payload.now - Date.now());
      setState((prev) => ({ ...payload, game: { ...prev.game, ...payload.game } }));
    } catch {
      /* keep last known state */
    }
  }, [initial.game.code]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 2500);
    return () => clearInterval(id);
  }, [refresh]);

  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const now = tick + skew;
  const total = Math.max(1, state.endAt - state.startAt);
  const remainingMs = Math.max(0, state.endAt - now);
  const remaining = Math.ceil(remainingMs / 1000);
  const locked = remainingMs <= 3000;
  const pct = Math.max(0, Math.min(100, (remainingMs / total) * 100));
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');

  const payouts = state.game.payouts || {};
  const isSumGame = state.game.type === 'dice' || state.game.type === '5d';

  async function placeBet() {
    setMsg(null);
    if (!choice) {
      setMsg({ type: 'error', text: 'Select a colour or number first' });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/bet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: state.game.code, choice, amount: Number(amount) }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setState((prev) => ({
          ...prev,
          balance: data.balance,
          bets: [data.bet, ...prev.bets].slice(0, 20),
        }));
        setMsg({
          type: 'ok',
          text: `Bet placed: ${label(choice)} · ${coins(amount)} coins`,
        });
      } else {
        setMsg({ type: 'error', text: data.error || 'Bet could not be placed' });
      }
    } catch {
      setMsg({ type: 'error', text: 'Network error, please try again' });
    }
    setBusy(false);
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {siblings.length > 1 ? (
        <div className="scroll-x">
          {siblings.map((s) => (
            <Link
              key={s.code}
              href={`/game/${s.code}`}
              className={`chip${s.code === state.game.code ? ' chip-active' : ''}`}
            >
              {s.name}
            </Link>
          ))}
        </div>
      ) : null}
      {state.maintenance ? (
        <div className="err">Maintenance mode is on — betting is paused by the admin.</div>
      ) : null}

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 22 }}>{state.game.icon || '🎮'}</span>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>{state.game.name}</div>
              <div className="muted" style={{ fontSize: 11 }}>
                {state.game.roundSeconds}s rounds · min {state.game.minBet}
              </div>
            </div>
          </div>
          <div className="bal">🪙 {coins(state.balance)}</div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            marginTop: 14,
          }}
        >
          <div>
            <div className="label" style={{ marginBottom: 2 }}>
              Period
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.04em' }}>
              {state.period}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="label" style={{ marginBottom: 2 }}>
              {locked ? 'Closing' : 'Time left'}
            </div>
            <div className="timer" style={{ fontSize: 26, color: locked ? 'var(--red)' : 'var(--gold)' }}>
              {mm}:{ss}
            </div>
          </div>
        </div>

        <div className="progress" style={{ marginTop: 10 }}>
          <span style={{ width: `${pct}%` }} />
        </div>

        <div className="label" style={{ marginTop: 14 }}>
          Last results
        </div>
        <div className="scroll-x">
          {state.results.map((r) => (
            <div
              key={r.period}
              className="card-flat"
              style={{ minWidth: 58, padding: '8px 6px', textAlign: 'center' }}
            >
              <div
                style={{
                  fontWeight: 800,
                  fontSize: r.digits ? 11 : 16,
                  letterSpacing: r.digits ? '0.04em' : 0,
                }}
              >
                {r.label}
              </div>
              <div style={{ display: 'flex', gap: 2, justifyContent: 'center', marginTop: 4 }}>
                {r.digits
                  ? null
                  : (r.colours.length ? r.colours : ['green']).map((c) => (
                      <span
                        key={c}
                        className="dot"
                        style={{ ...dotStyle(c), width: 10, height: 10 }}
                      />
                    ))}
              </div>
              <div className="muted" style={{ fontSize: 9, marginTop: 4 }}>
                {String(r.period).slice(-5)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        {isSumGame ? (
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {['big', 'small', 'odd', 'even'].map((c) => (
              <button
                key={c}
                type="button"
                aria-label={label(c)}
                aria-pressed={choice === c}
                onClick={() => setChoice(c)}
                className={`btn ${choice === c ? 'btn-gold' : 'btn-ghost'}`}
                style={{ flexDirection: 'column', gap: 2, padding: '12px 8px' }}
              >
                <span style={{ textTransform: 'capitalize' }}>{c}</span>
                <span style={{ fontSize: 11, opacity: 0.8 }}>{payouts[c] || 2}x</span>
              </button>
            ))}
            </div>
            {state.game.type === '5d' ? (
              <div className="muted" style={{ fontSize: 11, lineHeight: 1.5 }}>
                Five digits are drawn each round — sum 23-45 pays Big, sum 0-22 pays Small.
              </div>
            ) : null}
          </div>
        ) : (
          <>
            <div className="scroll-x" style={{ marginBottom: 10 }}>
              <button
                type="button"
                className={`chip${tab === 'colour' ? ' chip-active' : ''}`}
                onClick={() => setTab('colour')}
              >
                Colour
              </button>
              <button
                type="button"
                className={`chip${tab === 'number' ? ' chip-active' : ''}`}
                onClick={() => setTab('number')}
              >
                Number
              </button>
            </div>

            {tab === 'colour' ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                {['green', 'red', 'violet'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setChoice(c)}
                    className={`btn ${c === 'green' ? 'btn-green' : c === 'red' ? 'btn-red' : 'btn-violet'}`}
                    style={{
                      flexDirection: 'column',
                      gap: 2,
                      padding: '12px 6px',
                      outline: choice === c ? '2px solid var(--gold)' : 'none',
                    }}
                  >
                    <span style={{ textTransform: 'capitalize' }}>{c}</span>
                    <span style={{ fontSize: 11, opacity: 0.85 }}>{payouts[c] || 2}x</span>
                  </button>
                ))}
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 7 }}>
                {Array.from({ length: 10 }, (_, n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setChoice(`n${n}`)}
                    className={`num-btn${choice === `n${n}` ? ' sel' : ''}`}
                  >
                    <div>{n}</div>
                    <div style={{ display: 'flex', gap: 2, justifyContent: 'center', marginTop: 3 }}>
                      {NUM_COLOURS[n].map((c) => (
                        <span
                          key={c}
                          className="dot"
                          style={{ ...dotStyle(c), width: 8, height: 8, border: 'none' }}
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        <div className="label" style={{ marginTop: 14 }}>
          Bet amount
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
          {AMOUNTS.map((a) => (
            <button
              key={a}
              type="button"
              className={`chip${Number(amount) === a ? ' chip-active' : ''}`}
              onClick={() => setAmount(a)}
            >
              {a >= 1000 ? `${a / 1000}k` : a}
            </button>
          ))}
        </div>
        <input
          className="input"
          style={{ marginTop: 8 }}
          type="number"
          inputMode="numeric"
          min={state.game.minBet}
          max={state.game.maxBet}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />

        <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center' }}>
          <div className="muted" style={{ fontSize: 11.5 }}>
            Selected: <span className="gold" style={{ fontWeight: 700 }}>{label(choice) || '—'}</span>
            {choice && payouts[choice.startsWith('n') ? 'number' : choice]
              ? ` · pays ${payouts[choice.startsWith('n') ? 'number' : choice]}x`
              : ''}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-gold"
          style={{ width: '100%', marginTop: 10, padding: '14px' }}
          onClick={placeBet}
          disabled={busy || locked || !state.loggedIn}
        >
          {locked ? 'Round closing…' : busy ? 'Placing bet…' : 'Place bet'}
        </button>

        {msg ? (
          <div className={msg.type === 'error' ? 'err' : 'okmsg'} style={{ marginTop: 10 }}>
            {msg.text}
          </div>
        ) : null}
      </div>

      <div className="card">
        <div className="section-title" style={{ margin: '0 0 8px' }}>
          My bets in {state.game.name}
        </div>
        {state.bets.length === 0 ? (
          <div className="muted" style={{ fontSize: 12.5 }}>
            No bets yet. Pick a colour and place your first bet.
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Period</th>
                <th>Pick</th>
                <th>Amount</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {state.bets.map((b) => (
                <tr key={b.id}>
                  <td className="muted">{String(b.period).slice(-6)}</td>
                  <td>{label(b.choice)}</td>
                  <td>{coins(b.amount)}</td>
                  <td>
                    {b.status === 'pending' ? (
                      <span className="badge badge-pending">Pending</span>
                    ) : b.status === 'won' ? (
                      <span className="badge badge-win">+{coins(b.payout)}</span>
                    ) : b.status === 'void' ? (
                      <span className="badge badge-neutral">Void</span>
                    ) : (
                      <span className="badge badge-lose">-{coins(b.amount)}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
