import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { settleIfNeeded } from '@/lib/settle';
import { periodOf, windowOf, recentResults } from '@/lib/game';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code') || '';

  await settleIfNeeded();

  const data = db();
  const game = data.games.find((g) => g.code === code);
  if (!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 });

  const user = await getSessionUser();
  const now = Date.now();
  const period = periodOf(game, now);
  const win = windowOf(game, period);

  const myBets = user
    ? data.bets.filter((b) => b.userId === user.id && b.gameCode === game.code).slice(0, 20)
    : [];

  return NextResponse.json({
    now,
    game: {
      code: game.code,
      name: game.name,
      type: game.type,
      category: game.category || 'wingo',
      roundSeconds: game.roundSeconds,
      minBet: game.minBet,
      maxBet: game.maxBet,
      payouts: game.payouts,
      enabled: game.enabled,
    },
    period,
    startAt: win.startAt,
    endAt: win.endAt,
    balance: user ? user.balance : 0,
    loggedIn: Boolean(user),
    results: recentResults(game, now, 12).map((r) => ({
      period: r.period,
      label: r.label,
      colours: r.colours,
      number: r.number ?? null,
      sum: r.sum ?? null,
      dice: r.dice || null,
      digits: r.digits || null,
    })),
    bets: myBets.map((b) => ({
      id: b.id,
      period: b.period,
      choice: b.choice,
      amount: b.amount,
      status: b.status,
      payout: b.payout || 0,
      result: b.result || null,
    })),
    notice: data.settings.notice,
    maintenance: Boolean(data.settings.maintenance),
    siteName: data.settings.siteName,
  });
}
