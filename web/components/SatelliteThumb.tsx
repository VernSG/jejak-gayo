'use client';

import { useState } from 'react';
import { projectToBox } from '@/lib/geo/project';
import styles from './SatelliteThumb.module.css';

/** Citra Sentinel-2 dengan garis batas kebun sebagai lapisan SVG (ADR-011). */
export function SatelliteThumb({
  url,
  label,
  bbox,
  geometry,
}: {
  url: string;
  label: string;
  bbox: [number, number, number, number] | null;
  geometry: { type: 'Point' | 'Polygon'; coordinates: unknown };
}) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.caption}>
        <span>{label}</span>
      </figcaption>
      {failed ? (
        <div className={styles.fallback}>Citra {label} belum tersedia.</div>
      ) : (
        <div className={styles.frame}>
          <img
            src={url}
            alt={`Citra satelit Sentinel-2 tahun ${label}`}
            onError={() => setFailed(true)}
            className={styles.image}
          />
          {bbox && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              className={styles.overlay}
            >
              {geometry.type === 'Polygon' ? (
                <>
                  <polygon
                    points={(geometry.coordinates as [number, number][][])[0]
                      .map((c) => projectToBox(c, bbox, 100, 100).join(','))
                      .join(' ')}
                    fill="none"
                    className={styles.casing}
                    strokeWidth="4"
                    vectorEffect="non-scaling-stroke"
                  />
                  <polygon
                    points={(geometry.coordinates as [number, number][][])[0]
                      .map((c) => projectToBox(c, bbox, 100, 100).join(','))
                      .join(' ')}
                    fill="none"
                    className={styles.boundary}
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                </>
              ) : (
                (() => {
                  const [x, y] = projectToBox(
                    geometry.coordinates as [number, number],
                    bbox,
                    100,
                    100,
                  );
                  return (
                    <>
                      <circle
                        cx={x}
                        cy={y}
                        r="3.4"
                        fill="none"
                        className={styles.casing}
                        strokeWidth="2.4"
                        vectorEffect="non-scaling-stroke"
                      />
                      <circle
                        cx={x}
                        cy={y}
                        r="3.4"
                        fill="none"
                        className={styles.boundary}
                        strokeWidth="1.5"
                        vectorEffect="non-scaling-stroke"
                      />
                    </>
                  );
                })()
              )}
            </svg>
          )}
        </div>
      )}
    </figure>
  );
}
