# F4 — Lampu Lalu Lintas & Saran Aksi Bahasa Indonesia

## Ringkasan dan nilai bagi pengguna
Menggabungkan hasil Auto-Sanitizer dan AI Verifier di satu tempat (`web/lib/decision/merge.ts`) menjadi lampu Hijau/Kuning/Merah beserta satu kalimat saran aksi Bahasa Indonesia (`web/lib/messages.id.ts`).

## User story dan persona
- **P1 — Pengurus:** Ingin langsung tahu tindakan berikutnya tanpa membaca angka probabilitas AI yang rumit.

## Alur ujung ke ujung
```mermaid
sequenceDiagram
  participant RUN as runner.ts
  participant DEC as decideTrafficLight()
  participant MSG as messages.id.ts
  RUN->>DEC: SanitizerIssue[] + AiResultInput + RULES.decision
  DEC-->>RUN: {light, reason_code}
  RUN->>MSG: getReasonMessage(reason_code)
  MSG-->>RUN: Kalimat saran Bahasa Indonesia
```

## Modul yang terlibat
- [web/lib/decision/README.md](../../web/lib/decision/README.md)
- [web/config/README.md](../../web/config/README.md)

## Layar dan state UI
- **Empty:** "Menunggu pemeriksaan".
- **Error / Fail-safe:** Jika `COS_CHANGE_MIN` kosong, `KOPI_BERPELINDUNG` menjadi Kuning `THRESHOLD_UNCALIBRATED` (tidak ada Hijau).
- **Run gagal:** Banner dengan kalimat Bahasa Indonesia untuk `YEARS_MISMATCH`, `SERVER_RESTARTED`, dan `INTERNAL_RUN_ERROR`.
- **Success:** Chip warna + ikon + teks (NFR-12) terurut Merah → Kuning → Hijau.

## API dan data
- `GET /api/lots/{id}`, `GET /api/lots/{id}/check/{runId}`
- Tabel: `checks` (`light`, `reason_code`).

## Kriteria penerimaan
```gherkin
Feature: Fail-safe Ambang & Saran
  Scenario: COS_CHANGE_MIN kosong
    Given COS_CHANGE_MIN belum dikalibrasi
    When kebun KOPI_BERPELINDUNG dievaluasi
    Then status menjadi Kuning "THRESHOLD_UNCALIBRATED"
```

## Definisi selesai
- 11 aturan dievaluasi berurutan, seluruh kode memiliki pesan di `messages.id.ts` (diuji otomatis di `decision.test.ts`).

## Rencana implementasi lanjutan
- Kalibrasi `COS_CHANGE_MIN` dari `EXP-007` dan isi di `web/.env` (`TODO(JG-DEC-001)`, P0).

## Pengujian
- `TC-18` s.d. `TC-20`, `TC-28`, `web/tests/decision.test.ts`.
- Hasil: [F4_HASIL.md](../hasil/F4_HASIL.md).

## Risiko dan batasan
- Aturan 5 (`< CONFIDENCE_MIN`) dievaluasi sebelum aturan 6 (`LAHAN_BARU_DIBUKA`), sehingga pembukaan lahan berkeyakinan rendah menjadi Kuning (tetap tidak Hijau).
