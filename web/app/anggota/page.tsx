'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppNav } from '@/components/AppNav';
import { formatConsentStatus } from '@/components/labels';
import { ModalDialog } from '@/components/ModalDialog';
import styles from './anggota.module.css';

interface Farmer {
  id: string;
  member_code: string;
  full_name: string;
  village: string | null;
  consent_status: 'PENDING' | 'GRANTED' | 'REVOKED';
  name_consent: number;
}

export default function AnggotaPage() {
  const router = useRouter();
  const [me, setMe] = useState<{
    user: { display_name: string; role: string };
    cooperative: { name: string };
  } | null>(null);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [memberCode, setMemberCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [village, setVillage] = useState('');
  const [consent, setConsent] = useState<'PENDING' | 'GRANTED'>('GRANTED');
  const [nameConsent, setNameConsent] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<Farmer | null>(null);

  async function loadAll() {
    setLoading(true);
    try {
      const meResp = await fetch('/api/auth/me');
      if (meResp.status === 401) {
        router.push('/login');
        return;
      }
      setMe(await meResp.json());

      const resp = await fetch('/api/farmers');
      if (!resp.ok) throw new Error('Gagal memuat daftar anggota.');
      const data = await resp.json();
      setFarmers(data.farmers ?? []);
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

  async function handleCreateFarmer(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const resp = await fetch('/api/farmers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        member_code: memberCode,
        full_name: fullName,
        village,
        consent_status: consent,
        name_consent: nameConsent,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      setError(data?.error?.message ?? 'Gagal menambah anggota.');
      return;
    }
    setMemberCode('');
    setFullName('');
    setVillage('');
    setNotice('Anggota berhasil ditambahkan.');
    await loadAll();
  }

  async function handleConsentChange(
    farmerId: string,
    nextStatus: 'PENDING' | 'GRANTED' | 'REVOKED',
    nextNameConsent: boolean,
  ) {
    setError(null);
    setNotice(null);
    const resp = await fetch(`/api/farmers/${farmerId}/consent`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        consent_status: nextStatus,
        name_consent: nextNameConsent,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      setError(data?.error?.message ?? 'Gagal memperbarui persetujuan.');
      return;
    }
    setNotice(
      nextStatus === 'REVOKED'
        ? `Persetujuan dicabut. ${data.deleted_plots} kebun dihapus dan dicatat di log audit.`
        : 'Status persetujuan diperbarui.',
    );
    await loadAll();
  }

  const isPengurus = me?.user?.role === 'PENGURUS';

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
            <h1>Anggota dan persetujuan</h1>
            <p>Kebun hanya boleh diperiksa dan diekspor bila petaninya sudah setuju.</p>
          </div>
        </div>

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

        {me && !isPengurus && (
          <div className="notice">
            <span>
              Anda masuk sebagai petugas lapangan. Minta pengurus menambahkan anggota atau mengubah
              status persetujuan.
            </span>
          </div>
        )}

        {isPengurus && (
          <section aria-labelledby="judul-tambah" className={styles.tambah}>
            <h2 id="judul-tambah" className="section-head">
              Tambah anggota
            </h2>
            <form onSubmit={handleCreateFarmer} className={styles.formulir}>
              <label className="field">
                <span className="field-label">Kode anggota</span>
                <input
                  className="input"
                  value={memberCode}
                  onChange={(e) => setMemberCode(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span className="field-label">Nama lengkap</span>
                <input
                  className="input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span className="field-label">Desa</span>
                <input
                  className="input"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">Persetujuan data</span>
                <select
                  className="input"
                  value={consent}
                  onChange={(e) => setConsent(e.target.value as 'PENDING' | 'GRANTED')}
                >
                  <option value="GRANTED">Disetujui</option>
                  <option value="PENDING">Belum disetujui</option>
                </select>
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={nameConsent}
                  onChange={(e) => setNameConsent(e.target.checked)}
                />
                <span>Nama boleh tampil di paket bukti</span>
              </label>
              <button className="btn btn-primary" type="submit">
                Tambah anggota
              </button>
            </form>
          </section>
        )}

        <section aria-labelledby="judul-anggota" className={styles.daftar}>
          <h2 id="judul-anggota" className="section-head">
            Daftar anggota
          </h2>
          {loading ? (
            <p role="status">Memuat daftar anggota…</p>
          ) : farmers.length === 0 ? (
            <p className="muted">Belum ada anggota terdaftar.</p>
          ) : (
            <div className={`table-wrap ${styles.tabel}`}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Kode</th>
                    <th scope="col">Nama</th>
                    <th scope="col">Desa</th>
                    <th scope="col">Persetujuan</th>
                    <th scope="col">Izin nama</th>
                    {isPengurus && <th scope="col">Tindakan</th>}
                  </tr>
                </thead>
                <tbody>
                  {farmers.map((f) => (
                    <tr key={f.id}>
                      <td className="num">{f.member_code}</td>
                      <td className={styles.nama}>{f.full_name}</td>
                      <td data-label="Desa">{f.village ?? '-'}</td>
                      <td data-label="Persetujuan">
                        <span
                          className={
                            f.consent_status === 'GRANTED'
                              ? styles.setuju
                              : f.consent_status === 'REVOKED'
                                ? styles.dicabut
                                : styles.belum
                          }
                        >
                          {formatConsentStatus(f.consent_status)}
                        </span>
                      </td>
                      <td data-label="Izin nama">{f.name_consent === 1 ? 'Ya' : 'Tidak'}</td>
                      {isPengurus && (
                        <td>
                          <div className={styles.tindakan}>
                            {f.consent_status !== 'GRANTED' && (
                              <button
                                type="button"
                                className="btn"
                                onClick={() =>
                                  handleConsentChange(f.id, 'GRANTED', f.name_consent === 1)
                                }
                              >
                                Setujui
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn"
                              onClick={() =>
                                handleConsentChange(f.id, f.consent_status, f.name_consent !== 1)
                              }
                            >
                              {f.name_consent === 1 ? 'Cabut izin nama' : 'Beri izin nama'}
                            </button>
                            {f.consent_status !== 'REVOKED' && (
                              <button
                                type="button"
                                className="btn btn-danger"
                                onClick={() => setRevokeTarget(f)}
                              >
                                Cabut persetujuan
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <ModalDialog
          open={revokeTarget !== null}
          onClose={() => setRevokeTarget(null)}
          title="Cabut persetujuan"
          description={revokeTarget ? `${revokeTarget.member_code}, ${revokeTarget.full_name}` : undefined}
          size="sm"
        >
          <p>
            Seluruh data kebun petani ini akan dihapus. Data yang sudah dihapus tidak bisa
            dikembalikan.
          </p>
          <div className={styles.tindakan}>
            <button
              type="button"
              className="btn btn-danger-solid"
              onClick={() => {
                if (revokeTarget) void handleConsentChange(revokeTarget.id, 'REVOKED', false);
                setRevokeTarget(null);
              }}
            >
              Cabut dan hapus data
            </button>
            <button type="button" className="btn" onClick={() => setRevokeTarget(null)}>
              Batal
            </button>
          </div>
        </ModalDialog>
      </main>
    </>
  );
}
