'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppNav } from '@/components/AppNav';

interface LotItem {
  id: string;
  lot_code: string;
  harvest_season: string;
  status: string;
  plot_count: number;
  green_count: number;
  yellow_count: number;
  red_count: number;
}

export default function HomePage() {
  const router = useRouter();
  const [me, setMe] = useState<{
    user: { display_name: string; role: string };
    cooperative: { name: string };
  } | null>(null);
  const [lots, setLots] = useState<LotItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [lotCode, setLotCode] = useState('');
  const [season, setSeason] = useState('2026/2027');
  const [creating, setCreating] = useState(false);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const meResp = await fetch('/api/auth/me');
      if (meResp.status === 401) {
        router.push('/login');
        return;
      }
      const meData = await meResp.json();
      setMe(meData);

      const lotsResp = await fetch('/api/lots');
      if (!lotsResp.ok) throw new Error('Gagal memuat daftar lot.');
      const lotsData = await lotsResp.json();
      setLots(lotsData.lots ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Terjadi kesalahan.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreateLot(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const resp = await fetch('/api/lots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lot_code: lotCode, harvest_season: season }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data?.error?.message ?? 'Gagal membuat lot.');
        return;
      }
      setLotCode('');
      await loadAll();
    } catch {
      setError('Gagal menghubungi server.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <AppNav
        cooperativeName={me?.cooperative?.name}
        userDisplayName={me?.user?.display_name}
        role={me?.user?.role}
      />
      <main style={{ maxWidth: 1040, margin: '1.5rem auto', padding: '0 1rem', display: 'grid', gap: '1.25rem' }}>
        <section className="card">
          <h1 style={{ marginTop: 0, fontSize: 20 }}>Daftar Lot Panen</h1>
          <form
            onSubmit={handleCreateLot}
            style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end' }}
          >
            <label style={{ flex: '1 1 200px' }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Kode Lot</div>
              <input
                className="input"
                value={lotCode}
                onChange={(e) => setLotCode(e.target.value)}
                placeholder="Contoh: LOT-2627-01"
                required
              />
            </label>
            <label style={{ flex: '1 1 160px' }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Musim Panen</div>
              <input
                className="input"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                required
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={creating}>
              {creating ? 'Menyimpan…' : 'Buat Lot Baru'}
            </button>
          </form>
        </section>

        {error && (
          <div className="card" style={{ background: '#fee2e2', color: '#991b1b' }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="card">Memuat daftar lot…</div>
        ) : lots.length === 0 ? (
          <div className="card" style={{ color: '#475569' }}>
            Belum ada lot. Buat lot baru di atas untuk mulai mengimpor atau mencatat kebun.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {lots.map((l) => (
              <div
                key={l.id}
                className="card"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 17 }}>{l.lot_code}</div>
                  <div style={{ fontSize: 13, color: '#475569' }}>
                    Musim {l.harvest_season} · Status: <strong>{l.status}</strong> · {l.plot_count} kebun
                  </div>
                  <div style={{ fontSize: 13, marginTop: 4 }}>
                    Hijau: {l.green_count} · Kuning: {l.yellow_count} · Merah: {l.red_count}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <Link className="btn btn-primary" href={`/lots/${l.id}`}>
                    Buka Dashboard
                  </Link>
                  <Link className="btn" href={`/lots/${l.id}/input`}>
                    Unggah CSV/GeoJSON
                  </Link>
                  <Link className="btn" href={`/lots/${l.id}/map`}>
                    Peta
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
