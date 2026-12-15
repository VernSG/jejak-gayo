'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { formatRole } from './labels';
import styles from './AppNav.module.css';

interface AppNavProps {
  cooperativeName?: string;
  userDisplayName?: string;
  role?: string;
}

const NAV_ITEMS = [
  { href: '/lots', label: 'Daftar lot', match: (p: string) => p.startsWith('/lots') },
  { href: '/anggota', label: 'Anggota', match: (p: string) => p.startsWith('/anggota') },
  { href: '/lapangan', label: 'Mode lapangan', match: (p: string) => p.startsWith('/lapangan') },
];

export function AppNav({ cooperativeName, userDisplayName, role }: AppNavProps) {
  const router = useRouter();
  const pathname = usePathname() ?? '/';

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  const roleText = formatRole(role);
  const identityParts = [
    cooperativeName,
    userDisplayName ? (roleText ? `${userDisplayName} (${roleText})` : userDisplayName) : undefined,
  ].filter(Boolean);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brandRow}>
          <Link href="/lots" className={styles.brand}>
            Jejak Gayo
          </Link>
        </div>

        <nav className={styles.nav} aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={
                  active ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className={styles.accountRow}>
          {identityParts.length > 0 && (
            <span className={styles.identity}>{identityParts.join(', ')}</span>
          )}
          <button type="button" onClick={handleLogout} className={`btn ${styles.logoutBtn}`}>
            <LogOut size={16} aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
