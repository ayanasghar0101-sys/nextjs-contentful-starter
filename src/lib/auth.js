import { cookies } from 'next/headers';
import { db, mutate, nextId } from './db';
import { randomToken } from './passwords';

export const SESSION_COOKIE = 'lw_session';
const SESSION_TTL = 1000 * 60 * 60 * 24 * 7;

export async function getSessionUser() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const data = db();
  const session = data.sessions.find((s) => s.token === token);
  if (!session || session.expiresAt < Date.now()) return null;
  const user = data.users.find((u) => u.id === session.userId);
  if (!user || user.status === 'blocked') return null;
  return user;
}

export async function startSession(userId) {
  const token = randomToken();
  await mutate((data) => {
    data.sessions = data.sessions.filter((s) => s.expiresAt > Date.now());
    data.sessions.push({
      id: nextId(data, 'session', 's'),
      token,
      userId,
      expiresAt: Date.now() + SESSION_TTL,
    });
    if (data.sessions.length > 500) data.sessions = data.sessions.slice(-500);
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL / 1000,
  });
  return token;
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await mutate((data) => {
      data.sessions = data.sessions.filter((s) => s.token !== token);
    });
  }
  jar.delete(SESSION_COOKIE);
}
