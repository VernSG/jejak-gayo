import type { TrafficLight } from '@/components/labels';

/** Bingkai peta: barat, selatan, timur, utara. Sama dengan BOUNDS di ai-service/scripts/buat_peta_survei.py. */
const BINGKAI = [96.577, 4.455, 97.177, 4.786] as const;

export interface KebunContoh {
  kode: string;
  lampu: Exclude<TrafficLight, null>;
  alasan: string;
  tindakan: string;
  luas: string;
  koordinat: string;
  berkas: string;
  kiri: number;
  atas: number;
}

function kebun(
  kode: string,
  lampu: KebunContoh['lampu'],
  alasan: string,
  tindakan: string,
  luas: string,
  lat: number,
  lon: number,
): KebunContoh {
  const [barat, selatan, timur, utara] = BINGKAI;
  return {
    kode,
    lampu,
    alasan,
    tindakan,
    luas,
    koordinat: `${lat.toFixed(3)}, ${lon.toFixed(3)}`,
    berkas: kode.slice(-2),
    kiri: ((lon - barat) / (timur - barat)) * 100,
    atas: ((utara - lat) / (utara - selatan)) * 100,
  };
}

/** Titik dan hasil dari lot LOT-DEMO-CITRA. Titik contoh, bukan kebun petani. */
export const KEBUN_CONTOH: KebunContoh[] = [
  kebun('DEMO-16', 'RED', 'Lahan dibuka setelah 2020', 'Cek lapangan sebelum kopi diekspor.', '1,5 ha', 4.514, 96.8473),
  kebun('DEMO-04', 'GREEN', 'Kopi stabil sejak 2020', 'Siap masuk paket bukti.', '1,5 ha', 4.6922, 96.9023),
  kebun('DEMO-19', 'YELLOW', 'Titik bukan di kebun', 'Ambil ulang titik di dalam kebun.', '1,2 ha', 4.7495, 96.933),
];
