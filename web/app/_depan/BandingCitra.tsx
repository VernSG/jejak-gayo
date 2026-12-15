'use client';

import { useState } from 'react';
import styles from './depan.module.css';

/** Penggeser sebelum dan sesudah. Kontrolnya input range asli, jadi bisa dipakai dengan papan ketik. */
export function BandingCitra() {
  const [posisi, setPosisi] = useState(50);

  return (
    <div className={styles.banding} style={{ '--posisi': `${posisi}%` } as React.CSSProperties}>
      <img
        src="/depan/demo-14-2025.jpg"
        alt="Citra satelit sekitar DEMO-14 tahun 2025: banyak jalan baru bercabang di antara pepohonan."
        width={960}
        height={960}
        loading="lazy"
      />
      <img
        src="/depan/demo-14-2020.jpg"
        alt="Citra satelit tempat yang sama tahun 2020: tutupan pohon masih rapat dan jalannya sedikit."
        width={960}
        height={960}
        loading="lazy"
        className={styles.bandingLama}
      />
      <span className={styles.titikKebun} aria-hidden="true" />
      <span className={`${styles.tahun} ${styles.tahunKiri}`} aria-hidden="true">
        2020
      </span>
      <span className={`${styles.tahun} ${styles.tahunKanan}`} aria-hidden="true">
        2025
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={posisi}
        onChange={(e) => setPosisi(Number(e.target.value))}
        aria-label="Geser untuk membandingkan citra 2020 dan 2025"
        aria-valuetext={`${posisi}% citra 2020`}
      />
      <span className={styles.garisGeser} aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m7 5-5 5 5 5M13 5l5 5-5 5" />
        </svg>
      </span>
    </div>
  );
}
