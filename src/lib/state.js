import { db } from './db';
import { periodOf, windowOf, recentResults } from './game';

export function buildState(code, user, now = Date.now()) {
  const data = db();
  const game = data.games.find((g) => g.code === code);
  if (!game) return null;

  const period = periodOf(game, now);
  const win = windowOf(game, period);
  const myBets = user
    ? data.bets.filter((b) => b.userId === user.id && b.gameCode === game.code).slice(0, 20)
    : [];

  return {
    now,
    game: {
      code: game.code,
      name: game.name,
      type: game.type,
      roundSeconds: game.roundSeconds,
      minBet: game.minBet,
      maxBet: game.maxBet,
      payouts: game.payouts,
      enabled: game.enabled,
      icon: game.icon,
      category: game.category || 'wingo',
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
  };
}
