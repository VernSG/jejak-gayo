export type AiMode = 'live' | 'cache' | 'mock';

function num(envVal: string | undefined, fallback: number): number {
  if (!envVal || envVal.trim() === '') return fallback;
  const parsed = Number(envVal);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function nullableNum(envVal: string | undefined): number | null {
  if (!envVal || envVal.trim() === '') return null;
  const parsed = Number(envVal);
  return Number.isFinite(parsed) ? parsed : null;
}

export const RULES = {
  eudr: {
    cutoffDate: '2020-12-31',
    polygonRequiredHa: num(process.env.POLYGON_REQUIRED_HA, 4),
    minCoordDecimals: 6,
  },
  years: {
    baseline: num(process.env.BASELINE_YEAR, 2020),
    embedding: num(process.env.EMBEDDING_YEAR, 2025),
    coffee: num(process.env.COFFEE_YEAR, 2024),
  },
  sanitizer: {
    areaMinHa: num(process.env.AREA_MIN_HA, 0.05),
    areaMaxHa: num(process.env.AREA_MAX_HA, 20),
    areaMismatchRatio: num(process.env.AREA_MISMATCH_RATIO, 0.5),
    overlapMinM2: num(process.env.OVERLAP_MIN_M2, 100),
    dupPointM: num(process.env.DUP_POINT_M, 20),
    gpsAccuracyWarnM: num(process.env.GPS_ACCURACY_WARN_M, 30),
  },
  decision: {
    confidenceMin: num(process.env.CONFIDENCE_MIN, 0.8),
    // K-11: jika kosong, kelas KOPI_BERPELINDUNG menjadi Kuning THRESHOLD_UNCALIBRATED
    cosChangeMin: nullableNum(process.env.COS_CHANGE_MIN),
  },
  ai: {
    serviceUrl: process.env.AI_SERVICE_URL ?? 'http://127.0.0.1:8000',
    internalKey: process.env.AI_INTERNAL_KEY ?? 'dev-internal-key-ganti-di-produksi',
    modeDefault: (process.env.AI_MODE as AiMode) ?? 'mock',
    timeoutMs: num(process.env.AI_TIMEOUT_MS, 90000),
    batchSize: num(process.env.AI_BATCH_SIZE, 25),
    defaultBufferM: 30,
  },
  walk: {
    maxAccuracyM: num(process.env.WALK_MAX_ACCURACY_M, 20),
    minStepM: num(process.env.WALK_MIN_STEP_M, 5),
    minPoints: 3,
  },
  auth: {
    sessionSecret:
      process.env.SESSION_SECRET ?? 'dev-session-secret-minimal-32-byte-panjangnya',
    sessionTtlHours: num(process.env.SESSION_TTL_HOURS, 12),
    maxFailedAttempts: num(process.env.LOGIN_MAX_FAILED, 5),
    lockMinutes: num(process.env.LOGIN_LOCK_MINUTES, 15),
    cookieName: 'jg_session',
  },
  logging: {
    coordPrecision: num(process.env.LOG_COORD_PRECISION, 3),
  },
} as const;
