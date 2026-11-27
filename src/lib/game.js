import crypto from 'crypto';

export const GAME_SECRET = process.env.GAME_SECRET || 'lucky-wingo-demo-secret-v1';

const COLOUR_PAYOUTS = { green: 2, red: 2, violet: 4.5, number: 9 };
const SUM_PAYOUTS = { big: 2, small: 2, odd: 2, even: 2 };

export const GAME_CATEGORIES = [
  { key: 'wingo', name: 'Win Go', tagline: 'Colour prediction · 0-9' },
  { key: 'trx', name: 'TRX', tagline: 'Tron colour rounds' },
  { key: 'k3', name: 'K3 Dice', tagline: '3 dice · big / small' },
  { key: 'd5', name: '5D', tagline: '5 digit lottery' },
];

export const DEFAULT_GAMES = [
  {
    code: 'wingo30',
    name: 'Win Go 30s',
    category: 'wingo',
    type: 'wingo',
    roundSeconds: 30,
    enabled: true,
    minBet: 10,
    maxBet: 50000,
    payouts: { ...COLOUR_PAYOUTS },
    icon: '⚡',
  },
  {
    code: 'wingo1m',
    name: 'Win Go 1 Min',
    category: 'wingo',
    type: 'wingo',
    roundSeconds: 60,
    enabled: true,
    minBet: 10,
    maxBet: 50000,
    payouts: { ...COLOUR_PAYOUTS },
    icon: '⏱️',
  },
  {
    code: 'wingo3m',
    name: 'Win Go 3 Min',
    category: 'wingo',
    type: 'wingo',
    roundSeconds: 180,
    enabled: true,
    minBet: 10,
    maxBet: 100000,
    payouts: { ...COLOUR_PAYOUTS },
    icon: '🕒',
  },
  {
    code: 'wingo5m',
    name: 'Win Go 5 Min',
    category: 'wingo',
    type: 'wingo',
    roundSeconds: 300,
    enabled: true,
    minBet: 10,
    maxBet: 100000,
    payouts: { ...COLOUR_PAYOUTS },
    icon: '🕔',
  },
  {
    code: 'trx1m',
    name: 'TRX 1 Min',
    category: 'trx',
    type: 'wingo',
    roundSeconds: 60,
    enabled: true,
    minBet: 10,
    maxBet: 50000,
    payouts: { ...COLOUR_PAYOUTS },
    icon: '🔺',
  },
  {
    code: 'trx3m',
    name: 'TRX 3 Min',
    category: 'trx',
    type: 'wingo',
    roundSeconds: 180,
    enabled: true,
    minBet: 10,
    maxBet: 100000,
    payouts: { ...COLOUR_PAYOUTS },
    icon: '🔻',
  },
  {
    code: 'trx5m',
    name: 'TRX 5 Min',
    category: 'trx',
    type: 'wingo',
    roundSeconds: 300,
    enabled: true,
    minBet: 10,
    maxBet: 100000,
    payouts: { ...COLOUR_PAYOUTS },
    icon: '🪙',
  },
  {
    code: 'k3_1m',
    name: 'K3 Dice 1 Min',
    category: 'k3',
    type: 'dice',
    roundSeconds: 60,
    enabled: true,
    minBet: 10,
    maxBet: 50000,
    payouts: { ...SUM_PAYOUTS },
    icon: '🎲',
  },
  {
    code: 'k3_3m',
    name: 'K3 Dice 3 Min',
    category: 'k3',
    type: 'dice',
    roundSeconds: 180,
    enabled: true,
    minBet: 10,
    maxBet: 50000,
    payouts: { ...SUM_PAYOUTS },
    icon: '🎯',
  },
  {
    code: 'k3_5m',
    name: 'K3 Dice 5 Min',
    category: 'k3',
    type: 'dice',
    roundSeconds: 300,
    enabled: true,
    minBet: 10,
    maxBet: 100000,
    payouts: { ...SUM_PAYOUTS },
    icon: '🎰',
  },
  {
    code: 'k3_10m',
    name: 'K3 Dice 10 Min',
    category: 'k3',
    type: 'dice',
    roundSeconds: 600,
    enabled: true,
    minBet: 10,
    maxBet: 100000,
    payouts: { ...SUM_PAYOUTS },
    icon: '🎴',
  },
  {
    code: 'd5_1m',
    name: '5D 1 Min',
    category: 'd5',
    type: '5d',
    roundSeconds: 60,
    enabled: true,
    minBet: 10,
    maxBet: 50000,
    payouts: { ...SUM_PAYOUTS },
    icon: '🔢',
  },
  {
    code: 'd5_3m',
    name: '5D 3 Min',
    category: 'd5',
    type: '5d',
    roundSeconds: 180,
    enabled: true,
    minBet: 10,
    maxBet: 50000,
    payouts: { ...SUM_PAYOUTS },
    icon: '🧮',
  },
  {
    code: 'd5_5m',
    name: '5D 5 Min',
    category: 'd5',
    type: '5d',
    roundSeconds: 300,
    enabled: true,
    minBet: 10,
    maxBet: 100000,
    payouts: { ...SUM_PAYOUTS },
    icon: '📊',
  },
];

export const COLOUR_HEX = {
  green: '#18b76a',
  red: '#e5484d',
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

  if (game.type === '5d') {
    const digits = [buf[0] % 10, buf[1] % 10, buf[2] % 10, buf[3] % 10, buf[4] % 10];
    const sum = digits.reduce((a, b) => a + b, 0);
    return {
      kind: '5d',
      digits,
      sum,
      big: sum >= 23,
      odd: sum % 2 === 1,
      colours: [],
      label: digits.join(''),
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
  if (result.kind === 'dice' || result.kind === '5d') {
    if (choice === 'big') return Boolean(result.big);
    if (choice === 'small') return !result.big;
    if (choice === 'odd') return Boolean(result.odd);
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
  if (game.type === 'dice' || game.type === '5d') return ['big', 'small', 'odd', 'even'];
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
