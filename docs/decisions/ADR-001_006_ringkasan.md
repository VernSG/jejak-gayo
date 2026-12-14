# Ringkasan ADR-001 s.d. ADR-006 (dari File 04)

| ID | Judul | Status | Keputusan Inti |
| --- | --- | --- | --- |
| ADR-001 | SQLite native dengan `better-sqlite3`, tanpa ORM | Diterima | SQLite mode WAL dengan SQL terparameterisasi dan migrasi `.sql` bernomor; tanpa ORM. |
| ADR-002 | Validasi spasial dengan Turf.js di Next.js API | Diterima | Aturan sanitasi fungsi murni TypeScript + `geojson-rbush` di `web/`, sehingga AI Service bebas identitas. |
| ADR-003 | Microservice AI terpisah dengan Python FastAPI | Diterima | FastAPI terpisah dengan header `X-Internal-Key`; payload hanya `plot_id` acak, `geom_hash`, dan geometri. |
| ADR-004 | Transfer learning AlphaEarth + FDP Coffee, XGBoost (vs Random Forest) | Diterima | Embedding 64-dimensi + probabilitas kopi + fitur perubahan; diuji Spatial Cross-Validation. |
| ADR-005 | Offline-first dengan antrean IndexedDB dan kunci idempotensi | Diterima | Entri lapangan disimpan di IndexedDB (`idb`) dengan `client_uuid` v4, sinkron ke `/api/sync`. |
| ADR-006 | Mode cache dan mock untuk Demo Day | Diterima | `AI_MODE = live \| cache \| mock` dengan label mode transparan di UI. |
