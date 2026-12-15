'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from './masuk.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [coopCode, setCoopCode] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cooperative_code: coopCode,
          username,
          pin,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data?.error?.message ?? 'Gagal masuk.');
        return;
      }
      router.push('/lots');
    } catch {
      setError('Tidak dapat terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="konten-utama" className={styles.halaman}>
      <div className={styles.kepala}>
        <Link href="/" className={styles.nama}>
          Jejak Gayo
        </Link>
      </div>

      <div className={styles.kartu}>
        <div className={styles.kartuKepala}>
          <h1>Masuk</h1>
          <p>Pra-pemeriksaan kebun kopi Gayo terhadap aturan bebas deforestasi (EUDR).</p>
        </div>

        <form onSubmit={handleSubmit} className={`${styles.formulir} notebook`}>
          {error && (
            <div role="alert" className="notice notice-error">
              <span>{error}</span>
            </div>
          )}

          <label className="field">
            <span className="field-label">Kode koperasi</span>
            <input
              className="input"
              value={coopCode}
              onChange={(e) => setCoopCode(e.target.value)}
              placeholder="KOP-DEV"
              autoComplete="organization"
              required
            />
          </label>

          <label className="field">
            <span className="field-label">Nama pengguna</span>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="pengurus atau petugas"
              autoComplete="username"
              autoCapitalize="none"
              required
            />
          </label>

          <label className="field">
            <span className="field-label">PIN</span>
            <input
              className="input"
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Memeriksa…' : 'Masuk'}
          </button>
        </form>
      </div>
    </main>
  );
}
