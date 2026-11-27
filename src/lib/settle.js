import { periodOf, resultFor, isWin } from './game';
import { db, mutate, addTransaction } from './db';

/**
 * Settles finished rounds only when something is actually pending, so normal
 * page loads never rewrite the data file.
 */
export async function settleIfNeeded(now = Date.now()) {
  if (!db().bets.some((b) => b.status === 'pending')) return false;
  return mutate((data) => settlePending(data, now));
}

/**
 * Settles every pending bet whose round has finished. Payouts use the
 * multiplier stored on the bet at placement time.
 */
export function settlePending(data, now = Date.now()) {
  let changed = false;
  for (const bet of data.bets) {
    if (bet.status !== 'pending') continue;
    const game = data.games.find((g) => g.code === bet.gameCode);
    if (!game) {
      bet.status = 'void';
      bet.payout = 0;
      changed = true;
      continue;
    }
    if (bet.period >= periodOf(game, now)) continue;
    const result = resultFor(game, bet.period);
    const won = isWin(game, bet.choice, result);
    bet.result = { label: result.label, colours: result.colours, kind: result.kind };
    bet.settledAt = now;
    bet.payout = won ? Math.round(bet.amount * (bet.multiplier || 0)) : 0;
    bet.status = won ? 'won' : 'lost';
    if (bet.payout > 0) {
      const user = data.users.find((u) => u.id === bet.userId);
      if (user) {
        user.balance += bet.payout;
        addTransaction(data, user.id, 'bet_win', bet.payout, `${game.name} · period ${bet.period}`);
      }
    }
    changed = true;
  }
  return changed;
}
