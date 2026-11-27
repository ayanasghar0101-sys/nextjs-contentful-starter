import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { loginAction } from '@/lib/actions';
import { Header, Alert } from '@/components/Shell';

export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const user = await getSessionUser();
  if (user) redirect(user.role === 'admin' ? '/admin' : '/home');

  const s = db().settings;

  return (
    <>
      <Header siteName={s.siteName} />
      <main className="wrap">
        <div className="card">
          <h1 style={{ fontSize: 20, fontWeight: 900, margin: '0 0 4px' }}>Welcome back</h1>
          <p className="muted" style={{ fontSize: 12.5, margin: '0 0 14px' }}>
            Login to continue playing {s.siteName}.
          </p>

          <Alert error={sp.error} ok={sp.ok} />

          <form action={loginAction} style={{ display: 'grid', gap: 11 }}>
            <div>
              <label className="label" htmlFor="username">
                Username
              </label>
              <input
                className="input"
                id="username"
                name="username"
                autoComplete="username"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="password">
                Password
              </label>
              <input
                className="input"
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            <button className="btn btn-gold" type="submit" style={{ padding: '14px' }}>
              Login
            </button>
          </form>

          <div className="muted" style={{ fontSize: 12.5, textAlign: 'center', marginTop: 14 }}>
            New here?{' '}
            <Link href="/register" className="gold" style={{ fontWeight: 700 }}>
              Create account
            </Link>
          </div>
        </div>

        <div className="card-flat" style={{ marginTop: 12 }}>
          <div className="label">Demo admin</div>
          <div className="muted" style={{ fontSize: 12, lineHeight: 1.6 }}>
            Admin panel login: <span className="gold">admin</span> /{' '}
            <span className="gold">admin123</span> (change it from Account → password after first
            login).
          </div>
        </div>
      </main>
    </>
  );
}
