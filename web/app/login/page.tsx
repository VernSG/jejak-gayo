'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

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
      router.push('/');
    } catch {
      setError('Tidak dapat terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 400 }}>
        <h1 style={{ marginTop: 0, fontSize: 22 }}>Masuk JEJAK GAYO</h1>
        <p style={{ color: '#475569', fontSize: 14 }}>
          Pra-pemeriksaan kebun kopi Gayo terhadap aturan bebas deforestasi (EUDR).
        </p>

        {error && (
          <div
            role="alert"
            style={{
              background: '#fee2e2',
              color: '#991b1b',
              padding: '0.75rem',
              borderRadius: 8,
              marginBottom: '1rem',
              fontSize: 14,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.75rem' }}>
          <label>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
              Kode Koperasi
            </div>
            <input
              className="input"
              value={coopCode}
              onChange={(e) => setCoopCode(e.target.value)}
              placeholder="Contoh: KOP-DEV"
              required
            />
          </label>

          <label>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
              Nama Pengguna
            </div>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="pengurus atau petugas"
              required
            />
          </label>

          <label>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
              PIN
            </div>
            <input
              className="input"
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Masukkan PIN"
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
