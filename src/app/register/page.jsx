import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { registerAction } from '@/lib/actions';
import { Header, Alert } from '@/components/Shell';

export const dynamic = 'force-dynamic';

export default async function RegisterPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const user = await getSessionUser();
  if (user) redirect('/home');

  const s = db().settings;
  const invite = String(sp.code || sp.invite || '').toUpperCase();

  return (
    <>
      <Header siteName={s.siteName} />
      <main className="wrap">
        <div className="card">
          <h1 style={{ fontSize: 20, fontWeight: 900, margin: '0 0 4px' }}>Create your account</h1>
          <p className="muted" style={{ fontSize: 12.5, margin: '0 0 14px' }}>
            New players get {Number(s.signupBonus).toLocaleString('en-IN')} virtual coins.
          </p>

          <Alert error={sp.error} ok={sp.ok} />

          <form action={registerAction} style={{ display: 'grid', gap: 11 }}>
            <div>
              <label className="label" htmlFor="username">
                Username
              </label>
              <input
                className="input"
                id="username"
                name="username"
                placeholder="e.g. rahul_07"
                autoComplete="username"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="phone">
                Phone (optional)
              </label>
              <input
                className="input"
                id="phone"
                name="phone"
                placeholder="10 digit number"
                inputMode="tel"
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
                placeholder="Minimum 6 characters"
                autoComplete="new-password"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="invite">
                Invitation code
              </label>
              <input
                className="input"
                id="invite"
                name="invite"
                defaultValue={invite}
                placeholder="Optional"
              />
            </div>
            <button className="btn btn-gold" type="submit" style={{ padding: '14px' }}>
              Register
            </button>
          </form>

          <div className="muted" style={{ fontSize: 12.5, textAlign: 'center', marginTop: 14 }}>
            Already registered?{' '}
            <Link href="/login" className="gold" style={{ fontWeight: 700 }}>
              Login
            </Link>
          </div>
        </div>

        <div className="card-flat" style={{ marginTop: 12 }}>
          <div className="muted" style={{ fontSize: 11.5, lineHeight: 1.6 }}>
            Demo platform: balances are virtual coins for entertainment only. No real money is
            accepted or paid out.
          </div>
        </div>
      </main>
    </>
  );
}
