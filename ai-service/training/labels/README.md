# Sampel Berlabel (`ai-service/training/labels/`)

Letakkan berkas sampel berlabel `samples_v1.csv` di folder ini dengan kolom wajib:
`id, lat, lon, label, labeler_a, labeler_b, block_id`

- `label`: `HUTAN_ALAMI` | `KOPI_BERPELINDUNG` | `LAHAN_BARU_DIBUKA` | `NON_VEGETASI`
- `block_id`: ID blok grid spasial (mis. 5 km × 5 km); sisihkan 1 blok khusus hold-out (`EXP-HO`).
- Lihat `TODO(JG-TRN-001)` di `docs/status/BACKLOG.md`.
