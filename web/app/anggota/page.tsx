'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppNav } from '@/components/AppNav';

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
    if (
      nextStatus === 'REVOKED' &&
      !window.confirm(
        'Mencabut persetujuan (REVOKED) akan menghapus seluruh data kebun petani ini. Lanjutkan?',
      )
    ) {
      return;
    }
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
        ? `Persetujuan dicabut. ${data.deleted_plots} kebun dihapus & dicatat di audit_log.`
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
      <main style={{ maxWidth: 1040, margin: '1.5rem auto', padding: '0 1rem', display: 'grid', gap: '1.25rem' }}>
        <section className="card">
          <h1 style={{ marginTop: 0, fontSize: 20 }}>Anggota &amp; Persetujuan Petani</h1>
          {!isPengurus ? (
            <p style={{ color: '#475569' }}>
              Anda masuk sebagai petugas lapangan. Minta pengurus menambahkan anggota atau mengubah status persetujuan.
            </p>
          ) : (
            <form
              onSubmit={handleCreateFarmer}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', alignItems: 'end' }}
            >
              <label>
                <div style={{ fontSize: 13, fontWeight: 600 }}>Kode Anggota</div>
                <input className="input" value={memberCode} onChange={(e) => setMemberCode(e.target.value)} required />
              </label>
              <label>
                <div style={{ fontSize: 13, fontWeight: 600 }}>Nama Lengkap</div>
                <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </label>
              <label>
                <div style={{ fontSize: 13, fontWeight: 600 }}>Desa</div>
                <input className="input" value={village} onChange={(e) => setVillage(e.target.value)} />
              </label>
              <label>
                <div style={{ fontSize: 13, fontWeight: 600 }}>Persetujuan Data</div>
                <select
                  className="input"
                  value={consent}
                  onChange={(e) => setConsent(e.target.value as 'PENDING' | 'GRANTED')}
                >
                  <option value="GRANTED">GRANTED (Disetujui)</option>
                  <option value="PENDING">PENDING (Belum)</option>
                </select>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
                <input
                  type="checkbox"
                  checked={nameConsent}
                  onChange={(e) => setNameConsent(e.target.checked)}
                />
                <span style={{ fontSize: 13 }}>Izin tampil nama di ekspor</span>
              </label>
              <button className="btn btn-primary" type="submit">
                Tambah Anggota
              </button>
            </form>
          )}
        </section>

        {error && <div className="card" style={{ background: '#fee2e2', color: '#991b1b' }}>{error}</div>}
        {notice && <div className="card" style={{ background: '#dcfce7', color: '#14532d' }}>{notice}</div>}

        <section className="card">
          {loading ? (
            <div>Memuat daftar anggota…</div>
          ) : farmers.length === 0 ? (
            <div style={{ color: '#475569' }}>Belum ada anggota terdaftar.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>
                    <th style={{ padding: '8px' }}>Kode</th>
                    <th style={{ padding: '8px' }}>Nama</th>
                    <th style={{ padding: '8px' }}>Desa</th>
                    <th style={{ padding: '8px' }}>Persetujuan</th>
                    <th style={{ padding: '8px' }}>Izin Nama</th>
                    {isPengurus && <th style={{ padding: '8px' }}>Aksi</th>}
                  </tr>
                </thead>
                <tbody>
                  {farmers.map((f) => (
                    <tr key={f.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '8px', fontWeight: 600 }}>{f.member_code}</td>
                      <td style={{ padding: '8px' }}>{f.full_name}</td>
                      <td style={{ padding: '8px' }}>{f.village ?? '-'}</td>
                      <td style={{ padding: '8px' }}>{f.consent_status}</td>
                      <td style={{ padding: '8px' }}>{f.name_consent === 1 ? 'YA' : 'TIDAK'}</td>
                      {isPengurus && (
                        <td style={{ padding: '8px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn"
                            onClick={() => handleConsentChange(f.id, 'GRANTED', f.name_consent === 1)}
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            className="btn"
                            onClick={() => handleConsentChange(f.id, f.consent_status, f.name_consent !== 1)}
                          >
                            {f.name_consent === 1 ? 'Cabut Izin Nama' : 'Beri Izin Nama'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => handleConsentChange(f.id, 'REVOKED', false)}
                          >
                            Cabut (REVOKED)
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
