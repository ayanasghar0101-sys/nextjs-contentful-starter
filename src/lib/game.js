import crypto from 'crypto';

export const GAME_SECRET = process.env.GAME_SECRET || 'lucky-wingo-demo-secret-v1';

export const DEFAULT_GAMES = [
  {
    code: 'wingo30',
    name: 'Win Go 30s',
    type: 'wingo',
    roundSeconds: 30,
    enabled: true,
    minBet: 10,
    maxBet: 50000,
    payouts: { green: 2, red: 2, violet: 4.5, number: 9 },
    icon: '⚡',
  },
  {
    code: 'wingo1m',
    name: 'Win Go 1 Min',
    type: 'wingo',
    roundSeconds: 60,
    enabled: true,
    minBet: 10,
    maxBet: 50000,
    payouts: { green: 2, red: 2, violet: 4.5, number: 9 },
    icon: '⏱️',
  },
  {
    code: 'wingo3m',
    name: 'Win Go 3 Min',
    type: 'wingo',
    roundSeconds: 180,
    enabled: true,
    minBet: 10,
    maxBet: 100000,
    payouts: { green: 2, red: 2, violet: 4.5, number: 9 },
    icon: '🕒',
  },
  {
    code: 'wingo5m',
    name: 'Win Go 5 Min',
    type: 'wingo',
    roundSeconds: 300,
    enabled: true,
    minBet: 10,
    maxBet: 100000,
    payouts: { green: 2, red: 2, violet: 4.5, number: 9 },
    icon: '🕔',
  },
  {
    code: 'dice1m',
    name: 'Dice 1 Min',
    type: 'dice',
    roundSeconds: 60,
    enabled: true,
    minBet: 10,
    maxBet: 50000,
    payouts: { big: 2, small: 2, odd: 2, even: 2 },
    icon: '🎲',
  },
  {
    code: 'dice3m',
    name: 'Dice 3 Min',
    type: 'dice',
    roundSeconds: 180,
    enabled: true,
    minBet: 10,
    maxBet: 50000,
    payouts: { big: 2, small: 2, odd: 2, even: 2 },
    icon: '🎯',
  },
];

export const COLOUR_HEX = {
  green: '#1fb26b',
  red: '#e03e52',
  violet: '#8b5cf6',
};

export function periodOf(game, now = Date.now()) {
  const ms = game.roundSeconds * 1000;
  return Math.floor(now / ms);
}

export function windowOf(game, period) {
  const ms = game.roundSeconds * 1000;
  return { startAt: period * ms, endAt: (period + 1) * ms };
}

function digest(gameCode, period) {
  return crypto
    .createHash('sha256')
    .update(`${GAME_SECRET}|${gameCode}|${period}`)
    .digest();
}

export function resultFor(game, period) {
  const buf = digest(game.code, period);
  if (game.type === 'dice') {
    const dice = [buf[0] % 6 + 1, buf[1] % 6 + 1, buf[2] % 6 + 1];
    const sum = dice[0] + dice[1] + dice[2];
    return {
      kind: 'dice',
      dice,
      sum,
      big: sum >= 11,
      odd: sum % 2 === 1,
      colours: [],
      label: String(sum),
    };
  }
  const number = buf[0] % 10;
  const colours = [];
  if (number === 0) colours.push('red', 'violet');
  else if (number === 5) colours.push('green', 'violet');
  else if ([1, 3, 7, 9].includes(number)) colours.push('green');
  else colours.push('red');
  return { kind: 'wingo', number, colours, label: String(number) };
}

export function multiplierFor(game, choice) {
  if (!game || !choice) return 0;
  if (choice.startsWith('n')) return Number(game.payouts?.number || 0);
  return Number(game.payouts?.[choice] || 0);
}

export function isWin(game, choice, result) {
  if (!choice || !result) return false;
  if (result.kind === 'dice') {
    if (choice === 'big') return result.big;
    if (choice === 'small') return !result.big;
    if (choice === 'odd') return result.odd;
    if (choice === 'even') return !result.odd;
    return false;
  }
  if (choice.startsWith('n')) return `n${result.number}` === choice;
  return result.colours.includes(choice);
}

export function choiceLabel(choice) {
  if (!choice) return '';
  if (choice.startsWith('n')) return `Number ${choice.slice(1)}`;
  return choice.charAt(0).toUpperCase() + choice.slice(1);
}

export function choicesFor(game) {
  if (game.type === 'dice') return ['big', 'small', 'odd', 'even'];
  return ['green', 'red', 'violet'];
}

export function recentResults(game, now = Date.now(), count = 12) {
  const current = periodOf(game, now);
  const out = [];
  for (let i = 1; i <= count; i += 1) {
    const period = current - i;
    if (period < 0) break;
    out.push({ period, ...resultFor(game, period), window: windowOf(game, period) });
  }
  return out;
}
