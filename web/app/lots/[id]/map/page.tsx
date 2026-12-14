'use client';

import { use, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppNav } from '@/components/AppNav';
import 'leaflet/dist/leaflet.css';

interface MapPlot {
  id: string;
  plot_code: string;
  farmer: string;
  light: 'GREEN' | 'YELLOW' | 'RED' | null;
  reason_code: string | null;
  geometry: { type: 'Point' | 'Polygon'; coordinates: unknown };
}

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
      .then((r) => r.json())
      .then((d) => setPlots(d.plots ?? []))
      .catch(() => setError('Gagal memuat data peta lot.'));
  }, [id]);

  useEffect(() => {
    if (!mapEl.current) return;
    let mapInstance: import('leaflet').Map | null = null;

    void import('leaflet').then((L) => {
      if (!mapEl.current) return;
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

      for (const p of filtered) {
        const color =
          p.light === 'GREEN'
            ? '#16a34a'
            : p.light === 'YELLOW'
              ? '#eab308'
              : p.light === 'RED'
                ? '#dc2626'
                : '#64748b';

        if (p.geometry.type === 'Point') {
          const [lon, lat] = p.geometry.coordinates as [number, number];
          if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
            L.circleMarker([lat, lon], {
              radius: 8,
              color,
              fillColor: color,
              fillOpacity: 0.8,
            })
              .bindPopup(
                `<strong>${p.plot_code}</strong><br/>${p.farmer}<br/>Status: ${p.light ?? 'Belum dicek'} (${p.reason_code ?? '-'})`,
              )
              .addTo(mapInstance);
          }
        } else if (p.geometry.type === 'Polygon') {
          const rings = p.geometry.coordinates as [number, number][][];
          const latlngs = rings[0].map(([lon, lat]) => [lat, lon] as [number, number]);
          L.polygon(latlngs, {
            color,
            fillColor: color,
            fillOpacity: 0.35,
          })
            .bindPopup(
              `<strong>${p.plot_code}</strong><br/>${p.farmer}<br/>Status: ${p.light ?? 'Belum dicek'} (${p.reason_code ?? '-'})`,
            )
            .addTo(mapInstance);
        }
      }
    });

    return () => {
      mapInstance?.remove();
    };
  }, [plots, filter]);

  return (
    <>
      <AppNav />
      <main style={{ maxWidth: 1120, margin: '1rem auto', padding: '0 1rem', display: 'grid', gap: '0.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <h1 style={{ margin: 0, fontSize: 20 }}>Peta Lampu Lalu Lintas</h1>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="input"
              style={{ width: 'auto' }}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="ALL">Semua Status</option>
              <option value="GREEN">Hijau</option>
              <option value="YELLOW">Kuning</option>
              <option value="RED">Merah</option>
              <option value="PENDING">Belum Dicek</option>
            </select>
            <Link className="btn" href={`/lots/${id}`}>
              Kembali ke Dashboard
            </Link>
          </div>
        </div>
        {error && <div className="card" style={{ background: '#fee2e2' }}>{error}</div>}
        <div
          ref={mapEl}
          style={{ height: 520, width: '100%', borderRadius: 12, border: '1px solid #cbd5e1' }}
        />
      </main>
    </>
  );
}
