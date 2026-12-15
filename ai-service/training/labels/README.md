# Sampel Berlabel (`ai-service/training/labels/`)

Letakkan berkas sampel berlabel `samples_v1.csv` di folder ini dengan kolom wajib:
`id, lat, lon, label, labeler_a, labeler_b, block_id`

- Titik calon untuk pelabel ada di `candidates_v1/`. Ikuti [pengumpulan-sampel.md](../../../docs/runbook/pengumpulan-sampel.md). Titik itu turunan dari peta Satriawan (2026), [Zenodo 20509111](https://doi.org/10.5281/zenodo.20509111), CC BY 4.0.
- `label`: `HUTAN_ALAMI` | `KOPI_BERPELINDUNG` | `LAHAN_BARU_DIBUKA` | `NON_VEGETASI`
- `block_id`: ID blok grid spasial (mis. 5 km × 5 km); sisihkan 1 blok khusus hold-out (`EXP-HO`).
- Lihat `TODO(JG-TRN-001)` di `docs/status/BACKLOG.md`.
