'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function AppNav({
  cooperativeName,
  userDisplayName,
  role,
}: {
  cooperativeName?: string;
  userDisplayName?: string;
  role?: string;
}) {
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  return (
    <header
      style={{
        background: '#0f172a',
        color: '#ffffff',
        padding: '0.75rem 1.25rem',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
        <Link href="/" style={{ fontWeight: 800, fontSize: 18 }}>
          JEJAK GAYO
        </Link>
        <nav style={{ display: 'flex', gap: '1rem', fontSize: 14 }}>
          <Link href="/">Daftar Lot</Link>
          <Link href="/anggota">Anggota &amp; Persetujuan</Link>
          <Link href="/lapangan">Mode Lapangan</Link>
        </nav>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: 13 }}>
        {cooperativeName && <span>{cooperativeName}</span>}
        {userDisplayName && (
          <span style={{ opacity: 0.85 }}>
            ({userDisplayName} · {role})
          </span>
        )}
        <button
          type="button"
          onClick={handleLogout}
          style={{
            background: '#334155',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            padding: '6px 10px',
            cursor: 'pointer',
          }}
        >
          Keluar
        </button>
      </div>
    </header>
  );
}
