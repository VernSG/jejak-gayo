# Sumber diagram dokumen lomba

Gambar `.png` di folder ini dibuat dari diagram mermaid berikut. Bila isi berubah, ubah sumber ini lalu buat ulang gambar.

## 03-alur-fitur.png

```mermaid
flowchart TD
A["F1 · Smart Dual-Input<br/>CSV/GeoJSON · titik GPS <4 ha<br/>mode WALK ≥4 ha"]-->B{"Perangkat online?"}
B-->|tidak|C["Antrean lokal IndexedDB<br/>client_uuid"]
C-->|sinyal kembali|D["POST /api/sync · /api/plots<br/>simpan ke SQLite"]
B-->|ya|D
D-->E["F2 · Auto-Sanitizer Turf.js<br/>format · presisi · batas wilayah<br/>luas · overlap · lat/lon tertukar"]
E-->|lolos|F["F3 · AI Verifier (FastAPI)<br/>AlphaEarth baseline & saat ini + FDP Coffee<br/>fitur netral tahun → XGBoost"]
E-->|ada ERROR|H["Kode GEOM_*<br/>tidak dikirim ke AI"]
F-->I["F4 · Decision Merger (Next.js)<br/>11 aturan → Hijau / Kuning / Merah<br/>+ saran aksi"]
H-->I
I-->J["F6 · Visual Sentinel-2<br/>2020 vs saat ini"]
I-->K["F5 · Paket bukti<br/>GeoJSON 6 desimal + PDF + SHA-256"]
```

## 03-erd.png

```mermaid
erDiagram
cooperatives ||--o{ users : memiliki
cooperatives ||--o{ farmers : beranggota
cooperatives ||--o{ lots : membuat
farmers ||--o{ plots : "memiliki kebun"
lots ||--o{ lot_plots : berisi
plots ||--o{ lot_plots : "masuk lot"
lots ||--o{ check_runs : "run cek"
check_runs ||--o{ checks : "hasil per kebun"
plots ||--o{ checks : "hasil cek"
plots ||--o{ sanitizer_issues : "isu sanitasi"
lots ||--o{ evidence_packages : "paket bukti"
users ||--o{ evidence_packages : "dibuat oleh"
users ||--o{ audit_log : pelaku
```

## 04-c4-l2-kontainer.png

```mermaid
flowchart LR
U["Pengurus / Petugas"]-->|HTTPS|W
subgraph S["JEJAK GAYO [Software System]"]
W["Web App<br/>[Next.js App Router, React, Leaflet]<br/>UI responsif + antrean IndexedDB"]-->|JSON/HTTPS|A["API Server<br/>[Next.js API Routes, Node.js]<br/>zod · Turf.js · aturan lampu · ekspor"]
A-->|SQL terparameterisasi|D[("Database<br/>[SQLite via better-sqlite3]<br/>lot, kebun, hasil cek, audit")]
A-->|tulis file|E[("Evidence Store<br/>[file system]<br/>GeoJSON + PDF")]
A-->|HTTP + X-Internal-Key|I["AI Service<br/>[Python FastAPI]<br/>fitur netral tahun · XGBoost"]
I-->|baca/tulis|C[("Feature Cache<br/>[JSON + PNG]")]
end
I-->|earthengine-api|G["Google Earth Engine<br/>[External]"]
```

## 04-c4-l3-api-server.png

```mermaid
flowchart LR
subgraph S["API Server — Next.js API Routes [Container]"]
R["Route Handlers<br/>/lots · /plots · /sync · /check · /export"]-->G["Session & Access Guard<br/>cookie httpOnly · cooperative_id"]-->V["Schema Validator<br/>zod"]-->T["Auto-Sanitizer<br/>Turf.js · kode GEOM_*"]
T-->C["AI Client<br/>batching · timeout · mode"]
T-->M["Decision Merger<br/>merge.ts + rules.ts<br/>11 aturan → lampu + teks"]
C-->M-->Q["Query Modules<br/>better-sqlite3 prepared statements"]
V-->E["Evidence Generator<br/>GeoJSON RFC 7946 · pdfkit · SHA-256"]-->Q
end
Q-->D[("SQLite")]
C-->|HTTP|A["AI Service [Container]"]
```

## 04-c4-l3-ai-service.png

```mermaid
flowchart LR
subgraph S["AI Service — Python FastAPI [Container]"]
E["Endpoints<br/>/v1/verify · /v1/warmup<br/>/v1/thumbs · /health"]-->K["Internal Key Guard"]-->G["GEE Client<br/>Service Account · reduceRegions"]
G<-->C["Cache & Mock<br/>JSON · PNG · fixtures"]
G-->F["Feature Builder<br/>e_base · e_cur · d · cos_sim<br/>euclid_dist · coffee_p"]-->M["Model Loader<br/>xgboost_gayo.pkl + SHA-256"]
M-->|kelas + probabilitas, tanpa lampu|E
G-->T["Thumbs<br/>Sentinel-2 + Cloud Score+"]-->C
end
G-->|earthengine-api|X["Google Earth Engine"]
```

## 04-urutan-cek.png

```mermaid
sequenceDiagram
autonumber
actor P as Pengurus
participant W as Web App
participant A as API Server
participant D as SQLite
participant I as AI Service
participant G as Google Earth Engine
P->>W: Klik "Jalankan cek" pada lot
W->>A: POST /api/lots/{id}/check
A->>D: ambil kebun + persetujuan
A->>A: Auto-Sanitizer (Turf.js)
A->>D: buat check_runs (RUNNING)
A-->>W: 202 { run_id }
loop per batch kebun lolos sanitasi
A->>I: POST /v1/verify (X-Internal-Key)
I->>G: reduceRegions AlphaEarth baseline/saat ini + FDP
alt GEE timeout
I->>I: baca cache
end
I-->>A: kelas, probabilitas, fitur (tanpa lampu)
A->>A: Decision Merger (merge.ts) menentukan lampu
A->>D: simpan checks
end
W->>A: GET /api/lots/{id}/check/{run_id} (polling 2 s)
A-->>W: hasil Hijau / Kuning / Merah
```

`04-c4-l1-konteks.png` berasal dari dokumen v1.0 dan tidak berubah.
