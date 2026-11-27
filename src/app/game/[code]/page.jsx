import { notFound, redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { buildState } from '@/lib/state';
import { settleIfNeeded } from '@/lib/settle';
import { db } from '@/lib/db';
import GameClient from '@/components/GameClient';
import { Header, BottomNav } from '@/components/Shell';

export const dynamic = 'force-dynamic';

export default async function GamePage({ params }) {
  const { code } = await params;
  const user = await getSessionUser();
  if (!user) redirect('/login?error=' + encodeURIComponent('Please sign in to play'));

  await settleIfNeeded();

  const initial = buildState(code, user);
  if (!initial) notFound();

  const fresh = db().users.find((u) => u.id === user.id) || user;

  return (
    <>
      <Header user={fresh} siteName={initial.siteName} />
      <main className="wrap">
        <GameClient initial={initial} />
      </main>
      <BottomNav active="home" />
    </>
  );
}
