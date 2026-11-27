import fs from 'fs';
import path from 'path';
import { DEFAULT_GAMES } from './game';
import { hashPassword } from './passwords';

const DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const FILE = path.join(DIR, 'db.json');

let cache = null;
let queue = Promise.resolve();

function baseDb() {
  return {
    users: [],
    sessions: [],
    bets: [],
    transactions: [],
    requests: [],
    games: DEFAULT_GAMES.map((g) => ({ ...g, payouts: { ...g.payouts } })),
    settings: {
      siteName: 'Lucky Wingo',
      tagline: 'Colour prediction & dice rounds — play with virtual coins',
      notice: 'Welcome! This is a virtual-coin demo. No real money is accepted or paid out.',
      currency: 'Coins',
      signupBonus: 1000,
      referralBonus: 200,
      minDeposit: 100,
      minWithdraw: 500,
      minBet: 10,
      depositEnabled: true,
      withdrawEnabled: true,
      maintenance: false,
      upiNote: 'Demo mode: recharge requests are reviewed manually by the admin.',
    },
    counters: { user: 0, bet: 0, tx: 0, req: 0, session: 0 },
  };
}

function migrate(db) {
  const base = baseDb();
  db.users = Array.isArray(db.users) ? db.users : [];
  db.sessions = Array.isArray(db.sessions) ? db.sessions : [];
  db.bets = Array.isArray(db.bets) ? db.bets : [];
  db.transactions = Array.isArray(db.transactions) ? db.transactions : [];
  db.requests = Array.isArray(db.requests) ? db.requests : [];
  db.counters = { ...base.counters, ...(db.counters || {}) };
  db.settings = { ...base.settings, ...(db.settings || {}) };
  const existing = new Map((db.games || []).map((g) => [g.code, g]));
  db.games = DEFAULT_GAMES.map((def) => {
    const saved = existing.get(def.code);
    if (!saved) return { ...def, payouts: { ...def.payouts } };
    return { ...def, ...saved, payouts: { ...def.payouts, ...(saved.payouts || {}) } };
  });
  if (!db.users.some((u) => u.role === 'admin')) {
    db.counters.user += 1;
    db.users.push({
      id: `u${db.counters.user}`,
      username: 'admin',
      phone: '',
      password: hashPassword(process.env.ADMIN_PASSWORD || 'admin123'),
      role: 'admin',
      balance: 0,
      inviteCode: 'ADMIN1',
      referredBy: null,
      status: 'active',
      createdAt: Date.now(),
    });
  }
  return db;
}

export function db() {
  if (cache) return cache;
  let raw = null;
  try {
    raw = fs.readFileSync(FILE, 'utf8');
  } catch {
    raw = null;
  }
  if (raw) {
    try {
      cache = JSON.parse(raw);
    } catch {
      cache = baseDb();
    }
  } else {
    cache = baseDb();
  }
  return migrate(cache);
}

export function persist() {
  fs.mkdirSync(DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(cache));
  fs.renameSync(tmp, FILE);
}

export function mutate(fn) {
  const run = queue.then(() => {
    const data = db();
    const out = fn(data);
    persist();
    return out;
  });
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function nextId(data, key, prefix) {
  data.counters[key] = (data.counters[key] || 0) + 1;
  return `${prefix}${data.counters[key]}`;
}

export function addTransaction(data, userId, type, amount, note, status = 'completed') {
  const user = data.users.find((u) => u.id === userId);
  const tx = {
    id: nextId(data, 'tx', 't'),
    userId,
    username: user ? user.username : '-',
    type,
    amount,
    status,
    note: note || '',
    balanceAfter: user ? user.balance : 0,
    createdAt: Date.now(),
  };
  data.transactions.unshift(tx);
  if (data.transactions.length > 5000) data.transactions.length = 5000;
  return tx;
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    phone: user.phone,
    role: user.role,
    balance: user.balance,
    inviteCode: user.inviteCode,
    status: user.status,
    createdAt: user.createdAt,
  };
}
