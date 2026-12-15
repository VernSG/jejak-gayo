# Hasil F0 — Autentikasi, Akses per Koperasi, dan Persetujuan Petani

Spesifikasi: [F0](../features/F0_Autentikasi_dan_Persetujuan.md) · Status: **Selesai untuk prototipe**

## Yang dikerjakan
- Hitungan PIN salah mulai dari awal setelah masa kunci berakhir. Sebelumnya, satu PIN salah setelah masa kunci langsung mengunci akun lagi.
- Kebijakan akses lintas koperasi ditetapkan di [ADR-020](../decisions/ADR-020_status_akses_lintas_koperasi.md).
- Pembulatan koordinat untuk log membaca `RULES.logging.coordPrecision`.

## Bukti uji
| ID | Hasil nyata |
| --- | --- |
| TC-25 | REVOKED menghapus 4 kebun; audit tercatat |
| TC-29 | Percobaan kelima menjawab 423; PIN benar juga ditolak selama terkunci |
| SEC-01 | Teks `' OR 1=1 --` tersimpan sebagai teks |
| SEC-02 | Lot koperasi lain menjawab 403 |
| SEC-04 | Kebun petani REVOKED tidak ikut cek dan ekspor |
| SEC-05 | Log web dan ai-service tidak memuat koordinat kebun |
| SEC-07 | Tidak ada `.env` atau kunci di riwayat git |

Tes unit: [auth.test.ts](../../web/tests/auth.test.ts), [db.test.ts](../../web/tests/db.test.ts).

## Temuan laporan yang ditutup
V10-SEC02, V10-SEC05.

## Sisa
- `JG-AUTH-001`: pengerasan untuk pilot (rotasi `SESSION_SECRET`, HTTPS).
