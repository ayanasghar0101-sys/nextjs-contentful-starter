import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { Header, BottomNav } from '@/components/Shell';

export const dynamic = 'force-dynamic';

export default async function LandingPage() {
  const user = await getSessionUser();
  if (user) redirect(user.role === 'admin' ? '/admin' : '/home');

  const data = db();
  const games = data.games.filter((g) => g.enabled);
  const s = data.settings;

  return (
    <>
      <Header siteName={s.siteName} />
      <main className="wrap">
        <section className="card" style={{ padding: 18 }}>
          <div className="badge badge-pending" style={{ marginBottom: 10 }}>
            Virtual coins only · no real money
          </div>
          <h1 style={{ fontSize: 26, lineHeight: 1.15, margin: '0 0 8px', fontWeight: 900 }}>
            {s.siteName}
            <span className="gold"> — colour prediction</span>
          </h1>
          <p className="muted" style={{ fontSize: 13.5, margin: '0 0 14px', lineHeight: 1.55 }}>
            {s.tagline}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            <Link href="/register" className="btn btn-gold">
              Create account
            </Link>
            <Link href="/login" className="btn btn-ghost">
              Login
            </Link>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: 8,
              marginTop: 14,
            }}
          >
            <div className="card-flat" style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 800, color: 'var(--gold)' }}>
                {Number(s.signupBonus).toLocaleString('en-IN')}
              </div>
              <div className="muted" style={{ fontSize: 10 }}>
                Signup coins
              </div>
            </div>
            <div className="card-flat" style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 800, color: 'var(--gold)' }}>
                {Number(s.referralBonus).toLocaleString('en-IN')}
              </div>
              <div className="muted" style={{ fontSize: 10 }}>
                Invite bonus
              </div>
            </div>
            <div className="card-flat" style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 800, color: 'var(--gold)' }}>{games.length}</div>
              <div className="muted" style={{ fontSize: 10 }}>
                Live games
              </div>
            </div>
          </div>
        </section>

        <div className="section-title">Games</div>
        <div className="grid-games">
          {games.map((g) => (
            <Link key={g.code} href={`/game/${g.code}`} className="game-card">
              <div style={{ fontSize: 22 }}>{g.icon}</div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>{g.name}</div>
              <div className="muted" style={{ fontSize: 11 }}>
                {g.roundSeconds}s round · {g.type === 'dice' ? 'Dice' : 'Colour'}
              </div>
              <span className="badge badge-win" style={{ alignSelf: 'flex-start' }}>
                Play
              </span>
            </Link>
          ))}
        </div>

        <div className="section-title">How it works</div>
        <div className="card" style={{ display: 'grid', gap: 10 }}>
          {[
            ['1. Register', 'Create an account — invite code is optional.'],
            ['2. Recharge', 'Send a virtual recharge request; admin approves it.'],
            ['3. Play', 'Pick a colour or number before the round closes.'],
            ['4. Win', 'Winning coins are credited to your wallet instantly.'],
          ].map(([title, text]) => (
            <div key={title} style={{ display: 'flex', gap: 10 }}>
              <div style={{ fontWeight: 800, color: 'var(--gold)', fontSize: 12.5, minWidth: 82 }}>
                {title}
              </div>
              <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.5 }}>
                {text}
              </div>
            </div>
          ))}
        </div>

        <div className="card-flat" style={{ marginTop: 14 }}>
          <div style={{ fontSize: 12, lineHeight: 1.6 }} className="muted">
            <strong style={{ color: 'var(--text)' }}>Important:</strong> this is an entertainment
            demo built with virtual coins. It does not accept deposits, does not pay out real money
            and is not connected to any betting service. Real-money gambling requires a licence in
            most countries.
          </div>
        </div>
      </main>
      <BottomNav active="home" />
    </>
  );
}
