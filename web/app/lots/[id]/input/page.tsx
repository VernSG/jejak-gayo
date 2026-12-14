'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import Papa from 'papaparse';
import { AppNav } from '@/components/AppNav';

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
      <main style={{ maxWidth: 960, margin: '1.5rem auto', padding: '0 1rem', display: 'grid', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 20 }}>Unggah CSV / GeoJSON Kebun</h1>
          <Link className="btn" href={`/lots/${id}`}>
            Kembali ke Lot
          </Link>
        </div>

        <section className="card" style={{ display: 'grid', gap: '0.75rem' }}>
          <p style={{ margin: 0, fontSize: 14, color: '#475569' }}>
            Kolom wajib CSV: <code>kode_anggota, nama_petani, desa, kode_kebun, lat, lon, luas_ha, persetujuan, izin_nama</code>.
          </p>
          <input
            type="file"
            accept=".csv,.geojson,.json"
            onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
          />
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!file || uploading}
              onClick={handleUpload}
            >
              {uploading ? 'Mengimpor…' : 'Impor ke Lot'}
            </button>
          </div>
        </section>

        {error && <div className="card" style={{ background: '#fee2e2', color: '#991b1b' }}>{error}</div>}

        {previewRows.length > 0 && (
          <section className="card">
            <h2 style={{ marginTop: 0, fontSize: 16 }}>Pratinjau 10 Baris Pertama</h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #cbd5e1', textAlign: 'left' }}>
                    {Object.keys(previewRows[0]).map((col) => (
                      <th key={col} style={{ padding: 6 }}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      {Object.values(row).map((val, cIdx) => (
                        <td key={cIdx} style={{ padding: 6 }}>{val}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {result && (
          <section className="card">
            <h2 style={{ marginTop: 0, fontSize: 16 }}>Hasil Impor</h2>
            <p>
              <strong>{result.imported}</strong> diterima · <strong>{result.rejected}</strong> ditolak
            </p>
            {result.issues.length > 0 && (
              <ul>
                {result.issues.map((iss, idx) => (
                  <li key={idx} style={{ fontSize: 13 }}>
                    Baris {iss.row}: [{iss.code}] {iss.message}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>
    </>
  );
}
