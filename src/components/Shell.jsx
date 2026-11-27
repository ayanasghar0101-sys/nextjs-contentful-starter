import Link from 'next/link';

export function coins(value) {
  return Number(value || 0).toLocaleString('en-IN');
}

export function Header({ user, siteName }) {
  return (
    <header className="hdr">
      <div className="hdr-inner">
        <Link href={user ? '/home' : '/'} className="brand">
          {siteName || 'Lucky Wingo'}
        </Link>
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Link href="/wallet" className="bal">
              🪙 {coins(user.balance)}
            </Link>
            <Link href="/account" className="avatar" aria-label="Account">
              {user.username.slice(0, 1).toUpperCase()}
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Link href="/login" className="btn btn-ghost" style={{ padding: '8px 12px' }}>
              Login
            </Link>
            <Link href="/register" className="btn btn-gold" style={{ padding: '8px 12px' }}>
              Register
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

const NAV = [
  { key: 'home', href: '/home', icon: '🏠', label: 'Home' },
  { key: 'wallet', href: '/wallet', icon: '💰', label: 'Wallet' },
  { key: 'history', href: '/history', icon: '📜', label: 'History' },
  { key: 'invite', href: '/invite', icon: '🎁', label: 'Invite' },
  { key: 'account', href: '/account', icon: '👤', label: 'Account' },
];

export function BottomNav({ active }) {
  return (
    <nav className="nav">
      <div className="nav-inner">
        {NAV.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className={`nav-item${active === item.key ? ' active' : ''}`}
          >
            <span className="ico">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function Alert({ error, ok }) {
  if (!error && !ok) return null;
  return (
    <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
      {error ? <div className="err">{error}</div> : null}
      {ok ? <div className="okmsg">{ok}</div> : null}
    </div>
  );
}

const STATUS_MAP = {
  pending: ['badge-pending', 'Pending'],
  won: ['badge-win', 'Won'],
  lost: ['badge-lose', 'Lost'],
  approved: ['badge-win', 'Approved'],
  rejected: ['badge-lose', 'Rejected'],
  void: ['badge-neutral', 'Void'],
  completed: ['badge-neutral', 'Completed'],
  active: ['badge-win', 'Active'],
  blocked: ['badge-lose', 'Blocked'],
};

export function StatusBadge({ status }) {
  const [cls, label] = STATUS_MAP[status] || ['badge-neutral', status || '-'];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function ColourDots({ colours }) {
  if (!colours || !colours.length) return <span className="muted">—</span>;
  return (
    <span style={{ display: 'inline-flex', gap: 3 }}>
      {colours.map((c) => (
        <span
          key={c}
          className="dot"
          style={{
            background:
              c === 'green' ? 'var(--green)' : c === 'red' ? 'var(--red)' : 'var(--violet)',
          }}
          title={c}
        />
      ))}
    </span>
  );
}

export function timeAgo(ts) {
  if (!ts) return '-';
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function dateTime(ts) {
  if (!ts) return '-';
  const d = new Date(ts);
  return `${d.toLocaleDateString('en-GB')} ${d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}
