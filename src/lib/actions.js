'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db, mutate, nextId, addTransaction } from './db';
import { hashPassword, verifyPassword, randomCode } from './passwords';
import { getSessionUser, startSession, endSession } from './auth';
import { settlePending } from './settle';
import { periodOf } from './game';

function fail(path, message) {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

function ok(path, message) {
  redirect(`${path}?ok=${encodeURIComponent(message)}`);
}

async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect('/login?error=' + encodeURIComponent('Please sign in first'));
  return user;
}

async function requireAdmin() {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') {
    redirect('/login?error=' + encodeURIComponent('Admin access only'));
  }
  return user;
}

export async function registerAction(formData) {
  const username = String(formData.get('username') || '').trim().toLowerCase();
  const phone = String(formData.get('phone') || '').trim();
  const password = String(formData.get('password') || '');
  const invite = String(formData.get('invite') || '').trim().toUpperCase();

  if (!/^[a-z0-9_]{3,16}$/.test(username)) {
    fail('/register', 'Username must be 3-16 characters (a-z, 0-9, _)');
  }
  if (password.length < 6) fail('/register', 'Password must be at least 6 characters');
  if (phone && !/^[0-9+\-\s]{6,15}$/.test(phone)) fail('/register', 'Enter a valid phone number');

  const result = await mutate((data) => {
    if (data.users.some((u) => u.username === username)) {
      return { error: 'This username is already taken' };
    }
    const referrer = invite ? data.users.find((u) => u.inviteCode === invite) : null;
    if (invite && !referrer) return { error: 'Invalid invitation code' };

    let code = randomCode(6);
    while (data.users.some((u) => u.inviteCode === code)) code = randomCode(6);

    const id = nextId(data, 'user', 'u');
    const user = {
      id,
      username,
      phone,
      password: hashPassword(password),
      role: 'user',
      balance: 0,
      inviteCode: code,
      referredBy: referrer ? referrer.id : null,
      status: 'active',
      createdAt: Date.now(),
    };
    data.users.push(user);

    const bonus = Number(data.settings.signupBonus || 0);
    if (bonus > 0) {
      user.balance += bonus;
      addTransaction(data, id, 'signup_bonus', bonus, 'Welcome bonus (virtual coins)');
    }
    if (referrer) {
      const refBonus = Number(data.settings.referralBonus || 0);
      if (refBonus > 0) {
        referrer.balance += refBonus;
        addTransaction(data, referrer.id, 'referral_bonus', refBonus, `Referral: ${username}`);
      }
    }
    return { user };
  });

  if (result.error) fail('/register', result.error);
  await startSession(result.user.id);
  redirect('/home');
}

export async function loginAction(formData) {
  const username = String(formData.get('username') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  const user = db().users.find((u) => u.username === username);
  if (!user || !verifyPassword(password, user.password)) {
    fail('/login', 'Wrong username or password');
  }
  if (user.status === 'blocked') fail('/login', 'This account is blocked by the admin');

  await startSession(user.id);
  redirect(user.role === 'admin' ? '/admin' : '/home');
}

export async function logoutAction() {
  await endSession();
  redirect('/');
}

export async function depositRequestAction(formData) {
  const user = await requireUser();
  const amount = Math.floor(Number(formData.get('amount')));
  const method = String(formData.get('method') || 'UPI / QR (demo)');
  const reference = String(formData.get('reference') || '').trim().slice(0, 60);

  if (!Number.isFinite(amount) || amount <= 0) fail('/wallet', 'Enter a valid amount');
  if (amount < Number(db().settings.minDeposit || 100)) {
    fail('/wallet', `Minimum recharge is ${db().settings.minDeposit} coins`);
  }
  if (amount > 1000000) fail('/wallet', 'Amount too large');

  await mutate((data) => {
    const id = nextId(data, 'req', 'r');
    data.requests.unshift({
      id,
      userId: user.id,
      username: user.username,
      type: 'deposit',
      amount,
      method,
      reference,
      status: 'pending',
      createdAt: Date.now(),
      note: '',
    });
  });
  ok('/wallet', 'Recharge request sent to admin for approval');
}

export async function withdrawRequestAction(formData) {
  const user = await requireUser();
  const amount = Math.floor(Number(formData.get('amount')));
  const method = String(formData.get('method') || 'UPI / QR (demo)');
  const reference = String(formData.get('reference') || '').trim().slice(0, 60);

  if (!data_ok(amount)) fail('/wallet', 'Enter a valid amount');
  if (amount < Number(db().settings.minWithdraw || 500)) {
    fail('/wallet', `Minimum withdrawal is ${db().settings.minWithdraw} coins`);
  }

  const result = await mutate((data) => {
    const fresh = data.users.find((u) => u.id === user.id);
    if (!fresh || fresh.balance < amount) return { error: 'Not enough balance' };
    fresh.balance -= amount;
    addTransaction(data, fresh.id, 'withdraw_hold', -amount, 'Withdrawal request (held)');
    const id = nextId(data, 'req', 'r');
    data.requests.unshift({
      id,
      userId: fresh.id,
      username: fresh.username,
      type: 'withdraw',
      amount,
      method,
      reference,
      status: 'pending',
      createdAt: Date.now(),
      note: '',
    });
    return { ok: true };
  });
  if (result.error) fail('/wallet', result.error);
  ok('/wallet', 'Withdrawal request sent to admin');
}

function data_ok(amount) {
  return Number.isFinite(amount) && amount > 0;
}

export async function changePasswordAction(formData) {
  const user = await requireUser();
  const current = String(formData.get('current') || '');
  const next = String(formData.get('next') || '');

  if (next.length < 6) fail('/account', 'New password must be at least 6 characters');
  const stored = db().users.find((u) => u.id === user.id);
  if (!stored || !verifyPassword(current, stored.password)) {
    fail('/account', 'Current password is incorrect');
  }

  await mutate((data) => {
    const target = data.users.find((u) => u.id === user.id);
    if (target) target.password = hashPassword(next);
  });
  ok('/account', 'Password updated successfully');
}

export async function adminRequestAction(formData) {
  await requireAdmin();
  const id = String(formData.get('id') || '');
  const raw = String(formData.get('decision') || '').toLowerCase();
  const decision = raw.startsWith('approve') ? 'approve' : raw.startsWith('reject') ? 'reject' : '';

  const result = await mutate((data) => {
    const req = data.requests.find((r) => r.id === id);
    if (!req || req.status !== 'pending') return { error: 'Request already handled' };
    const user = data.users.find((u) => u.id === req.userId);

    if (decision === 'approve') {
      req.status = 'approved';
      req.handledAt = Date.now();
      if (req.type === 'deposit' && user) {
        user.balance += req.amount;
        addTransaction(data, user.id, 'deposit', req.amount, 'Recharge approved by admin');
      }
      if (req.type === 'withdraw') {
        addTransaction(data, req.userId, 'withdraw', -req.amount, 'Withdrawal approved by admin');
      }
      return { ok: `${req.type} request ${req.id} approved` };
    }
    if (decision === 'reject') {
      req.status = 'rejected';
      req.handledAt = Date.now();
      req.note = String(formData.get('note') || '').slice(0, 120);
      if (req.type === 'withdraw' && user) {
        user.balance += req.amount;
        addTransaction(data, user.id, 'withdraw_refund', req.amount, 'Withdrawal rejected, coins returned');
      }
      return { ok: `${req.type} request ${req.id} rejected` };
    }
    return { error: 'Unknown decision' };
  });

  revalidatePath('/admin');
  revalidatePath('/admin/requests');
  if (result.error) fail('/admin/requests', result.error);
  ok('/admin/requests', result.ok);
}

export async function adminAdjustBalanceAction(formData) {
  await requireAdmin();
  const username = String(formData.get('username') || '').trim().toLowerCase();
  const amount = Math.floor(Number(formData.get('amount')));
  const note = String(formData.get('note') || '').trim().slice(0, 80) || 'Manual adjustment';

  if (!Number.isFinite(amount) || amount === 0) fail('/admin/users', 'Enter a non-zero amount');

  const result = await mutate((data) => {
    const user = data.users.find((u) => u.username === username);
    if (!user) return { error: 'User not found' };
    if (user.balance + amount < 0) return { error: 'Balance cannot go negative' };
    user.balance += amount;
    addTransaction(data, user.id, 'admin_adjust', amount, note);
    return { ok: `${amount > 0 ? 'Added' : 'Removed'} ${Math.abs(amount)} coins for ${user.username}` };
  });

  revalidatePath('/admin/users');
  if (result.error) fail('/admin/users', result.error);
  ok('/admin/users', result.ok);
}

export async function adminUserStatusAction(formData) {
  await requireAdmin();
  const userId = String(formData.get('userId') || '');
  const status = String(formData.get('status') || 'active');

  await mutate((data) => {
    const user = data.users.find((u) => u.id === userId);
    if (user && user.role !== 'admin') user.status = status === 'blocked' ? 'blocked' : 'active';
  });
  revalidatePath('/admin/users');
  ok('/admin/users', `User ${status === 'blocked' ? 'blocked' : 'unblocked'}`);
}

export async function adminResetPasswordAction(formData) {
  await requireAdmin();
  const userId = String(formData.get('userId') || '');
  const password = String(formData.get('password') || '');
  if (password.length < 6) fail('/admin/users', 'Password must be at least 6 characters');

  await mutate((data) => {
    const user = data.users.find((u) => u.id === userId);
    if (user) user.password = hashPassword(password);
  });
  revalidatePath('/admin/users');
  ok('/admin/users', 'Password updated');
}

export async function adminSaveGameAction(formData) {
  await requireAdmin();
  const code = String(formData.get('code') || '');

  await mutate((data) => {
    const game = data.games.find((g) => g.code === code);
    if (!game) return;
    game.enabled = formData.get('enabled') === 'on';
    game.minBet = Math.max(1, Math.floor(Number(formData.get('minBet')) || 10));
    game.maxBet = Math.max(game.minBet, Math.floor(Number(formData.get('maxBet')) || 10000));
    for (const key of Object.keys(game.payouts || {})) {
      const value = Number(formData.get(`payout_${key}`));
      if (Number.isFinite(value) && value > 1) game.payouts[key] = value;
    }
  });
  revalidatePath('/admin/games');
  ok('/admin/games', 'Game settings saved');
}

export async function adminSaveSettingsAction(formData) {
  await requireAdmin();

  await mutate((data) => {
    const s = data.settings;
    s.siteName = String(formData.get('siteName') || s.siteName).slice(0, 40);
    s.tagline = String(formData.get('tagline') || s.tagline).slice(0, 120);
    s.notice = String(formData.get('notice') || '').slice(0, 240);
    s.upiNote = String(formData.get('upiNote') || '').slice(0, 200);
    s.signupBonus = Math.max(0, Math.floor(Number(formData.get('signupBonus')) || 0));
    s.referralBonus = Math.max(0, Math.floor(Number(formData.get('referralBonus')) || 0));
    s.minDeposit = Math.max(1, Math.floor(Number(formData.get('minDeposit')) || 100));
    s.minWithdraw = Math.max(1, Math.floor(Number(formData.get('minWithdraw')) || 500));
    s.minBet = Math.max(1, Math.floor(Number(formData.get('minBet')) || 10));
    s.depositEnabled = formData.get('depositEnabled') === 'on';
    s.withdrawEnabled = formData.get('withdrawEnabled') === 'on';
    s.maintenance = formData.get('maintenance') === 'on';
  });
  revalidatePath('/admin/settings');
  ok('/admin/settings', 'Settings saved');
}

export async function adminSettleAction() {
  await requireAdmin();
  await mutate((data) => settlePending(data));
  revalidatePath('/admin');
  ok('/admin', 'Pending rounds settled');
}

export async function adminSeedDemoBetsAction() {
  await requireAdmin();
  await mutate((data) => {
    const now = Date.now();
    const demoUsers = data.users.filter((u) => u.role !== 'admin').slice(0, 5);
    const colours = ['green', 'red', 'violet'];
    const games = data.games.filter((g) => g.enabled);
    for (const game of games) {
      const current = periodOf(game, now);
      for (let i = 1; i <= 6; i += 1) {
        if (!demoUsers.length) break;
        const user = demoUsers[i % demoUsers.length];
        const amount = 10 * (i + 1);
        data.bets.unshift({
          id: nextId(data, 'bet', 'b'),
          userId: user.id,
          username: user.username,
          gameCode: game.code,
          period: current - i,
          choice: colours[i % 3],
          amount,
          multiplier: 2,
          status: 'pending',
          createdAt: now - i * 1000,
        });
      }
    }
    settlePending(data, now);
  });
  revalidatePath('/admin');
  ok('/admin', 'Demo bet history generated');
}
