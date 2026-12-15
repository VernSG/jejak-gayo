'use client';

import { use, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppNav } from '@/components/AppNav';
import { LampMark } from '@/components/LampMark';
import { formatLightLabel, type TrafficLight } from '@/components/labels';
import { getReasonTitle } from '@/components/reasonTitles';
import 'leaflet/dist/leaflet.css';
import styles from './peta.module.css';

interface MapPlot {
  id: string;
  plot_code: string;
  farmer: string;
  light: 'GREEN' | 'YELLOW' | 'RED' | null;
  reason_code: string | null;
  geometry: { type: 'Point' | 'Polygon'; coordinates: unknown };
}

/** Memakai textContent, bukan HTML, karena kode kebun dan nama berasal dari berkas impor. */
function popupContent(p: MapPlot, lotId: string): HTMLElement {
  const root = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = p.plot_code;
  root.append(title);
  for (const line of [p.farmer, `${formatLightLabel(p.light)}: ${getReasonTitle(p.reason_code)}`]) {
    const row = document.createElement('div');
    row.textContent = line;
    root.append(row);
  }
  const link = document.createElement('a');
  link.href = `/lots/${encodeURIComponent(lotId)}?kebun=${encodeURIComponent(p.id)}`;
  link.textContent = 'Buka catatan kebun';
  root.append(link);
  return root;
}

const NADA = { GREEN: styles.hijau, YELLOW: styles.kuning, RED: styles.merah } as const;
const BENTUK = { GREEN: styles.cakram, YELLOW: styles.segitiga, RED: styles.wajik } as const;
const URUTAN: TrafficLight[] = ['RED', 'YELLOW', 'GREEN', null];

export default function LotMapPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const mapEl = useRef<HTMLDivElement | null>(null);
  const [plots, setPlots] = useState<MapPlot[]>([]);
  const [filter, setFilter] = useState<string>('ALL');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/lots/${id}`)
      .then(async (r) => {
        const d = await r.json();
        if (r.ok) setPlots(d.plots);
        else setError(d.error.message);
      })
      .catch(() => setError('Gagal memuat data peta lot.'));
  }, [id]);

  useEffect(() => {
    if (!mapEl.current) return;
    let mapInstance: import('leaflet').Map | null = null;
    // Impor Leaflet dapat selesai setelah efek ini dibersihkan; wadah peta hanya boleh dipakai sekali.
    let cancelled = false;

    void import('leaflet').then((L) => {
      if (cancelled || !mapEl.current) return;
      mapInstance = L.map(mapEl.current).setView([4.63, 96.85], 11);
      L.tileLayer(
        process.env.NEXT_PUBLIC_MAP_TILE_URL ??
          'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          attribution:
            process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ?? '© OpenStreetMap contributors',
        },
      ).addTo(mapInstance);

      const filtered = plots.filter((p) =>
        filter === 'ALL' ? true : (p.light ?? 'PENDING') === filter,
      );

      const drawn = L.latLngBounds([]);
      for (const p of filtered) {
        const nada = p.light ? NADA[p.light] : styles.belum;

        if (p.geometry.type === 'Point') {
          const [lon, lat] = p.geometry.coordinates as [number, number];
          if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
            drawn.extend([lat, lon]);
            L.marker([lat, lon], {
              title: `${p.plot_code}, ${formatLightLabel(p.light)}`,
              alt: `${p.plot_code}, ${formatLightLabel(p.light)}`,
              icon: L.divIcon({
                className: `${styles.penanda} ${nada} ${p.light ? BENTUK[p.light] : styles.cincin}`,
                iconSize: [26, 26],
              }),
            })
              .bindPopup(popupContent(p, id))
              .addTo(mapInstance);
          }
        } else if (p.geometry.type === 'Polygon') {
          const rings = p.geometry.coordinates as [number, number][][];
          if (rings[0].some(([lon, lat]) => Math.abs(lat) > 90 || Math.abs(lon) > 180)) continue;
          const latlngs = rings[0].map(([lon, lat]) => [lat, lon] as [number, number]);
          latlngs.forEach((ll) => drawn.extend(ll));
          L.polygon(latlngs, {
            className: `${styles.batas} ${nada}`,
            weight: 3,
            fillOpacity: 0.35,
          })
            .bindPopup(popupContent(p, id))
            .addTo(mapInstance);
        }
      }
      if (drawn.isValid()) mapInstance.fitBounds(drawn, { padding: [30, 30], maxZoom: 15 });
    });

    return () => {
      cancelled = true;
      mapInstance?.remove();
    };
  }, [plots, filter, id]);

  return (
    <>
      <AppNav />
      <main id="konten-utama" className="page">
        <div className="page-head">
          <div>
            <h1>Peta lot</h1>
            <p>Klik penanda untuk melihat nama petani dan alasan lampunya.</p>
          </div>
          <div className={styles.kendali}>
            <label className="field">
              <span className="field-label">Tampilkan</span>
              <select className="input" value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="ALL">Semua kebun</option>
                <option value="GREEN">Hijau</option>
                <option value="YELLOW">Kuning</option>
                <option value="RED">Merah</option>
                <option value="PENDING">Belum dicek</option>
              </select>
            </label>
            <Link className="btn" href={`/lots/${id}`}>
              Kembali ke lot
            </Link>
          </div>
        </div>
        {error && (
          <div className="notice notice-error" role="alert">
            <span>{error}</span>
          </div>
        )}
        <div>
          <div ref={mapEl} className={styles.peta} />
          <ul className={styles.keterangan} aria-label="Keterangan penanda">
            {URUTAN.map((light) => (
              <li key={light ?? 'PENDING'} className={light ? NADA[light] : styles.belum}>
                <LampMark light={light} />
                <span>{formatLightLabel(light)}</span>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </>
  );
}
