'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AiModeBadge } from '@/components/AiModeBadge';
import { AppNav } from '@/components/AppNav';
import { TrafficLightChip } from '@/components/TrafficLightChip';

interface PlotSummary {
  id: string;
  plot_code: string;
  farmer: string;
  village: string | null;
  consent_status: string;
  input_mode: 'POINT' | 'POLYGON';
  area_ha: number | null;
  light: 'GREEN' | 'YELLOW' | 'RED' | null;
  reason_code: string | null;
  reason_message: string | null;
  data_source: string | null;
}

interface CompareData {
  plot: {
    id: string;
    plot_code: string;
    farmer_name: string;
    village: string | null;
    input_mode: string;
    source: string;
    declared_area_ha: number | null;
    computed_area_ha: number | null;
    gps_accuracy_m: number | null;
  };
  thumb_base_url: string | null;
  thumb_cur_url: string | null;
  issues: Array<{ code: string; severity: string; message: string; detail: unknown }>;
  check: {
    light: 'GREEN' | 'YELLOW' | 'RED' | null;
    reason_code: string | null;
    reason_message: string | null;
    class_pred: string | null;
    probs: Record<string, number> | null;
    confidence: number | null;
    cos_sim: number | null;
    euclid_dist: number | null;
    coffee_p_base: number | null;
    coffee_p_cur: number | null;
    model_version: string | null;
    data_source: string | null;
  } | null;
}

export default function LotDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [data, setData] = useState<{
    lot: { id: string; lot_code: string; harvest_season: string; status: string };
    latest_run: {
      id: string;
      state: string;
      mode: string;
      years: { baseline: number; embedding: number; coffee: number };
      total: number;
      done: number;
      error_code: string | null;
    } | null;
    counts: { green: number; yellow: number; red: number; pending: number; total: number };
    plots: PlotSummary[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterLight, setFilterLight] = useState<string>('ALL');
  const [checking, setChecking] = useState(false);

  const [detail, setDetail] = useState<CompareData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [exportOpen, setExportOpen] = useState(false);
  const [includeYellow, setIncludeYellow] = useState(false);
  const [includeName, setIncludeName] = useState(false);
  const [exportResult, setExportResult] = useState<{
    geojson_url: string;
    pdf_url: string;
    sha256: { geojson: string; pdf: string };
    plots_included: number;
    is_simulation: boolean;
  } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  async function loadLot() {
    try {
      const resp = await fetch(`/api/lots/${id}`);
      if (resp.status === 401) {
        router.push('/login');
        return;
      }
      const json = await resp.json();
      if (!resp.ok) {
        setError(json?.error?.message ?? 'Gagal memuat lot.');
        return;
      }
      setData(json);
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadLot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Polling 2 detik saat run RUNNING (FR-20)
  useEffect(() => {
    if (data?.latest_run?.state !== 'RUNNING') return;
    const t = setInterval(() => {
      void loadLot();
    }, 2000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.latest_run?.state]);

  async function handleRunCheck() {
    setChecking(true);
    setError(null);
    try {
      const resp = await fetch(`/api/lots/${id}/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setError(json?.error?.message ?? 'Gagal menjalankan cek.');
        return;
      }
      await loadLot();
    } catch {
      setError('Gagal menghubungi server.');
    } finally {
      setChecking(false);
    }
  }

  async function openDetail(plotId: string) {
    setDetailLoading(true);
    try {
      const resp = await fetch(`/api/plots/${plotId}/compare`);
      if (resp.ok) {
        setDetail(await resp.json());
      }
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleExport() {
    if (!data?.latest_run) return;
    setExportError(null);
    setExportResult(null);
    const resp = await fetch(`/api/lots/${id}/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        run_id: data.latest_run.id,
        include: includeYellow ? ['GREEN', 'YELLOW'] : ['GREEN'],
        include_producer_name: includeName,
      }),
    });
    const json = await resp.json();
    if (!resp.ok) {
      setExportError(json?.error?.message ?? 'Gagal mengekspor paket bukti.');
      return;
    }
    setExportResult(json);
  }

  const visiblePlots =
    data?.plots.filter((p) =>
      filterLight === 'ALL' ? true : (p.light ?? 'PENDING') === filterLight,
    ) ?? [];

  return (
    <>
      <AppNav />
      <main style={{ maxWidth: 1120, margin: '1.5rem auto', padding: '0 1rem', display: 'grid', gap: '1rem' }}>
        {loading ? (
          <div className="card">Memuat dashboard lot…</div>
        ) : error ? (
          <div className="card" style={{ background: '#fee2e2', color: '#991b1b' }}>
            {error}
          </div>
        ) : data ? (
          <>
            <section className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <h1 style={{ margin: 0, fontSize: 22 }}>{data.lot.lot_code}</h1>
                  <AiModeBadge mode={data.latest_run?.mode} />
                </div>
                <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>
                  Musim {data.lot.harvest_season} · Status Lot: <strong>{data.lot.status}</strong>
                  {data.latest_run && (
                    <span>
                      {' '}· Tahun data: {data.latest_run.years.baseline} vs {data.latest_run.years.embedding} (pembukaan setelah {data.latest_run.years.embedding} tidak terdeteksi)
                    </span>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <Link className="btn" href={`/lots/${id}/input`}>
                  Unggah CSV/GeoJSON
                </Link>
                <Link className="btn" href={`/lots/${id}/map`}>
                  Peta Lampu
                </Link>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={checking || data.latest_run?.state === 'RUNNING' || data.counts.total === 0}
                  onClick={handleRunCheck}
                >
                  {data.latest_run?.state === 'RUNNING'
                    ? `Memeriksa (${data.latest_run.done}/${data.latest_run.total})…`
                    : 'Jalankan Cek'}
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={!data.latest_run || data.latest_run.state !== 'DONE'}
                  onClick={() => {
                    setExportResult(null);
                    setExportError(null);
                    setExportOpen(true);
                  }}
                >
                  Ekspor Paket Bukti
                </button>
              </div>
            </section>

            <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
              {[
                { key: 'ALL', label: 'Total Kebun', val: data.counts.total },
                { key: 'GREEN', label: 'Hijau (Aman)', val: data.counts.green },
                { key: 'YELLOW', label: 'Kuning (Perbaiki/Cek)', val: data.counts.yellow },
                { key: 'RED', label: 'Merah (Wajib Lapangan)', val: data.counts.red },
                { key: 'PENDING', label: 'Belum Dicek', val: data.counts.pending },
              ].map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setFilterLight(c.key)}
                  className="card"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor: filterLight === c.key ? '#0f766e' : '#cbd5e1',
                  }}
                >
                  <div style={{ fontSize: 13, color: '#475569' }}>{c.label}</div>
                  <div style={{ fontSize: 24, fontWeight: 800 }}>{c.val}</div>
                </button>
              ))}
            </section>

            <section className="card">
              {visiblePlots.length === 0 ? (
                <div style={{ color: '#475569' }}>
                  Belum ada kebun pada filter ini. Unggah CSV atau catat di Mode Lapangan.
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>
                        <th style={{ padding: 8 }}>Kode Kebun</th>
                        <th style={{ padding: 8 }}>Petani</th>
                        <th style={{ padding: 8 }}>Desa</th>
                        <th style={{ padding: 8 }}>Mode / Luas</th>
                        <th style={{ padding: 8 }}>Status</th>
                        <th style={{ padding: 8 }}>Alasan &amp; Saran</th>
                        <th style={{ padding: 8 }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visiblePlots.map((p) => (
                        <tr key={p.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: 8, fontWeight: 600 }}>{p.plot_code}</td>
                          <td style={{ padding: 8 }}>{p.farmer}</td>
                          <td style={{ padding: 8 }}>{p.village ?? '-'}</td>
                          <td style={{ padding: 8 }}>
                            {p.input_mode} · {p.area_ha ?? '-'} ha
                          </td>
                          <td style={{ padding: 8 }}>
                            <TrafficLightChip light={p.light} />
                          </td>
                          <td style={{ padding: 8, maxWidth: 320 }}>
                            {p.reason_code ? (
                              <>
                                <div style={{ fontWeight: 600, fontSize: 12 }}>{p.reason_code}</div>
                                <div style={{ fontSize: 13 }}>{p.reason_message}</div>
                              </>
                            ) : (
                              'Menunggu pemeriksaan'
                            )}
                          </td>
                          <td style={{ padding: 8 }}>
                            <button
                              type="button"
                              className="btn"
                              onClick={() => void openDetail(p.id)}
                            >
                              Detail
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : null}

        {/* Drawer Panel Detail Kebun */}
        {(detailLoading || detail) && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.45)',
              display: 'flex',
              justifyContent: 'flex-end',
              zIndex: 50,
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: 480,
                background: '#ffffff',
                height: '100%',
                overflowY: 'auto',
                padding: '1.25rem',
                display: 'grid',
                gap: '0.85rem',
                alignContent: 'start',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>
                  {detailLoading ? 'Memuat detail…' : `Detail ${detail?.plot.plot_code}`}
                </h2>
                <button type="button" className="btn" onClick={() => setDetail(null)}>
                  Tutup
                </button>
              </div>

              {detail && (
                <>
                  <div style={{ fontSize: 14 }}>
                    <div>Petani: <strong>{detail.plot.farmer_name}</strong> ({detail.plot.village ?? '-'})</div>
                    <div>
                      Mode: {detail.plot.input_mode} ({detail.plot.source}) · Luas deklarasi:{' '}
                      {detail.plot.declared_area_ha ?? '-'} ha
                      {detail.plot.computed_area_ha !== null && ` · Luas hitung: ${detail.plot.computed_area_ha} ha`}
                    </div>
                  </div>

                  {detail.check && (
                    <div className="card">
                      <TrafficLightChip light={detail.check.light} />
                      <div style={{ fontWeight: 700, marginTop: 8 }}>{detail.check.reason_code}</div>
                      <p style={{ margin: '4px 0 0', fontSize: 14 }}>{detail.check.reason_message}</p>
                    </div>
                  )}

                  {detail.issues.length > 0 && (
                    <div className="card" style={{ background: '#fffbeb' }}>
                      <div style={{ fontWeight: 700, marginBottom: 4 }}>Temuan Sanitasi</div>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                        {detail.issues.map((i, idx) => (
                          <li key={idx}>
                            [{i.severity}] {i.code}: {i.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="card">
                    <div style={{ fontWeight: 700, marginBottom: 6 }}>Visual Sentinel-2 (2020 vs Saat Ini)</div>
                    {detail.thumb_base_url && detail.thumb_cur_url ? (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600 }}>2020</div>
                          <img src={detail.thumb_base_url} alt="Visual 2020" style={{ width: '100%', borderRadius: 6 }} />
                        </div>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600 }}>Saat Ini</div>
                          <img src={detail.thumb_cur_url} alt="Visual saat ini" style={{ width: '100%', borderRadius: 6 }} />
                        </div>
                      </div>
                    ) : (
                      <div style={{ fontSize: 13, color: '#475569' }}>
                        Gambar belum tersedia (mode simulasi atau cache visual belum diisi).
                      </div>
                    )}
                  </div>

                  {detail.check?.class_pred && (
                    <div className="card" style={{ fontSize: 13 }}>
                      <div style={{ fontWeight: 700, marginBottom: 4 }}>Rincian AI</div>
                      <div>Kelas: {detail.check.class_pred} (Keyakinan: {detail.check.confidence})</div>
                      <div>Cosine: {detail.check.cos_sim} · Euclidean: {detail.check.euclid_dist}</div>
                      <div>FDP Kopi (Base / Cur): {detail.check.coffee_p_base ?? '-'} / {detail.check.coffee_p_cur ?? '-'}</div>
                      <div>Model: {detail.check.model_version} · Sumber: {detail.check.data_source}</div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Modal Ekspor Paket Bukti */}
        {exportOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
              zIndex: 50,
            }}
          >
            <div className="card" style={{ width: '100%', maxWidth: 480, display: 'grid', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>Ekspor Paket Bukti</h2>
                <button type="button" className="btn" onClick={() => setExportOpen(false)}>
                  Tutup
                </button>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={includeYellow}
                  onChange={(e) => setIncludeYellow(e.target.checked)}
                />
                <span>Sertakan kebun Kuning (ditandai tidak siap ekspor)</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={includeName}
                  onChange={(e) => setIncludeName(e.target.checked)}
                />
                <span>Sertakan nama petani (hanya jika izin_nama = YA)</span>
              </label>
              {exportError && (
                <div style={{ background: '#fee2e2', color: '#991b1b', padding: 10, borderRadius: 6, fontSize: 13 }}>
                  {exportError}
                </div>
              )}
              <button type="button" className="btn btn-primary" onClick={handleExport}>
                Buat Paket Bukti (GeoJSON + PDF)
              </button>
              {exportResult && (
                <div style={{ background: '#dcfce7', padding: 12, borderRadius: 8, fontSize: 13, display: 'grid', gap: 6 }}>
                  <div>
                    Berhasil! {exportResult.plots_included} kebun masuk paket
                    {exportResult.is_simulation ? ' (MODE SIMULASI).' : '.'}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <a className="btn" href={exportResult.geojson_url}>Unduh GeoJSON</a>
                    <a className="btn" href={exportResult.pdf_url}>Unduh PDF</a>
                  </div>
                  <div style={{ wordBreak: 'break-all', fontSize: 11 }}>
                    SHA-256 GeoJSON: {exportResult.sha256.geojson}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </>
  );
}
