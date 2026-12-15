'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Download } from 'lucide-react';
import type { TrafficLight } from './labels';
import { ModalDialog } from './ModalDialog';
import styles from './ExportDialog.module.css';

export interface ExportPreviewPlot {
  id: string;
  consent_status: string;
  name_consent?: boolean;
  light: TrafficLight;
}

interface ExportResult {
  geojson_url: string;
  pdf_url: string;
  sha256: { geojson: string; pdf: string };
  plots_included: number;
  is_simulation: boolean;
}

interface ExportDialogProps {
  open: boolean;
  onClose: () => void;
  lotId: string;
  lotCode: string;
  runId: string | null;
  plots: ExportPreviewPlot[];
}

export function ExportDialog({
  open,
  onClose,
  lotId,
  lotCode,
  runId,
  plots,
}: ExportDialogProps) {
  const [includeYellow, setIncludeYellow] = useState(false);
  const [includeName, setIncludeName] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);

  useEffect(() => {
    if (!open) {
      setExportError(null);
      setResult(null);
    }
  }, [open]);

  const preview = useMemo(() => {
    let included = 0;
    let missingNameConsent = 0;
    let heldRed = 0;
    let heldYellow = 0;
    let heldConsent = 0;
    let heldPending = 0;

    for (const p of plots) {
      if (!p.light) {
        heldPending += 1;
        continue;
      }
      if (p.consent_status !== 'GRANTED') {
        heldConsent += 1;
        continue;
      }
      if (p.light === 'GREEN' || (includeYellow && p.light === 'YELLOW')) {
        included += 1;
        if (p.name_consent === false) {
          missingNameConsent += 1;
        }
        continue;
      }
      if (p.light === 'RED') heldRed += 1;
      else if (p.light === 'YELLOW') heldYellow += 1;
    }

    const heldTotal = plots.length - included;
    const heldParts: string[] = [];
    if (heldRed > 0) heldParts.push(`${heldRed} Merah`);
    if (heldYellow > 0) heldParts.push(`${heldYellow} Kuning`);
    if (heldConsent > 0) heldParts.push(`${heldConsent} belum ada persetujuan`);
    if (heldPending > 0) heldParts.push(`${heldPending} belum dicek`);

    return {
      included,
      heldTotal,
      heldSummary: heldParts.join(', '),
      missingNameConsent,
    };
  }, [plots, includeYellow]);

  function handleClose() {
    setExportError(null);
    setResult(null);
    onClose();
  }

  async function handleExport() {
    if (!runId) return;
    setExporting(true);
    setExportError(null);
    setResult(null);
    try {
      const resp = await fetch(`/api/lots/${lotId}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          run_id: runId,
          include: includeYellow ? ['GREEN', 'YELLOW'] : ['GREEN'],
          include_producer_name: includeName,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setExportError(json?.error?.message ?? 'Gagal membuat paket bukti.');
        return;
      }
      setResult(json);
    } catch {
      setExportError('Tidak dapat terhubung ke server. Coba lagi.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      title="Ekspor paket bukti"
      description={`Lot ${lotCode} menghasilkan berkas PDF dan GeoJSON untuk pembeli.`}
    >
      <div className={styles.countsGrid} aria-live="polite">
        <div className={styles.countBox}>
          <span className={styles.countLabel}>Akan masuk paket</span>
          <span className={styles.countValue}>
            {preview.included} kebun
          </span>
        </div>
        <div className={styles.countBox}>
          <span className={styles.countLabel}>Tertahan</span>
          <span className={styles.countValue}>{preview.heldTotal} kebun</span>
        </div>
        <div className={styles.countNote}>
          {preview.heldTotal > 0
            ? `Kebun tertahan: ${preview.heldSummary}. Kebun Merah dan kebun tanpa persetujuan petani tidak pernah ikut diekspor.`
            : 'Semua kebun memenuhi syarat untuk masuk paket bukti.'}
        </div>
      </div>

      {!result ? (
        <>
          <div className={styles.options}>
            <label className={styles.option}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={includeYellow}
                onChange={(e) => {
                  setIncludeYellow(e.target.checked);
                  setExportError(null);
                }}
              />
              <span className={styles.optionTitle}>Sertakan kebun Kuning</span>
              <span className={styles.optionDesc}>
                Kebun Kuning yang sudah punya persetujuan petani ikut dimasukkan ke berkas, tetapi
                diberi penanda belum siap ekspor.
              </span>
            </label>

            <label className={styles.option}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={includeName}
                onChange={(e) => {
                  setIncludeName(e.target.checked);
                  setExportError(null);
                }}
              />
              <span className={styles.optionTitle}>Sertakan nama petani</span>
              <span className={styles.optionDesc}>
                Nama petani hanya boleh dicantumkan bila semua kebun yang masuk paket sudah punya
                izin nama. Bila tidak dicentang, berkas hanya memuat kode kebun dan kode anggota.
              </span>
            </label>
          </div>

          {includeName && preview.missingNameConsent > 0 && (
            <div className="notice notice-warning" role="status">
              {preview.missingNameConsent} kebun yang akan masuk paket belum memiliki izin tampil
              nama. Ekspor akan ditolak sampai izin nama dilengkapi atau pilihan ini dilepas.
            </div>
          )}

          {preview.included === 0 && (
            <div className="notice notice-warning" role="status">
              Belum ada kebun yang memenuhi syarat untuk diekspor dengan pilihan saat ini.
            </div>
          )}

          {exportError && (
            <div className="notice notice-error" role="alert">
              {exportError}
            </div>
          )}

          <div className={styles.actions}>
            <button type="button" className="btn" onClick={handleClose}>
              Batal
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={exporting || !runId || preview.included === 0}
              onClick={handleExport}
            >
              {exporting ? 'Menyiapkan paket…' : 'Buat paket bukti'}
            </button>
          </div>
        </>
      ) : (
        <div className={styles.resultBlock} aria-live="polite">
          <div className="notice notice-success">
            <span>
              Paket bukti siap diunduh untuk <strong>{result.plots_included} kebun</strong>
              {result.is_simulation ? ' (MODE SIMULASI — DATA CONTOH).' : '.'}
            </span>
          </div>

          <div className={styles.downloadRow}>
            <a className="btn btn-primary" href={result.pdf_url}>
              <Download size={16} aria-hidden="true" />
              <span>Unduh PDF</span>
            </a>
            <a className="btn btn-primary" href={result.geojson_url}>
              <Download size={16} aria-hidden="true" />
              <span>Unduh GeoJSON</span>
            </a>
          </div>

          <details className={styles.techDetails}>
            <summary className={styles.techSummary}>
              <ChevronRight size={16} className={styles.techChevron} aria-hidden="true" />
              <span>Rincian teknis</span>
            </summary>
            <dl className={styles.hashList}>
              <div>
                <dt className={styles.hashLabel}>SHA-256 PDF</dt>
                <dd className={styles.hashValue}>{result.sha256.pdf}</dd>
              </div>
              <div>
                <dt className={styles.hashLabel}>SHA-256 GeoJSON</dt>
                <dd className={styles.hashValue}>{result.sha256.geojson}</dd>
              </div>
            </dl>
          </details>

          <div className={styles.secondaryRow}>
            <button
              type="button"
              className="btn btn-link"
              onClick={() => {
                setResult(null);
                setExportError(null);
              }}
            >
              Ubah pilihan ekspor
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
