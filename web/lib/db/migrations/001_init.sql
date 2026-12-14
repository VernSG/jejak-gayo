-- Migrasi 001: Skema awal JEJAK GAYO v1.1
-- Catatan (K-16): Tidak ada PRAGMA di sini karena WAL tidak dapat diubah di dalam transaksi.
-- PRAGMA foreign_keys, journal_mode=WAL, busy_timeout dijalankan di web/lib/db/connection.ts.

CREATE TABLE IF NOT EXISTS schema_migrations (
  version     INTEGER PRIMARY KEY,
  applied_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cooperatives (
  id          TEXT PRIMARY KEY,
  code        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  district    TEXT NOT NULL CHECK (district IN ('ACEH_TENGAH','BENER_MERIAH')),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id               TEXT PRIMARY KEY,
  cooperative_id   TEXT NOT NULL REFERENCES cooperatives(id),
  username         TEXT NOT NULL,
  display_name     TEXT NOT NULL,
  role             TEXT NOT NULL CHECK (role IN ('PENGURUS','PETUGAS')),
  pin_hash         TEXT NOT NULL,
  failed_pin_count INTEGER NOT NULL DEFAULT 0,
  locked_until     TEXT,
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (cooperative_id, username)
);

CREATE TABLE IF NOT EXISTS farmers (
  id              TEXT PRIMARY KEY,
  cooperative_id  TEXT NOT NULL REFERENCES cooperatives(id),
  member_code     TEXT NOT NULL,
  full_name       TEXT NOT NULL,
  village         TEXT,
  consent_status  TEXT NOT NULL DEFAULT 'PENDING'
                  CHECK (consent_status IN ('PENDING','GRANTED','REVOKED')),
  name_consent    INTEGER NOT NULL DEFAULT 0 CHECK (name_consent IN (0,1)),
  consent_at      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (cooperative_id, member_code)
);

CREATE TABLE IF NOT EXISTS plots (
  id                TEXT PRIMARY KEY,
  farmer_id         TEXT NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  plot_code         TEXT NOT NULL,
  input_mode        TEXT NOT NULL CHECK (input_mode IN ('POINT','POLYGON')),
  source            TEXT NOT NULL CHECK (source IN ('CSV','GEOJSON','GPS','WALK')),
  geometry_geojson  TEXT NOT NULL,
  geom_hash         TEXT NOT NULL,
  centroid_lat      REAL NOT NULL,
  centroid_lon      REAL NOT NULL,
  declared_area_ha  REAL,
  computed_area_ha  REAL,
  gps_accuracy_m    REAL,
  capture_meta_json TEXT,
  client_uuid       TEXT UNIQUE,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (farmer_id, plot_code)
);
CREATE INDEX IF NOT EXISTS idx_plots_centroid ON plots(centroid_lat, centroid_lon);
CREATE INDEX IF NOT EXISTS idx_plots_geom_hash ON plots(geom_hash);

CREATE TABLE IF NOT EXISTS lots (
  id              TEXT PRIMARY KEY,
  cooperative_id  TEXT NOT NULL REFERENCES cooperatives(id),
  lot_code        TEXT NOT NULL,
  harvest_season  TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'DRAFT'
                  CHECK (status IN ('DRAFT','CHECKING','READY','NEEDS_ACTION')),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (cooperative_id, lot_code)
);

CREATE TABLE IF NOT EXISTS lot_plots (
  lot_id   TEXT NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
  plot_id  TEXT NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  PRIMARY KEY (lot_id, plot_id)
);

CREATE TABLE IF NOT EXISTS check_runs (
  id              TEXT PRIMARY KEY,
  lot_id          TEXT NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
  state           TEXT NOT NULL CHECK (state IN ('RUNNING','DONE','FAILED')),
  mode            TEXT NOT NULL CHECK (mode IN ('live','cache','mock')),
  baseline_year   INTEGER NOT NULL,
  embedding_year  INTEGER NOT NULL,
  coffee_year     INTEGER NOT NULL,
  model_version   TEXT,
  total           INTEGER NOT NULL DEFAULT 0,
  done            INTEGER NOT NULL DEFAULT 0,
  error_code      TEXT,
  started_by      TEXT NOT NULL REFERENCES users(id),
  started_at      TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at     TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_one_running_per_lot
  ON check_runs(lot_id) WHERE state = 'RUNNING';

CREATE TABLE IF NOT EXISTS sanitizer_issues (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  plot_id     TEXT NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  run_id      TEXT NOT NULL REFERENCES check_runs(id) ON DELETE CASCADE,
  code        TEXT NOT NULL,
  severity    TEXT NOT NULL CHECK (severity IN ('ERROR','WARNING')),
  detail_json TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sanitizer_plot_run ON sanitizer_issues(plot_id, run_id);

CREATE TABLE IF NOT EXISTS checks (
  id             TEXT PRIMARY KEY,
  plot_id        TEXT NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  lot_id         TEXT REFERENCES lots(id) ON DELETE CASCADE,
  run_id         TEXT NOT NULL REFERENCES check_runs(id) ON DELETE CASCADE,
  state          TEXT NOT NULL CHECK (state IN ('PENDING','DONE','FAILED')),
  light          TEXT CHECK (light IN ('GREEN','YELLOW','RED')),
  reason_code    TEXT,
  class_pred     TEXT CHECK (class_pred IN
                 ('HUTAN_ALAMI','KOPI_BERPELINDUNG','LAHAN_BARU_DIBUKA','NON_VEGETASI')),
  probs_json     TEXT,
  confidence     REAL,
  cos_sim        REAL,
  euclid_dist    REAL,
  coffee_p_base  REAL,
  coffee_p_cur   REAL,
  model_version  TEXT,
  data_source    TEXT CHECK (data_source IN ('LIVE','CACHE','MOCK')),
  thumb_base_key TEXT,
  thumb_cur_key  TEXT,
  latency_ms     INTEGER,
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_checks_lot ON checks(lot_id, run_id);

CREATE TABLE IF NOT EXISTS evidence_packages (
  id              TEXT PRIMARY KEY,
  lot_id          TEXT NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
  run_id          TEXT NOT NULL REFERENCES check_runs(id) ON DELETE CASCADE,
  geojson_path    TEXT NOT NULL,
  pdf_path        TEXT NOT NULL,
  sha256_geojson  TEXT NOT NULL,
  sha256_pdf      TEXT NOT NULL,
  is_simulation   INTEGER NOT NULL DEFAULT 0 CHECK (is_simulation IN (0,1)),
  created_by      TEXT NOT NULL REFERENCES users(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id    TEXT,
  action      TEXT NOT NULL,
  entity      TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  meta_json   TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
