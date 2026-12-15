'use client';

import { Suspense, use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ChevronRight, Map as MapIcon, Search, Upload, X } from 'lucide-react';
import { AiModeBadge } from '@/components/AiModeBadge';
import { AppNav } from '@/components/AppNav';
import { ExportDialog } from '@/components/ExportDialog';
import { GoogleEarthButtons } from '@/components/GoogleEarthButtons';
import {
  formatAreaHa,
  formatClassPred,
  formatConfidenceLabel,
  formatDataSource,
  formatDecimal3,
  formatInputMode,
  formatLotStatus,
  formatMeters,
  formatPlotSource,
  formatSeverity,
  sortPlotsByPriority,
  type TrafficLight,
} from '@/components/labels';
import { getReasonTitle } from '@/components/reasonTitles';
import { SatelliteThumb } from '@/components/SatelliteThumb';
import {
  StatusSummaryBar,
  type StatusFilterValue,
} from '@/components/StatusSummaryBar';
import { TrafficLightChip } from '@/components/TrafficLightChip';
import type { SupportedGeometry } from '@/lib/geo/normalize';
import styles from './lotDetail.module.css';

interface PlotSummary {
  id: string;
  plot_code: string;
  farmer: string;
  member_code?: string;
  village: string | null;
  consent_status: string;
  name_consent?: boolean;
  input_mode: 'POINT' | 'POLYGON';
  source?: string;
  area_ha: number | null;
  light: TrafficLight;
  reason_code: string | null;
  reason_message: string | null;
  data_source: string | null;
}

interface CompareData {
  plot: {
    id: string;
    plot_code: string;
    farmer_name: string;
    member_code?: string;
    village: string | null;
    consent_status?: string;
    input_mode: string;
    source: string;
    declared_area_ha: number | null;
    computed_area_ha: number | null;
    gps_accuracy_m: number | null;
    geometry: SupportedGeometry;
  };
  thumb_base_url: string | null;
  thumb_cur_url: string | null;
  thumb_bbox: [number, number, number, number] | null;
  years: { baseline: number; current: number } | null;
  issues: Array<{
    code: string;
    severity: string;
    message: string;
    detail_text: string | null;
  }>;
  check: {
    light: TrafficLight;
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

interface LotResponse {
  lot: { id: string; lot_code: string; harvest_season: string; status: string };
  latest_run: {
    id: string;
    state: string;
    mode: string;
    model_version: string | null;
    years: { baseline: number; embedding: number; coffee: number };
    total: number;
    done: number;
    error_code: string | null;
    error_message: string | null;
  } | null;
  counts: { green: number; yellow: number; red: number; pending: number; total: number };
  plots: PlotSummary[];
}

interface MeInfo {
  user: { display_name: string; role: string };
  cooperative: { name: string };
}

function LotDashboardContent({ id }: { id: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedPlotId = searchParams.get('kebun');

  const [me, setMe] = useState<MeInfo | null>(null);
  const [data, setData] = useState<LotResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filterLight, setFilterLight] = useState<StatusFilterValue>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);
  const [detail, setDetail] = useState<CompareData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [exportOpen, setExportOpen] = useState(false);

  const detailReqSeq = useRef(0);
  const initialSelectionDone = useRef(false);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileBackBtnRef = useRef<HTMLButtonElement | null>(null);

  const loadLot = useCallback(async () => {
    try {
      const resp = await fetch(`/api/lots/${id}`);
      if (resp.status === 401) {
        router.push('/login');
        return;
      }
      const json = await resp.json();
      if (!resp.ok) {
        setLoadError(json?.error?.message ?? 'Gagal memuat data lot.');
        return;
      }
      setLoadError(null);
      setData(json);
    } catch {
      setLoadError('Tidak dapat terhubung ke server. Periksa sambungan lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    void loadLot();
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setMe(d);
      })
      .catch(() => {});
  }, [loadLot]);

  // Polling 2 detik saat pemeriksaan berjalan (FR-20)
  useEffect(() => {
    if (data?.latest_run?.state !== 'RUNNING') return;
    const t = setInterval(() => {
      void loadLot();
    }, 2000);
    return () => clearInterval(t);
  }, [data?.latest_run?.state, loadLot]);

  const sortedPlots = useMemo(
    () => (data ? sortPlotsByPriority(data.plots) : []),
    [data],
  );

  const visiblePlots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedPlots.filter((p) => {
      const matchesLight =
        filterLight === 'ALL' ? true : (p.light ?? 'PENDING') === filterLight;
      if (!matchesLight) return false;
      if (!q) return true;
      return (
        p.plot_code.toLowerCase().includes(q) ||
        p.farmer.toLowerCase().includes(q) ||
        (p.village?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [sortedPlots, filterLight, searchQuery]);

  const fetchDetail = useCallback(async (plotId: string) => {
    const reqId = detailReqSeq.current + 1;
    detailReqSeq.current = reqId;
    setDetailLoading(true);
    setDetailError(null);
    try {
      const resp = await fetch(`/api/plots/${plotId}/compare`);
      if (reqId !== detailReqSeq.current) return;
      if (resp.status === 401) {
        router.push('/login');
        return;
      }
      const json = await resp.json();
      if (!resp.ok) {
        setDetail(null);
        setDetailError(json?.error?.message ?? 'Gagal memuat detail kebun.');
        return;
      }
      setDetail(json);
    } catch {
      if (reqId !== detailReqSeq.current) return;
      setDetail(null);
      setDetailError('Tidak dapat terhubung ke server saat memuat detail kebun.');
    } finally {
      if (reqId === detailReqSeq.current) {
        setDetailLoading(false);
      }
    }
  }, [router]);

  const selectPlot = useCallback(
    (plotId: string, openOnMobile: boolean, triggerEl?: HTMLButtonElement | null) => {
      if (triggerEl) {
        lastTriggerRef.current = triggerEl;
      }
      setSelectedPlotId(plotId);
      if (openOnMobile) {
        setMobileDetailOpen(true);
      }
      void fetchDetail(plotId);
    },
    [fetchDetail],
  );

  // Pilih kebun awal: ikuti ?kebun=<id>, atau kebun prioritas pertama di desktop
  useEffect(() => {
    if (!data || sortedPlots.length === 0) return;

    if (requestedPlotId && sortedPlots.some((p) => p.id === requestedPlotId)) {
      if (selectedPlotId !== requestedPlotId || !initialSelectionDone.current) {
        initialSelectionDone.current = true;
        const isSmall =
          typeof window !== 'undefined' && !window.matchMedia('(min-width: 1024px)').matches;
        selectPlot(requestedPlotId, isSmall);
      }
      return;
    }

    if (!initialSelectionDone.current) {
      initialSelectionDone.current = true;
      selectPlot(sortedPlots[0].id, false);
    }
  }, [data, sortedPlots, requestedPlotId, selectedPlotId, selectPlot]);

  // Saat filter atau pencarian berubah di desktop, arahkan detail ke baris pertama yang tampak
  useEffect(() => {
    if (!initialSelectionDone.current) return;
    if (visiblePlots.length === 0) return;
    if (selectedPlotId && visiblePlots.some((p) => p.id === selectedPlotId)) return;
    selectPlot(visiblePlots[0].id, false);
  }, [visiblePlots, selectedPlotId, selectPlot]);

  // Muat ulang detail kebun terpilih ketika pemeriksaan baru selesai
  const prevRunState = useRef<string | null>(null);
  useEffect(() => {
    const curState = data?.latest_run?.state ?? null;
    if (prevRunState.current === 'RUNNING' && curState === 'DONE' && selectedPlotId) {
      void fetchDetail(selectedPlotId);
    }
    prevRunState.current = curState;
  }, [data?.latest_run?.state, selectedPlotId, fetchDetail]);

  const closeMobileDetail = useCallback(() => {
    setMobileDetailOpen(false);
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Kelola fokus & tombol Esc untuk tampilan detail layar penuh di ponsel
  useEffect(() => {
    if (!mobileDetailOpen || isDesktop) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    mobileBackBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMobileDetail();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileDetailOpen, isDesktop, closeMobileDetail]);

  async function handleRunCheck() {
    setChecking(true);
    setCheckError(null);
    try {
      const resp = await fetch(`/api/lots/${id}/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setCheckError(json?.error?.message ?? 'Gagal memulai pemeriksaan lot.');
        return;
      }
      await loadLot();
      if (selectedPlotId) {
        void fetchDetail(selectedPlotId);
      }
    } catch {
      setCheckError('Tidak dapat terhubung ke server untuk menjalankan cek.');
    } finally {
      setChecking(false);
    }
  }

  const selectedSummary = useMemo(
    () => sortedPlots.find((p) => p.id === selectedPlotId) ?? null,
    [sortedPlots, selectedPlotId],
  );

  const isRunning = checking || data?.latest_run?.state === 'RUNNING';
  const isEmptyLot = (data?.counts.total ?? 0) === 0;
  const isDoneAllChecked =
    data !== null &&
    !isEmptyLot &&
    data.latest_run?.state === 'DONE' &&
    data.counts.pending === 0;
  const canExport =
    data !== null && !isEmptyLot && data.latest_run?.state === 'DONE';

  return (
    <>
      <AppNav
        cooperativeName={me?.cooperative?.name}
        userDisplayName={me?.user?.display_name}
        role={me?.user?.role}
      />
      <main id="konten-utama" className="page">
        {loading ? (
          <div className={styles.stateBox} role="status">
            <p className={styles.lotMeta}>Memuat data lot…</p>
          </div>
        ) : loadError && !data ? (
          <div className={styles.stateBox}>
            <div className="notice notice-error" role="alert">
              <span>{loadError}</span>
            </div>
            <div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setLoading(true);
                  void loadLot();
                }}
              >
                Coba lagi
              </button>
            </div>
          </div>
        ) : data ? (
          <>
            <section className={styles.lotHeader} aria-label="Ringkasan lot">
              <div className={styles.headerTop}>
                <div className={styles.headerTitleBlock}>
                  <h1 className={styles.lotTitle}>{data.lot.lot_code}</h1>
                  <p className={`${styles.lotMeta} tabular`}>
                    Musim {data.lot.harvest_season}, {data.counts.total} kebun (
                    {formatLotStatus(data.lot.status)})
                  </p>
                  {data.latest_run && (
                    <p className={`${styles.lotDataNote} tabular`}>
                      Data satelit {data.latest_run.years.baseline} dibandingkan{' '}
                      {data.latest_run.years.embedding}. Pembukaan lahan setelah{' '}
                      {data.latest_run.years.embedding} tidak terdeteksi.
                    </p>
                  )}
                </div>

                <div className={styles.headerActions}>
                  <Link className="btn" href={`/lots/${id}/map`}>
                    <MapIcon size={16} aria-hidden="true" />
                    <span>Peta</span>
                  </Link>

                  {!isEmptyLot && (
                    <Link className="btn" href={`/lots/${id}/input`}>
                      <Upload size={16} aria-hidden="true" />
                      <span>Unggah</span>
                    </Link>
                  )}

                  {isEmptyLot ? (
                    <Link className="btn btn-primary" href={`/lots/${id}/input`}>
                      <Upload size={16} aria-hidden="true" />
                      <span>Unggah data kebun</span>
                    </Link>
                  ) : isRunning ? (
                    <button
                      type="button"
                      className="btn btn-primary tabular"
                      disabled
                    >
                      {data.latest_run?.state === 'RUNNING'
                        ? `${data.latest_run.done} dari ${data.latest_run.total} kebun`
                        : 'Menjalankan cek…'}
                    </button>
                  ) : isDoneAllChecked ? (
                    <>
                      <button
                        type="button"
                        className="btn"
                        onClick={handleRunCheck}
                      >
                        Cek ulang
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setExportOpen(true)}
                      >
                        Ekspor paket bukti
                      </button>
                    </>
                  ) : (
                    <>
                      {canExport && (
                        <button
                          type="button"
                          className="btn"
                          onClick={() => setExportOpen(true)}
                        >
                          Ekspor paket bukti
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleRunCheck}
                      >
                        Jalankan cek
                      </button>
                    </>
                  )}
                </div>
              </div>

              <AiModeBadge
                mode={data.latest_run?.mode}
                modelVersion={data.latest_run?.model_version}
              />

              {(checkError || loadError || data.latest_run?.state === 'FAILED') && (
                <div className={styles.bannerArea}>
                  {checkError && (
                    <div className="notice notice-error" role="alert">
                      <span>{checkError}</span>
                      <button
                        type="button"
                        className={styles.dismissBtn}
                        onClick={() => setCheckError(null)}
                      >
                        Tutup
                      </button>
                    </div>
                  )}
                  {loadError && (
                    <div className="notice notice-error" role="alert">
                      <span>{loadError}</span>
                      <button
                        type="button"
                        className={styles.dismissBtn}
                        onClick={() => void loadLot()}
                      >
                        Muat ulang
                      </button>
                    </div>
                  )}
                  {data.latest_run?.state === 'FAILED' && (
                    <div className="notice notice-error" role="alert">
                      <span>
                        <strong>Pemeriksaan terakhir gagal.</strong>{' '}
                        {data.latest_run.error_message ?? 'Jalankan cek ulang.'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <StatusSummaryBar
                counts={data.counts}
                value={filterLight}
                onChange={setFilterLight}
              />
            </section>

            {isEmptyLot ? (
              <section className={styles.emptyList} aria-label="Lot kosong">
                <p className={styles.emptyListText}>
                  Lot ini belum memiliki data kebun. Unggah berkas CSV/GeoJSON atau catat kebun
                  dari Mode lapangan.
                </p>
                <Link className="btn btn-primary" href={`/lots/${id}/input`}>
                  Unggah data kebun
                </Link>
              </section>
            ) : (
              <div className={styles.workbench}>
                <section className={styles.listPane} aria-label="Daftar kebun">
                  <div className={styles.searchBar}>
                    <label htmlFor="cari-kebun" className="sr-only">
                      Cari kode kebun atau nama petani
                    </label>
                    <div className={styles.searchInputWrap}>
                      <Search size={16} className={styles.searchIcon} aria-hidden="true" />
                      <input
                        id="cari-kebun"
                        type="search"
                        className={`input ${styles.searchInput}`}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari kode atau petani"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          className={styles.clearSearchBtn}
                          aria-label="Hapus pencarian"
                          onClick={() => setSearchQuery('')}
                        >
                          <X size={16} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <div className={styles.listCount}>
                      Menampilkan {visiblePlots.length} dari {data.counts.total} kebun
                    </div>
                  </div>

                  {visiblePlots.length === 0 ? (
                    <div className={styles.emptyList}>
                      <p className={styles.emptyListText}>
                        Tidak ada kebun yang cocok dengan pencarian atau filter ini.
                      </p>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          setFilterLight('ALL');
                          setSearchQuery('');
                        }}
                      >
                        Tampilkan semua kebun
                      </button>
                    </div>
                  ) : (
                    <ul className={styles.plotList}>
                      {visiblePlots.map((p) => {
                        const isSelected = p.id === selectedPlotId;
                        const shortTitle =
                          p.light === null ? 'Belum dicek' : getReasonTitle(p.reason_code);

                        return (
                          <li key={p.id} className={styles.plotItem}>
                            <button
                              type="button"
                              className={
                                isSelected
                                  ? `${styles.plotBtn} ${styles.plotBtnSelected}`
                                  : styles.plotBtn
                              }
                              aria-current={isSelected ? 'true' : undefined}
                              onClick={(e) => selectPlot(p.id, true, e.currentTarget)}
                            >
                              <div className={styles.plotRowTop}>
                                <span className={styles.plotCode}>{p.plot_code}</span>
                                <TrafficLightChip light={p.light} />
                              </div>
                              <span className={styles.plotReason}>{shortTitle}</span>
                              <span className={styles.plotFarmer}>{p.farmer}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                <section
                  aria-label="Detail kebun terpilih"
                  role={mobileDetailOpen && !isDesktop ? 'dialog' : undefined}
                  aria-modal={mobileDetailOpen && !isDesktop ? true : undefined}
                  className={
                    mobileDetailOpen
                      ? `${styles.detailPane} ${styles.detailPaneMobileOpen}`
                      : styles.detailPane
                  }
                >
                  <div className={styles.mobileDetailTop}>
                    <button
                      ref={mobileBackBtnRef}
                      type="button"
                      className="btn"
                      onClick={closeMobileDetail}
                    >
                      <ArrowLeft size={16} aria-hidden="true" />
                      <span>Kembali ke daftar</span>
                    </button>
                  </div>

                  {detailLoading ? (
                    <div className={styles.detailInner} role="status">
                      <div className={styles.detailHead}>
                        {selectedSummary && (
                          <h2 className={styles.detailCode}>{selectedSummary.plot_code}</h2>
                        )}
                        <p className={styles.lotMeta}>Memuat detail kebun…</p>
                      </div>
                    </div>
                  ) : detailError ? (
                    <div className={styles.detailInner}>
                      {selectedSummary && (
                        <div className={styles.detailHead}>
                          <h2 className={styles.detailCode}>{selectedSummary.plot_code}</h2>
                        </div>
                      )}
                      <div className={styles.detailBody}>
                      <div className="notice notice-error" role="alert">
                        <span>{detailError}</span>
                      </div>
                      {selectedPlotId && (
                        <div>
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => void fetchDetail(selectedPlotId)}
                          >
                            Coba lagi
                          </button>
                        </div>
                      )}
                      </div>
                    </div>
                  ) : detail ? (
                    <div className={styles.detailInner}>
                      {/* 1. Status dan judul alasan */}
                      <header className={styles.detailHead}>
                        <div className={styles.detailCodeRow}>
                          <h2 className={styles.detailCode}>{detail.plot.plot_code}</h2>
                          <TrafficLightChip light={detail.check?.light ?? null} />
                        </div>
                        <p className={styles.detailReasonTitle}>
                          {detail.check?.light
                            ? getReasonTitle(detail.check.reason_code)
                            : 'Belum diperiksa'}
                        </p>
                      </header>

                      {/* 2. Tindakan yang harus dilakukan */}
                      <section className={`${styles.detailSection} ${styles.actionSection}`} aria-label="Tindakan yang harus dilakukan">
                        <h3 className={styles.sectionHeading}>Yang harus dilakukan</h3>
                        <p className={styles.actionBody}>
                          {detail.check?.reason_message ??
                            'Kebun ini belum diperiksa. Jalankan cek pada lot untuk melihat hasil pemeriksaan satelit.'}
                        </p>
                      </section>

                      {/* 3. Pasangan citra 2020 dan 2025 */}
                      <section className={styles.imagerySection} aria-label="Perbandingan citra satelit">
                        <div className={styles.imageryHeader}>
                          <h3 className={styles.sectionHeading}>
                            Citra satelit{' '}
                            {detail.years
                              ? `${detail.years.baseline} dan ${detail.years.current}`
                              : 'Sentinel-2'}
                          </h3>
                          {detail.thumb_base_url && detail.thumb_cur_url && (
                            <p className={styles.imagerySub}>Garis oranye menandai lokasi kebun.</p>
                          )}
                        </div>

                        {detail.thumb_base_url && detail.thumb_cur_url ? (
                          <div className={styles.imageryPair}>
                            <SatelliteThumb
                              key={`${detail.plot.id}-${detail.thumb_base_url}`}
                              url={detail.thumb_base_url}
                              label={String(detail.years?.baseline ?? 'Tahun acuan')}
                              bbox={detail.thumb_bbox}
                              geometry={detail.plot.geometry}
                            />
                            <SatelliteThumb
                              key={`${detail.plot.id}-${detail.thumb_cur_url}`}
                              url={detail.thumb_cur_url}
                              label={String(detail.years?.current ?? 'Terbaru')}
                              bbox={detail.thumb_bbox}
                              geometry={detail.plot.geometry}
                            />
                          </div>
                        ) : (
                          <div className={styles.imageryUnavailable}>
                            Citra satelit belum tersedia untuk kebun ini (data simulasi, kebun
                            belum diperiksa, atau gagal sanitasi sebelum pengecekan satelit).
                          </div>
                        )}

                        <GoogleEarthButtons
                          geometry={detail.plot.geometry}
                          baselineYear={detail.years?.baseline ?? data.latest_run?.years.baseline ?? 2020}
                        />
                      </section>

                      {/* 4. Temuan data (sanitasi) */}
                      {detail.issues.length > 0 && (
                        <section className={styles.detailSection} aria-label="Temuan data">
                          <h3 className={styles.sectionHeading}>Temuan data</h3>
                          <ul className={styles.issueList}>
                            {detail.issues.map((issue, idx) => (
                              <li key={`${issue.code}-${idx}`} className={styles.issueItem}>
                                <div className={styles.issueTop}>
                                  <span className={styles.issueTitle}>
                                    {getReasonTitle(issue.code)}
                                  </span>
                                  <span className={styles.issueSeverity}>
                                    {formatSeverity(issue.severity)}
                                  </span>
                                </div>
                                <p className={styles.issueMessage}>{issue.message}</p>
                                {issue.detail_text && (
                                  <p className={styles.issueDetail}>{issue.detail_text}</p>
                                )}
                              </li>
                            ))}
                          </ul>
                        </section>
                      )}

                      {/* 5. Data kebun */}
                      <section className={`${styles.detailSection} ${styles.dataSection}`} aria-label="Data kebun">
                        <h3 className={styles.sectionHeading}>Data kebun</h3>
                        <dl className={`${styles.metaGrid} notebook`}>
                          <div className={styles.metaRow}>
                            <dt className={styles.metaTerm}>Petani</dt>
                            <dd className={styles.metaVal}>{detail.plot.farmer_name}</dd>
                          </div>
                          <div className={styles.metaRow}>
                            <dt className={styles.metaTerm}>Desa</dt>
                            <dd className={styles.metaVal}>{detail.plot.village ?? '-'}</dd>
                          </div>
                          <div className={styles.metaRow}>
                            <dt className={styles.metaTerm}>Bentuk lokasi</dt>
                            <dd className={styles.metaVal}>
                              {formatInputMode(detail.plot.input_mode)}
                            </dd>
                          </div>
                          <div className={styles.metaRow}>
                            <dt className={styles.metaTerm}>Sumber data</dt>
                            <dd className={styles.metaVal}>
                              {formatPlotSource(detail.plot.source)}
                            </dd>
                          </div>
                          <div className={styles.metaRow}>
                            <dt className={styles.metaTerm}>Luas deklarasi</dt>
                            <dd className={styles.metaVal}>
                              {formatAreaHa(detail.plot.declared_area_ha)}
                            </dd>
                          </div>
                          {detail.plot.computed_area_ha !== null && (
                            <div className={styles.metaRow}>
                              <dt className={styles.metaTerm}>Luas hitung batas</dt>
                              <dd className={styles.metaVal}>
                                {formatAreaHa(detail.plot.computed_area_ha)}
                              </dd>
                            </div>
                          )}
                          {detail.plot.gps_accuracy_m !== null && (
                            <div className={styles.metaRow}>
                              <dt className={styles.metaTerm}>Akurasi GPS</dt>
                              <dd className={styles.metaVal}>
                                {formatMeters(detail.plot.gps_accuracy_m)}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </section>

                      {/* 6. Rincian teknis (tertutup secara bawaan) */}
                      <details className={styles.techDetails}>
                        <summary className={styles.techSummary}>
                          <ChevronRight size={18} className={styles.techChevron} aria-hidden="true" />
                          <span>Rincian teknis</span>
                        </summary>
                        <div className={styles.techBody}>
                          {detail.check?.confidence !== null &&
                            detail.check?.confidence !== undefined && (
                              <p className={styles.confidenceNote}>
                                <strong>{formatConfidenceLabel(detail.check.confidence)}</strong>.
                                Angka ini bukan kepastian kondisi di lapangan dan tetap memerlukan
                                pemeriksaan fisik bila diminta.
                              </p>
                            )}
                          <dl className={styles.techGrid}>
                            <div>
                              <dt className={styles.techTerm}>Kode alasan</dt>
                              <dd className={styles.techVal}>
                                {detail.check?.reason_code ?? '-'}
                              </dd>
                            </div>
                            <div>
                              <dt className={styles.techTerm}>Kelas AI</dt>
                              <dd className={styles.techVal}>
                                {detail.check?.class_pred
                                  ? `${formatClassPred(detail.check.class_pred)} (${detail.check.class_pred})`
                                  : '-'}
                              </dd>
                            </div>
                            <div>
                              <dt className={styles.techTerm}>Cosine</dt>
                              <dd className={styles.techVal}>
                                {formatDecimal3(detail.check?.cos_sim ?? null)}
                              </dd>
                            </div>
                            <div>
                              <dt className={styles.techTerm}>Euclidean</dt>
                              <dd className={styles.techVal}>
                                {formatDecimal3(detail.check?.euclid_dist ?? null)}
                              </dd>
                            </div>
                            <div>
                              <dt className={styles.techTerm}>FDP kopi (acuan / terbaru)</dt>
                              <dd className={styles.techVal}>
                                {formatDecimal3(detail.check?.coffee_p_base ?? null)} /{' '}
                                {formatDecimal3(detail.check?.coffee_p_cur ?? null)}
                              </dd>
                            </div>
                            <div>
                              <dt className={styles.techTerm}>Versi model</dt>
                              <dd className={styles.techVal}>
                                {detail.check?.model_version ?? '-'}
                              </dd>
                            </div>
                            <div>
                              <dt className={styles.techTerm}>Sumber data</dt>
                              <dd className={styles.techVal}>
                                {formatDataSource(detail.check?.data_source ?? null)}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      </details>
                    </div>
                  ) : (
                    <div className={styles.detailPlaceholder}>
                      Pilih salah satu kebun di sebelah kiri untuk melihat citra satelit dan
                      tindakan yang diperlukan.
                    </div>
                  )}
                </section>
              </div>
            )}

            <ExportDialog
              open={exportOpen}
              onClose={() => setExportOpen(false)}
              lotId={id}
              lotCode={data.lot.lot_code}
              runId={data.latest_run?.id ?? null}
              plots={data.plots}
            />
          </>
        ) : null}
      </main>
    </>
  );
}

export default function LotDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <Suspense
      fallback={
        <>
          <AppNav />
          <main id="konten-utama" className="page">
            <div className={styles.stateBox} role="status">
              <p className={styles.lotMeta}>Memuat data lot…</p>
            </div>
          </main>
        </>
      }
    >
      <LotDashboardContent id={id} />
    </Suspense>
  );
}
