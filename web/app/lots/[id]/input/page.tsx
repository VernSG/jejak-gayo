'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import Papa from 'papaparse';
import { Upload } from 'lucide-react';
import { AppNav } from '@/components/AppNav';
import { getImportFixHint, getReasonTitle } from '@/components/reasonTitles';
import styles from './unggah.module.css';

export default function LotInputPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [file, setFile] = useState<File | null>(null);
  const [previewRows, setPreviewRows] = useState<Record<string, string>[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    imported: number;
    rejected: number;
    issues: Array<{ row: number; code: string; message: string }>;
  } | null>(null);

  async function handleFileChange(f: File | null) {
    setFile(f);
    setResult(null);
    setError(null);
    setPreviewRows([]);
    if (!f) return;
    if (f.name.toLowerCase().endsWith('.csv')) {
      const txt = await f.text();
      const parsed = Papa.parse<Record<string, string>>(txt, {
        header: true,
        skipEmptyLines: true,
        preview: 10,
      });
      setPreviewRows(parsed.data);
    }
  }

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    setError(null);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const resp = await fetch(`/api/lots/${id}/import`, {
        method: 'POST',
        body: fd,
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data?.error?.message ?? 'Gagal mengimpor file.');
        return;
      }
      setResult(data);
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <AppNav />
      <main id="konten-utama" className="page">
        <div className="page-head">
          <div>
            <h1>Unggah data kebun</h1>
            <p>Pilih satu berkas CSV atau GeoJSON. Baris yang salah ditolak dan dijelaskan sebabnya.</p>
          </div>
          <Link className="btn" href={`/lots/${id}`}>
            Kembali ke lot
          </Link>
        </div>

        <div className={styles.tata}>
          <section className={`${styles.pilih} notebook`} aria-label="Pilih berkas">
            <label className={styles.berkas}>
              <Upload size={24} aria-hidden="true" />
              <span className={styles.berkasNama}>{file ? file.name : 'Pilih berkas'}</span>
              <span className="muted">{file ? 'Klik untuk mengganti berkas' : 'CSV, GeoJSON, atau JSON'}</span>
              <input
                type="file"
                accept=".csv,.geojson,.json"
                onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
              />
            </label>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!file || uploading}
              onClick={handleUpload}
            >
              {uploading ? 'Mengimpor…' : 'Impor ke lot'}
            </button>
          </section>

          <section className={styles.kolom} aria-labelledby="judul-kolom">
            <h2 id="judul-kolom" className="section-head">
              Kolom wajib CSV
            </h2>
            <ul>
              {[
                'kode_anggota',
                'nama_petani',
                'desa',
                'kode_kebun',
                'lat',
                'lon',
                'luas_ha',
                'persetujuan',
                'izin_nama',
              ].map((kolom) => (
                <li key={kolom}>
                  <code className="num">{kolom}</code>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {error && (
          <div className="notice notice-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {result && (
          <section className={styles.hasil} aria-live="polite">
            <h2 className="section-head">Hasil impor</h2>
            <div className={`notice ${result.rejected > 0 ? 'notice-warning' : 'notice-success'}`}>
              <span>
                <strong>{result.imported}</strong> baris diterima, <strong>{result.rejected}</strong>{' '}
                ditolak.
              </span>
              <Link href={`/lots/${id}`}>Buka lot</Link>
            </div>
            {result.issues.length > 0 && (
              <ul className={styles.masalah}>
                {result.issues.map((iss, idx) => (
                  <li key={idx}>
                    <span className="num">Baris {iss.row}</span>
                    <div>
                      <strong>{getReasonTitle(iss.code)}</strong>
                      <p>{iss.message}</p>
                      <p className="muted">{getImportFixHint(iss.code)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {previewRows.length > 0 && (
          <section className={styles.hasil}>
            <h2 className="section-head">Pratinjau 10 baris pertama</h2>
            <div className="table-wrap" tabIndex={0} role="region" aria-label="Pratinjau berkas">
              <table>
                <thead>
                  <tr>
                    {Object.keys(previewRows[0]).map((col) => (
                      <th key={col} scope="col">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, idx) => (
                    <tr key={idx}>
                      {Object.values(row).map((val, cIdx) => (
                        <td key={cIdx} className="num">
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
