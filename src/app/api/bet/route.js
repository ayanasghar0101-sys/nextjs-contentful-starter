import { NextResponse } from 'next/server';
import { db, mutate, nextId, addTransaction } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { settleIfNeeded } from '@/lib/settle';
import { periodOf, windowOf, multiplierFor, choicesFor } from '@/lib/game';

export const dynamic = 'force-dynamic';

const NUMBER_CHOICES = Array.from({ length: 10 }, (_, i) => `n${i}`);

export async function POST(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Please sign in to place a bet' }, { status: 401 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const code = String(body.code || '');
  const choice = String(body.choice || '');
  const amount = Math.floor(Number(body.amount));

  await settleIfNeeded();

  const data = db();
  const game = data.games.find((g) => g.code === code);
  if (!game || !game.enabled) {
    return NextResponse.json({ error: 'This game is currently closed' }, { status: 400 });
  }
  if (data.settings.maintenance) {
    return NextResponse.json({ error: 'Site is under maintenance' }, { status: 400 });
  }

  const allowed = game.type === 'wingo' ? [...choicesFor(game), ...NUMBER_CHOICES] : choicesFor(game);
  if (!allowed.includes(choice)) {
    return NextResponse.json({ error: 'Invalid selection' }, { status: 400 });
  }

  const minBet = Math.max(Number(game.minBet || 10), Number(data.settings.minBet || 1));
  if (!Number.isFinite(amount) || amount < minBet) {
    return NextResponse.json({ error: `Minimum bet is ${minBet} coins` }, { status: 400 });
  }
  if (amount > Number(game.maxBet || 100000)) {
    return NextResponse.json({ error: `Maximum bet is ${game.maxBet} coins` }, { status: 400 });
  }

  const now = Date.now();
  const period = periodOf(game, now);
  const win = windowOf(game, period);
  if (now > win.endAt - 3000) {
    return NextResponse.json(
      { error: 'Round is closing, please wait for the next period' },
      { status: 400 },
    );
  }

  const multiplier = multiplierFor(game, choice);
  if (!multiplier) return NextResponse.json({ error: 'Payout not configured' }, { status: 400 });

  const result = await mutate((store) => {
    const fresh = store.users.find((u) => u.id === user.id);
    if (!fresh || fresh.status === 'blocked') return { error: 'Account unavailable' };
    if (fresh.balance < amount) return { error: 'Not enough coins, please recharge' };

    fresh.balance -= amount;
    addTransaction(store, fresh.id, 'bet', -amount, `${game.name} · period ${period}`);
    const bet = {
      id: nextId(store, 'bet', 'b'),
      userId: fresh.id,
      username: fresh.username,
      gameCode: game.code,
      period,
      choice,
      amount,
      multiplier,
      status: 'pending',
      payout: 0,
      createdAt: now,
    };
    store.bets.unshift(bet);
    if (store.bets.length > 5000) store.bets.length = 5000;
    return { bet, balance: fresh.balance };
  });

  if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });

  return NextResponse.json({
    ok: true,
    balance: result.balance,
    bet: {
      id: result.bet.id,
      period: result.bet.period,
      choice: result.bet.choice,
      amount: result.bet.amount,
      status: result.bet.status,
      payout: 0,
      result: null,
    },
  });
}
