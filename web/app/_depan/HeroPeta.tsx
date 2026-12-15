'use client';

import { useState } from 'react';
import { LampMark } from '@/components/LampMark';
import { TrafficLightChip } from '@/components/TrafficLightChip';
import { KEBUN_CONTOH } from './kebunContoh';
import styles from './depan.module.css';

const NADA = { GREEN: styles.pinHijau, YELLOW: styles.pinKuning, RED: styles.pinMerah } as const;

/** Peta kontur asli dataran tinggi Gayo dengan tiga titik contoh. Titik yang dipilih membuka kartu catatan. */
export function HeroPeta({ children }: { children: React.ReactNode }) {
  const [terbuka, setTerbuka] = useState(KEBUN_CONTOH[0]);

  return (
    <section className={styles.hero} aria-labelledby="judul-depan">
      <div className={styles.peta}>
        <div className={styles.lembar}>
          <img src="/peta-gayo.svg" alt="" className={styles.kontur} width={1600} height={882} />
          <span className={styles.danau} aria-hidden="true">
            Danau Laut Tawar
          </span>
          <div role="group" aria-label="Pilih kebun contoh di peta">
            {KEBUN_CONTOH.map((k, i) => (
              <button
                key={k.kode}
                type="button"
                className={`${styles.pin} ${NADA[k.lampu]}`}
                style={{ left: `${k.kiri}%`, top: `${k.atas}%`, '--i': i } as React.CSSProperties}
                aria-pressed={k === terbuka}
                onClick={() => setTerbuka(k)}
              >
                <span className={styles.pinBulat}>
                  <LampMark light={k.lampu} size={12} />
                </span>
                <span className={styles.pinLabel}>{k.kode}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={`container ${styles.heroIsi}`}>
        <div className={styles.heroTeks}>{children}</div>

        <div className={styles.kartu} aria-live="polite">
          <div key={terbuka.kode} className={styles.kartuIsi}>
            <div className={styles.kartuKepala}>
              <div className={styles.kartuAtas}>
                <TrafficLightChip light={terbuka.lampu} />
                <span>Kebun contoh</span>
              </div>
              <p className={styles.kartuKode}>{terbuka.kode}</p>
              <p>{terbuka.alasan}</p>
            </div>
            <div className={styles.kartuCitra}>
              {[2020, 2025].map((tahun) => (
                <figure key={tahun}>
                  <img
                    src={`/depan/kebun-${terbuka.berkas}-${tahun}.jpg`}
                    alt={`Citra satelit ${terbuka.kode} tahun ${tahun}`}
                    width={256}
                    height={256}
                  />
                  <figcaption>{tahun}</figcaption>
                </figure>
              ))}
            </div>
            <dl className={`${styles.kartuSel} notebook`}>
              <div>
                <dt>Luas</dt>
                <dd className="num">{terbuka.luas}</dd>
              </div>
              <div>
                <dt>Lintang, bujur</dt>
                <dd className="num">{terbuka.koordinat}</dd>
              </div>
            </dl>
            <p className={styles.kartuKaki}>{terbuka.tindakan}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
