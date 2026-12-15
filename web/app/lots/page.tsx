'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppNav } from '@/components/AppNav';
import { formatLotStatus } from '@/components/labels';
import { ProportionStrip } from '@/components/StatusSummaryBar';
import styles from './daftarLot.module.css';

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

export default function DaftarLotPage() {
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
      <main id="konten-utama" className="page">
        <div className="page-head">
          <div>
            <h1>Daftar lot panen</h1>
            <p>Satu lot berisi semua kebun yang kopinya dijual bersama.</p>
          </div>
        </div>

        {error && (
          <div className="notice notice-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        <div className={styles.tata}>
          <section aria-label="Lot panen" className={styles.daftar}>
            {loading ? (
              <p className={styles.kosong} role="status">
                Memuat daftar lot…
              </p>
            ) : lots.length === 0 ? (
              <p className={styles.kosong}>
                Belum ada lot. Isi formulir buat lot untuk mulai mengimpor atau mencatat kebun.
              </p>
            ) : (
              <ul className={styles.lotDaftar}>
                {lots.map((l) => (
                  <li key={l.id} className={styles.lot}>
                    <div className={styles.lotJudul}>
                      <h2>
                        <Link href={`/lots/${l.id}`}>{l.lot_code}</Link>
                      </h2>
                      <p className="tabular">
                        Musim {l.harvest_season}, {l.plot_count} kebun
                      </p>
                      <p>{formatLotStatus(l.status)}</p>
                    </div>
                    <ProportionStrip
                      counts={{
                        red: l.red_count,
                        yellow: l.yellow_count,
                        green: l.green_count,
                        pending: 0,
                        total: l.plot_count,
                      }}
                    />
                    <div className={styles.lotAksi}>
                      <Link className="btn btn-primary" href={`/lots/${l.id}`}>
                        Buka lot
                      </Link>
                      <Link className="btn" href={`/lots/${l.id}/map`}>
                        Peta
                      </Link>
                      <Link className="btn" href={`/lots/${l.id}/input`}>
                        Unggah
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="judul-buat-lot" className={styles.kartu}>
            <h2 id="judul-buat-lot" className={styles.kartuKepala}>
              Buat lot baru
            </h2>
            <form onSubmit={handleCreateLot} className={styles.formulir}>
              <label className="field">
                <span className="field-label">Kode lot</span>
                <input
                  className="input"
                  value={lotCode}
                  onChange={(e) => setLotCode(e.target.value)}
                  placeholder="LOT-2627-01"
                  required
                />
              </label>
              <label className="field">
                <span className="field-label">Musim panen</span>
                <input
                  className="input"
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  required
                />
              </label>
              <button className="btn" type="submit" disabled={creating}>
                {creating ? 'Menyimpan…' : 'Buat lot'}
              </button>
            </form>
          </section>
        </div>
      </main>
    </>
  );
}
