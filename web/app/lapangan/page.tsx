'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as turf from '@turf/turf';
import { AppNav } from '@/components/AppNav';
import { formatConsentStatus } from '@/components/labels';
import { ModalDialog } from '@/components/ModalDialog';
import { getSyncErrorMessage } from '@/lib/messages.id';
import { createSyncScheduler, type SyncScheduler } from '@/lib/offline/backoff';
import {
  enqueuePlot,
  listQueue,
  loadBootstrapSnapshot,
  removeQueueItems,
  requeueItem,
  saveBootstrapSnapshot,
  type BootstrapSnapshot,
  type OfflineQueueItem,
} from '@/lib/offline/queue';
import { syncOfflineQueue } from '@/lib/offline/sync';
import styles from './lapangan.module.css';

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

  // Mode titik
  const [pointCoord, setPointCoord] = useState<[number, number] | null>(null);
  const [pointAcc, setPointAcc] = useState<number | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  // Mode WALK (K-04)
  const [walkState, setWalkState] = useState<'IDLE' | 'RECORDING' | 'PAUSED' | 'DONE'>('IDLE');
  const [walkPoints, setWalkPoints] = useState<Array<{ lon: number; lat: number; acc: number }>>([]);
  const watchIdRef = useRef<number | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const schedulerRef = useRef<SyncScheduler | null>(null);
  const [editedCodes, setEditedCodes] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<OfflineQueueItem | null>(null);

  // Ambang berasal dari server (config/rules.ts) lewat snapshot bootstrap
  const rules = bootstrap?.rules;
  const areaNum = Number(declaredHa);
  const isPolygonRequired =
    rules !== undefined && Number.isFinite(areaNum) && areaNum >= rules.polygon_required_ha;
  const pendingCount = queue.filter((q) => q.status === 'PENDING').length;
  const failedItems = queue.filter((q) => q.status === 'FAILED');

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

  async function runSync(): Promise<string> {
    const res = await syncOfflineQueue();
    await refreshQueue();
    if (res.status === 'AUTH_REQUIRED') {
      setAuthRequired(true);
      setError('Sesi berakhir. Masuk lagi; antrean di perangkat ini tetap aman.');
    } else if (res.status === 'OK') {
      setAuthRequired(false);
      setNotice(`Sinkron selesai: ${res.accepted} diterima, ${res.duplicates} duplikat, ${res.failed} gagal.`);
    }
    return res.status;
  }

  const syncNow = () => void schedulerRef.current?.trigger();

  async function resendItem(item: OfflineQueueItem) {
    const code = (editedCodes[item.client_uuid] ?? item.payload.plot_code).trim();
    if (!code) return;
    await requeueItem(item.client_uuid, code);
    await refreshQueue();
    if (navigator.onLine) syncNow();
  }

  async function deleteItem(item: OfflineQueueItem) {
    await removeQueueItems([item.client_uuid]);
    await refreshQueue();
  }

  useEffect(() => {
    setOnline(navigator.onLine);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    void refreshBootstrap();
    void refreshQueue();

    const scheduler = createSyncScheduler(runSync);
    schedulerRef.current = scheduler;
    if (navigator.onLine) void scheduler.trigger();

    const onOnline = () => {
      setOnline(true);
      void scheduler.trigger();
    };
    const onOffline = () => setOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const interval = setInterval(() => {
      if (navigator.onLine) void scheduler.tick();
    }, 60_000);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      clearInterval(interval);
      scheduler.stop();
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
    if (!rules) return;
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
        if (acc > rules.walk_max_accuracy_m) return;
        const lon = Number(pos.coords.longitude.toFixed(6));
        const lat = Number(pos.coords.latitude.toFixed(6));
        setWalkPoints((prev) => {
          if (prev.length > 0) {
            const last = prev[prev.length - 1];
            if (haversineM([last.lon, last.lat], [lon, lat]) < rules.walk_min_step_m) {
              return prev;
            }
          }
          return [...prev, { lon, lat, acc }];
        });
      },
      (err) => setError(`GPS bermasalah: ${err.message}`),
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
    if (!rules || walkPoints.length < rules.walk_min_points) {
      setError(`Keliling kebun butuh minimal ${rules?.walk_min_points} titik berbeda sebelum selesai.`);
      return;
    }
    setWalkState('DONE');
  }

  async function handleSavePlot(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!rules) return;
    if (!lotId || !farmerId || !plotCode.trim()) {
      setError('Pilih lot, anggota, dan isi kode kebun.');
      return;
    }

    let geometry: { type: 'Point' | 'Polygon'; coordinates: unknown };
    let source: 'GPS' | 'WALK' = 'GPS';
    let gpsAccuracyM: number | null = pointAcc;
    let captureMeta: Record<string, unknown> | null = null;

    if (isPolygonRequired) {
      if (walkPoints.length < rules.walk_min_points) {
        setError(
          `Kebun ${rules.polygon_required_ha} ha atau lebih wajib dicatat dengan keliling kebun, minimal ${rules.walk_min_points} titik.`,
        );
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
    if (navigator.onLine) syncNow();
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
      <main id="konten-utama" className="page">
        <div className="page-head">
          <div>
            <h1>Catat kebun di lapangan</h1>
            <p>Data disimpan di perangkat ini dahulu, lalu dikirim saat ada sinyal.</p>
          </div>
        </div>

        {authRequired && (
          <div className="notice notice-error" role="alert">
            <span>
              Sesi berakhir. <Link href="/login">Masuk lagi</Link> untuk melanjutkan sinkronisasi.
            </span>
          </div>
        )}
        {error && (
          <div className="notice notice-error" role="alert">
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="notice notice-success" role="status">
            <span>{notice}</span>
          </div>
        )}
        {!rules && (
          <div className="notice notice-warning">
            <span>
              Data lot dan anggota belum ada di perangkat. Buka halaman ini satu kali saat online.
            </span>
          </div>
        )}

        <div className={styles.tata}>
          <aside className={styles.antrean} aria-label="Status dan antrean">
            <div className={styles.status} role="status">
              <div>
                <span className="muted">Sambungan</span>
                <strong>{online ? 'Online' : 'Offline'}</strong>
              </div>
              <div>
                <span className="muted">Menunggu kirim</span>
                <strong className="tabular">{pendingCount} kebun</strong>
              </div>
              {failedItems.length > 0 && (
                <div>
                  <span className="muted">Perlu perbaikan</span>
                  <strong className="tabular">{failedItems.length} kebun</strong>
                </div>
              )}
            </div>
            <button type="button" className="btn" onClick={syncNow} disabled={!online}>
              Sinkron sekarang
            </button>

            {failedItems.length > 0 && (
              <section className={styles.gagal} aria-labelledby="judul-gagal">
                <h2 id="judul-gagal" className="section-head">
                  Perlu perbaikan
                </h2>
                <ul>
                  {failedItems.map((item) => (
                    <li key={item.client_uuid}>
                      <p>
                        <strong>{item.payload.plot_code}</strong>: {getSyncErrorMessage(item.error_code)}
                      </p>
                      <input
                        className="input"
                        aria-label={`Kode kebun baru untuk ${item.payload.plot_code}`}
                        value={editedCodes[item.client_uuid] ?? item.payload.plot_code}
                        onChange={(e) =>
                          setEditedCodes((prev) => ({ ...prev, [item.client_uuid]: e.target.value }))
                        }
                      />
                      <div className="page-actions">
                        <button type="button" className="btn" onClick={() => void resendItem(item)}>
                          Kirim ulang
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => setDeleteTarget(item)}
                        >
                          Hapus
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>

          <form onSubmit={handleSavePlot} className={styles.kartu}>
            <div className={styles.isian}>
              <label className="field">
                <span className="field-label">Lot tujuan</span>
                <select
                  className="input"
                  value={lotId}
                  onChange={(e) => setLotId(e.target.value)}
                  required
                >
                  <option value="">Pilih lot</option>
                  {bootstrap?.lots.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.lot_code} ({l.harvest_season})
                    </option>
                  ))}
                </select>
              </label>

              <div>
                <label className="field">
                  <span className="field-label">Anggota pemilik kebun</span>
                  <select
                    className="input"
                    value={farmerId}
                    onChange={(e) => setFarmerId(e.target.value)}
                    required
                  >
                    <option value="">Pilih anggota</option>
                    {bootstrap?.farmers.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.member_code}, {f.full_name} ({formatConsentStatus(f.consent_status)})
                      </option>
                    ))}
                  </select>
                </label>
                <p className={styles.bantuan}>
                  Anggota belum ada? Minta pengurus menambahkan anggota.
                </p>
              </div>

              <div className={styles.dua}>
                <label className="field">
                  <span className="field-label">Kode kebun</span>
                  <input
                    className="input"
                    value={plotCode}
                    onChange={(e) => setPlotCode(e.target.value)}
                    placeholder="KBN-001"
                    required
                  />
                </label>
                <label className="field">
                  <span className="field-label">Luas (ha)</span>
                  <input
                    className="input"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    value={declaredHa}
                    onChange={(e) => setDeclaredHa(e.target.value)}
                    required
                  />
                </label>
              </div>
            </div>

            {!isPolygonRequired ? (
              <section className={`${styles.lokasi} notebook`} aria-labelledby="judul-lokasi">
                <h2 id="judul-lokasi">Titik GPS</h2>
                <p>
                  Untuk kebun di bawah {rules?.polygon_required_ha ?? '…'} ha. Berdirilah di tengah
                  kebun.
                </p>
                <button type="button" className="btn" onClick={captureSingleGps} disabled={gpsLoading}>
                  {gpsLoading ? 'Mengambil lokasi…' : pointCoord ? 'Ambil ulang titik' : 'Ambil titik GPS'}
                </button>
                {pointCoord && (
                  <dl className={styles.koordinat}>
                    <div>
                      <dt>Lintang</dt>
                      <dd className="num">{pointCoord[1].toFixed(6)}</dd>
                    </div>
                    <div>
                      <dt>Bujur</dt>
                      <dd className="num">{pointCoord[0].toFixed(6)}</dd>
                    </div>
                    <div>
                      <dt>Akurasi</dt>
                      <dd className="num">{pointAcc} m</dd>
                    </div>
                  </dl>
                )}
              </section>
            ) : (
              <section className={`${styles.lokasi} notebook`} aria-labelledby="judul-lokasi">
                <h2 id="judul-lokasi">Keliling kebun</h2>
                <p>
                  Untuk kebun {rules?.polygon_required_ha} ha atau lebih. Berjalanlah mengikuti batas
                  kebun sampai kembali ke titik awal.
                </p>
                <div className="page-actions">
                  {walkState === 'IDLE' || walkState === 'PAUSED' ? (
                    <button type="button" className="btn" onClick={() => void startWalk()}>
                      {walkState === 'PAUSED' ? 'Lanjutkan' : 'Mulai berjalan'}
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
                    Hapus titik terakhir
                  </button>
                  {walkState !== 'DONE' && (
                    <button type="button" className="btn" onClick={finishWalk}>
                      Selesai
                    </button>
                  )}
                </div>
                <p className="tabular" role="status">
                  {walkPoints.length} titik terekam
                </p>
                {svgPoints && (
                  <svg
                    viewBox="0 0 200 120"
                    className={styles.sketsa}
                    role="img"
                    aria-label="Sketsa batas kebun yang sudah terekam"
                  >
                    <polygon points={svgPoints} />
                  </svg>
                )}
              </section>
            )}

            <div className={styles.kaki}>
              <button type="submit" className="btn btn-primary" disabled={!rules}>
                Simpan ke antrean
              </button>
            </div>
          </form>
        </div>

        <ModalDialog
          open={deleteTarget !== null}
          onClose={() => setDeleteTarget(null)}
          title="Hapus dari perangkat"
          description={deleteTarget ? `Kebun ${deleteTarget.payload.plot_code}` : undefined}
          size="sm"
        >
          <p>Data kebun ini belum ada di server. Setelah dihapus, kebun harus dicatat ulang.</p>
          <div className="page-actions">
            <button
              type="button"
              className="btn btn-danger-solid"
              onClick={() => {
                if (deleteTarget) void deleteItem(deleteTarget);
                setDeleteTarget(null);
              }}
            >
              Hapus kebun
            </button>
            <button type="button" className="btn" onClick={() => setDeleteTarget(null)}>
              Batal
            </button>
          </div>
        </ModalDialog>
      </main>
    </>
  );
}
