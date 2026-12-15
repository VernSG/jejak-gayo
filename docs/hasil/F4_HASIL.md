# Hasil F4 — Lampu Lalu Lintas dan Saran Aksi

Spesifikasi: [F4](../features/F4_Lampu_dan_Saran.md) · Status: **Selesai untuk prototipe; ambang sementara 0,7044 berasal dari label peta terbuka**

## Yang dikerjakan
- Run yang gagal tampil sebagai banner dengan kalimat Bahasa Indonesia.
- Semua kalimat saran sama dengan [reason-codes.md](../../shared/contracts/reason-codes.md). Tes otomatis memeriksa kesamaan itu.
- Tes batas ditambah: keyakinan 0,79 dan 0,80, serta `cos_sim` tepat di ambang dan sedikit di bawah ambang.

## Bukti uji
| ID | Hasil nyata |
| --- | --- |
| TC-20 | Keyakinan 0,79 menjadi Kuning `LOW_CONFIDENCE` (data simulasi) |
| TC-28 | `COS_CHANGE_MIN` kosong: Kuning `THRESHOLD_UNCALIBRATED`; 0 Hijau |

Uji browser dengan data contoh: 1 Merah, 6 Kuning, 2 Hijau. Tes unit: [decision.test.ts](../../web/tests/decision.test.ts).

## Temuan laporan yang ditutup
V6-K09/10/11, V8-02, V8-04.

## Sisa
- TC-18 dan TC-19 membutuhkan kebun berlabel. Aturan lampunya sudah lulus pada data simulasi.
- `JG-DEC-001`: isi `COS_CHANGE_MIN` dari `EXP-007`. Nilai 0,85 pada uji ini hanya untuk simulasi.
