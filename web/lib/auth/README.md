# `web/lib/auth/` — Autentikasi PIN & Sesi Cookie

## Tujuan
Menangani verifikasi PIN berbasis `bcryptjs`, penguncian akun setelah percobaan gagal, dan token sesi cookie `httpOnly` tertanda HMAC-SHA256.

## Kebutuhan yang ditangani
FR-18, NFR-09; Risiko `S-04`.

## Posisi dalam arsitektur
Komponen **Session & Access Guard** (C4 L3) pada API Server.

## Kontrak
- `hashPin(pin)` / `verifyPin(pin, hash)` (`password.ts`)
- `encodeSessionToken(payload)` / `decodeSessionToken(token)` / `getSessionFromCookies()` (`session.ts`)

## Aturan dan ambang
`LOGIN_MAX_FAILED=5`, `LOGIN_LOCK_MINUTES=15`, `SESSION_TTL_HOURS=12` (dari `web/config/rules.ts`).

## Dependensi
`bcryptjs`, `node:crypto`, `next/headers`.

## Cara menjalankan dan menguji
Diuji melalui `POST /api/auth/login` pada `npm run smoke:e2e`.

## Test case terkait
`SEC-02`, uji lockout login & 401 sinkron.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `password.ts`, `session.ts` | Selesai |

## Langkah lanjutan
1. `TODO(JG-AUTH-001)`: Hardening produksi (rotasi `SESSION_SECRET`, HTTPS reverse proxy).

## Keputusan terkait
[ADR-017](../../../docs/decisions/ADR-017_login_dan_lockout.md), [ADR-019](../../../docs/decisions/ADR-019_sw_dan_sesi.md).
