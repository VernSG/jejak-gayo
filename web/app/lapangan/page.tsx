'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as turf from '@turf/turf';
import { AppNav } from '@/components/AppNav';
import {
  enqueuePlot,
  listQueue,
  loadBootstrapSnapshot,
  saveBootstrapSnapshot,
  type BootstrapSnapshot,
  type OfflineQueueItem,
} from '@/lib/offline/queue';
import { syncOfflineQueue } from '@/lib/offline/sync';

function haversineM(a: [number, number], b: [number, number]): number {
  return turf.distance(turf.point(a), turf.point(b), { units: 'meters' });
}

export default function LapanganPage() {
  const [online, setOnline] = useState(true);
  const [bootstrap, setBootstrap] = useState<BootstrapSnapshot | null>(null);
  const [queue, setQueue] = useState<OfflineQueueItem[]>([]);
  const [authRequired, setAuthRequired] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [lotId, setLotId] = useState('');
  const [farmerId, setFarmerId] = useState('');
  const [plotCode, setPlotCode] = useState('');
  const [declaredHa, setDeclaredHa] = useState('1.4');

  // Mode titik (< 4 ha)
  const [pointCoord, setPointCoord] = useState<[number, number] | null>(null);
  const [pointAcc, setPointAcc] = useState<number | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  // Mode WALK (>= 4 ha, K-04)
  const [walkState, setWalkState] = useState<'IDLE' | 'RECORDING' | 'PAUSED' | 'DONE'>('IDLE');
  const [walkPoints, setWalkPoints] = useState<Array<{ lon: number; lat: number; acc: number }>>([]);
  const watchIdRef = useRef<number | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const areaNum = Number(declaredHa);
  const isPolygonRequired = Number.isFinite(areaNum) && areaNum >= 4;

  async function refreshQueue() {
    setQueue(await listQueue());
  }

  async function refreshBootstrap() {
    const local = await loadBootstrapSnapshot();
    if (local) {
      setBootstrap(local);
      if (!lotId && local.lots[0]) setLotId(local.lots[0].id);
      if (!farmerId && local.farmers[0]) setFarmerId(local.farmers[0].id);
    }
    if (navigator.onLine) {
      try {
        const resp = await fetch('/api/field/bootstrap');
        if (resp.status === 401) {
          setAuthRequired(true);
          return;
        }
        if (resp.ok) {
          const data = await resp.json();
          await saveBootstrapSnapshot(data);
          const updated = await loadBootstrapSnapshot();
          setBootstrap(updated);
          if (updated?.lots[0]) setLotId((prev) => prev || updated.lots[0].id);
          if (updated?.farmers[0]) setFarmerId((prev) => prev || updated.farmers[0].id);
        }
      } catch {
        // tetap pakai cache lokal
      }
    }
  }

  async function runSync() {
    const res = await syncOfflineQueue();
    await refreshQueue();
    if (res.status === 'AUTH_REQUIRED') {
      setAuthRequired(true);
      setError('Sesi berakhir (401). Silakan login ulang; antrean lokal Anda tetap aman.');
    } else if (res.status === 'OK') {
      setAuthRequired(false);
      setNotice(`Sinkron selesai: ${res.accepted} diterima, ${res.duplicates} duplikat, ${res.failed} gagal.`);
    }
  }

  useEffect(() => {
    setOnline(navigator.onLine);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    void refreshBootstrap();
    void refreshQueue();

    const onOnline = () => {
      setOnline(true);
      void runSync();
    };
    const onOffline = () => setOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const interval = setInterval(() => {
      if (navigator.onLine) void runSync();
    }, 60_000);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      clearInterval(interval);
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      void wakeLockRef.current?.release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function captureSingleGps() {
    if (!navigator.geolocation) {
      setError('Perangkat tidak mendukung GPS browser.');
      return;
    }
    setGpsLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPointCoord([
          Number(pos.coords.longitude.toFixed(6)),
          Number(pos.coords.latitude.toFixed(6)),
        ]);
        setPointAcc(Number(pos.coords.accuracy.toFixed(1)));
        setGpsLoading(false);
      },
      (err) => {
        setError(`Gagal mengambil lokasi: ${err.message}`);
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    );
  }

  async function startWalk() {
    if (!navigator.geolocation) {
      setError('Perangkat tidak mendukung GPS browser.');
      return;
    }
    setError(null);
    setWalkState('RECORDING');
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock) {
        wakeLockRef.current = await nav.wakeLock.request('screen');
      }
    } catch {
      // abaikan bila Wake Lock tidak didukung
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const acc = Number(pos.coords.accuracy.toFixed(1));
        if (acc > 20) return; // WALK_MAX_ACCURACY_M default 20
        const lon = Number(pos.coords.longitude.toFixed(6));
        const lat = Number(pos.coords.latitude.toFixed(6));
        setWalkPoints((prev) => {
          if (prev.length > 0) {
            const last = prev[prev.length - 1];
            if (haversineM([last.lon, last.lat], [lon, lat]) < 5) {
              return prev; // WALK_MIN_STEP_M default 5
            }
          }
          return [...prev, { lon, lat, acc }];
        });
      },
      (err) => setError(`GPS WALK galat: ${err.message}`),
      { enableHighAccuracy: true, maximumAge: 0 },
    );
  }

  function pauseWalk() {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setWalkState('PAUSED');
  }

  function finishWalk() {
    pauseWalk();
    if (walkPoints.length < 3) {
      setError('Mode WALK membutuhkan minimal 3 titik berbeda sebelum selesai.');
      return;
    }
    setWalkState('DONE');
  }

  async function handleSavePlot(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!lotId || !farmerId || !plotCode.trim()) {
      setError('Pilih lot, anggota, dan isi kode kebun.');
      return;
    }

    let geometry: { type: 'Point' | 'Polygon'; coordinates: unknown };
    let source: 'GPS' | 'WALK' = 'GPS';
    let gpsAccuracyM: number | null = pointAcc;
    let captureMeta: Record<string, unknown> | null = null;

    if (isPolygonRequired) {
      if (walkPoints.length < 3) {
        setError('Kebun >= 4 ha wajib poligon mode WALK minimal 3 titik.');
        return;
      }
      source = 'WALK';
      const ring = walkPoints.map((p) => [p.lon, p.lat]);
      ring.push([walkPoints[0].lon, walkPoints[0].lat]);
      geometry = { type: 'Polygon', coordinates: [ring] };
      gpsAccuracyM = Math.max(...walkPoints.map((p) => p.acc));
      captureMeta = {
        point_count: walkPoints.length,
        worst_accuracy_m: gpsAccuracyM,
      };
    } else {
      if (!pointCoord) {
        setError('Ambil titik GPS terlebih dahulu.');
        return;
      }
      geometry = { type: 'Point', coordinates: pointCoord };
    }

    const clientUuid = crypto.randomUUID();
    await enqueuePlot({
      client_uuid: clientUuid,
      type: 'PLOT_CREATE',
      status: 'PENDING',
      created_at: new Date().toISOString(),
      payload: {
        client_uuid: clientUuid,
        lot_id: lotId,
        farmer_id: farmerId,
        plot_code: plotCode.trim(),
        source,
        geometry,
        declared_area_ha: areaNum,
        gps_accuracy_m: gpsAccuracyM,
        capture_meta: captureMeta,
      },
    });

    setPlotCode('');
    setPointCoord(null);
    setWalkPoints([]);
    setWalkState('IDLE');
    await refreshQueue();
    setNotice('Kebun disimpan ke antrean perangkat.');
    if (navigator.onLine) {
      void runSync();
    }
  }

  // Hitung sketsa SVG sederhana untuk WALK (tanpa ubin peta)
  const svgPoints = (() => {
    if (walkPoints.length < 2) return '';
    const lons = walkPoints.map((p) => p.lon);
    const lats = walkPoints.map((p) => p.lat);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const spanLon = Math.max(maxLon - minLon, 0.0001);
    const spanLat = Math.max(maxLat - minLat, 0.0001);
    return walkPoints
      .map((p) => {
        const x = 10 + ((p.lon - minLon) / spanLon) * 180;
        const y = 110 - ((p.lat - minLat) / spanLat) * 100;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  })();

  return (
    <>
      <AppNav />
      <main style={{ maxWidth: 680, margin: '1rem auto', padding: '0 1rem', display: 'grid', gap: '1rem' }}>
        <section className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <strong>Status:</strong> {online ? 'Online' : 'Offline'} ·{' '}
            <span>{queue.length} menunggu sinkron</span>
          </div>
          <button type="button" className="btn" onClick={() => void runSync()} disabled={!online}>
            Sinkron Sekarang
          </button>
        </section>

        {authRequired && (
          <div className="card" style={{ background: '#fee2e2', color: '#991b1b' }}>
            Sesi login berakhir. <Link href="/login" style={{ textDecoration: 'underline', fontWeight: 700 }}>Login ulang di sini</Link> untuk melanjutkan sinkronisasi.
          </div>
        )}
        {error && <div className="card" style={{ background: '#fee2e2', color: '#991b1b' }}>{error}</div>}
        {notice && <div className="card" style={{ background: '#dcfce7', color: '#14532d' }}>{notice}</div>}

        <form onSubmit={handleSavePlot} className="card" style={{ display: 'grid', gap: '0.75rem' }}>
          <h1 style={{ margin: 0, fontSize: 19 }}>Catat Kebun di Lapangan</h1>
          <label>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Lot Tujuan</div>
            <select className="input" value={lotId} onChange={(e) => setLotId(e.target.value)} required>
              <option value="">-- Pilih Lot --</option>
              {bootstrap?.lots.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lot_code} ({l.harvest_season})
                </option>
              ))}
            </select>
          </label>

          <label>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Anggota Pemilik Kebun</div>
            <select className="input" value={farmerId} onChange={(e) => setFarmerId(e.target.value)} required>
              <option value="">-- Pilih Anggota --</option>
              {bootstrap?.farmers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.member_code} — {f.full_name} ({f.consent_status})
                </option>
              ))}
            </select>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
              Anggota belum ada? Minta pengurus menambahkan anggota.
            </div>
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label>
              <div style={{ fontSize: 13, fontWeight: 600 }}>Kode Kebun</div>
              <input className="input" value={plotCode} onChange={(e) => setPlotCode(e.target.value)} placeholder="KBN-001" required />
            </label>
            <label>
              <div style={{ fontSize: 13, fontWeight: 600 }}>Luas Deklarasi (ha)</div>
              <input className="input" type="number" step="0.01" min="0.01" value={declaredHa} onChange={(e) => setDeclaredHa(e.target.value)} required />
            </label>
          </div>

          {!isPolygonRequired ? (
            <div className="card" style={{ background: '#f1f5f9' }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>Mode Titik GPS (&lt; 4 ha)</div>
              <button type="button" className="btn btn-primary" onClick={captureSingleGps} disabled={gpsLoading}>
                {gpsLoading ? 'Mengambil lokasi…' : 'Ambil Titik GPS'}
              </button>
              {pointCoord && (
                <div style={{ marginTop: 8, fontSize: 13 }}>
                  Lat: {pointCoord[1].toFixed(6)} · Lon: {pointCoord[0].toFixed(6)} · Akurasi: {pointAcc} m
                </div>
              )}
            </div>
          ) : (
            <div className="card" style={{ background: '#f1f5f9', display: 'grid', gap: 8 }}>
              <div style={{ fontWeight: 600 }}>Mode Jalan Keliling / WALK (≥ 4 ha)</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {walkState === 'IDLE' || walkState === 'PAUSED' ? (
                  <button type="button" className="btn btn-primary" onClick={() => void startWalk()}>
                    {walkState === 'PAUSED' ? 'Lanjut' : 'Mulai WALK'}
                  </button>
                ) : null}
                {walkState === 'RECORDING' && (
                  <button type="button" className="btn" onClick={pauseWalk}>
                    Jeda
                  </button>
                )}
                <button
                  type="button"
                  className="btn"
                  disabled={walkPoints.length === 0}
                  onClick={() => setWalkPoints((prev) => prev.slice(0, -1))}
                >
                  Hapus Titik Terakhir
                </button>
                {walkState !== 'DONE' && (
                  <button type="button" className="btn" onClick={finishWalk}>
                    Selesai
                  </button>
                )}
              </div>
              <div style={{ fontSize: 13 }}>Terekam {walkPoints.length} titik</div>
              {svgPoints && (
                <svg width="200" height="120" style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: 6 }}>
                  <polygon points={svgPoints} fill="rgba(15, 118, 110, 0.2)" stroke="#0f766e" strokeWidth="2" />
                </svg>
              )}
            </div>
          )}

          <button type="submit" className="btn btn-primary">
            Simpan ke Antrean
          </button>
        </form>
      </main>
    </>
  );
}
