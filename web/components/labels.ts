export type TrafficLight = 'GREEN' | 'YELLOW' | 'RED' | null;

const decimal1 = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const decimal2 = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const decimal3 = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

export function formatLightLabel(light: TrafficLight): string {
  if (light === 'RED') return 'Merah';
  if (light === 'YELLOW') return 'Kuning';
  if (light === 'GREEN') return 'Hijau';
  return 'Belum dicek';
}

export function formatLotStatus(status: string): string {
  switch (status) {
    case 'DRAFT':
      return 'Belum diperiksa';
    case 'CHECKING':
      return 'Sedang diperiksa';
    case 'READY':
      return 'Siap diekspor';
    case 'NEEDS_ACTION':
      return 'Perlu tindak lanjut';
    default:
      return 'Belum diperiksa';
  }
}

export function formatConsentStatus(status: string): string {
  switch (status) {
    case 'GRANTED':
      return 'Disetujui';
    case 'PENDING':
      return 'Belum disetujui';
    case 'REVOKED':
      return 'Dicabut';
    default:
      return status;
  }
}

export function formatInputMode(mode: string): string {
  if (mode === 'POLYGON') return 'Batas kebun';
  if (mode === 'POINT') return 'Titik';
  return mode;
}

export function formatPlotSource(source: string): string {
  switch (source) {
    case 'CSV':
      return 'Unggahan CSV';
    case 'GEOJSON':
      return 'Unggahan GeoJSON';
    case 'GPS':
      return 'Titik GPS';
    case 'WALK':
      return 'Keliling kebun';
    default:
      return source;
  }
}

export function formatRole(role: string | undefined): string {
  if (!role) return '';
  if (role === 'PENGURUS') return 'Pengurus';
  if (role === 'PETUGAS' || role === 'PETUGAS_LAPANGAN') return 'Petugas lapangan';
  return role;
}

export function formatSeverity(severity: string): string {
  if (severity === 'ERROR') return 'Wajib diperbaiki';
  if (severity === 'WARNING') return 'Catatan';
  return severity;
}

export function formatClassPred(cls: string | null): string {
  switch (cls) {
    case 'LAHAN_BARU_DIBUKA':
      return 'Lahan baru dibuka';
    case 'KOPI_BERPELINDUNG':
      return 'Kopi berpelindung';
    case 'HUTAN_ALAMI':
      return 'Hutan alami';
    case 'NON_VEGETASI':
      return 'Non-vegetasi';
    default:
      return cls ?? '-';
  }
}

export function formatDataSource(source: string | null): string {
  switch (source) {
    case 'LIVE':
      return 'Satelit langsung (LIVE)';
    case 'CACHE':
      return 'Data tersimpan (CACHE)';
    case 'MOCK':
      return 'Data contoh (MOCK)';
    default:
      return source ?? '-';
  }
}

export function formatConfidenceLabel(confidence: number | null): string {
  if (confidence === null || !Number.isFinite(confidence)) return '-';
  return `Keyakinan model ${decimal1.format(confidence * 100)}%`;
}

export function formatAreaHa(area: number | null): string {
  if (area === null || !Number.isFinite(area)) return '-';
  return `${decimal2.format(area)} ha`;
}

export function formatMeters(meters: number | null): string {
  if (meters === null || !Number.isFinite(meters)) return '-';
  return `${decimal1.format(meters)} m`;
}

export function formatDecimal3(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '-';
  return decimal3.format(val);
}

/** Urutan bawaan: Merah, Kuning, Belum dicek, Hijau. */
export function sortPlotsByPriority<
  T extends { light: TrafficLight; plot_code: string },
>(plots: T[]): T[] {
  const rank = (light: TrafficLight): number => {
    if (light === 'RED') return 0;
    if (light === 'YELLOW') return 1;
    if (light === null) return 2;
    return 3;
  };
  return [...plots].sort((a, b) => {
    const diff = rank(a.light) - rank(b.light);
    if (diff !== 0) return diff;
    return a.plot_code.localeCompare(b.plot_code, 'id', { numeric: true });
  });
}
