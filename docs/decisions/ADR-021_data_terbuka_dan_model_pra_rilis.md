# ADR-021 — Sumber Data Satelit Terbuka dan Model Pra-Rilis

- **Status:** Usulan. Sudah berjalan di kode; tim perlu menyetujuinya.
- **Konteks:** Service Account Earth Engine dan label dua pelabel manusia belum ada pada 15 Desember 2026. Tanpa keduanya, demo hanya dapat memakai data sintetis.
- **Keputusan:**
  1. `DATA_SOURCE=open` membaca AlphaEarth dari salinan COG [Source Cooperative](https://source.coop/tge-labs/aef) dan Sentinel-2 L2A dari arsip AWS. `DATA_SOURCE=gee` tetap nilai bawaan.
  2. Model demo `pra_rilis_peta_*` dilatih dengan kelas peta terbuka Zenodo 20509111 ([hasil](../hasil/Model_Pra_Rilis_Peta_20261215.md)). Model pertama `pra_rilis_ai_*` memakai label AI dan sekarang hanya pembanding. Versi model tanpa label manusia selalu berawalan `pra_rilis`. Dashboard dan setiap halaman PDF menampilkan penanda **MODEL PRA-RILIS**.
  3. Label AI disimpan di `labels/pra_rilis_ai/`. Lembar `pelabel_a.csv` dan `pelabel_b.csv` tetap kosong untuk manusia. `EXP-HO` resmi belum dipakai.
- **Alasan:** Demo memakai data satelit nyata, tanpa menyebut label AI atau label peta sebagai kerja dua pelabel manusia.
- **Alternatif:** Data latih sintetis buatan ditolak, karena model tidak belajar apa pun tentang Gayo dan citra demo tidak cocok dengan hasilnya. Citra Google Earth untuk pelabelan otomatis ditolak. Ketentuan Google membatasi pembuatan data dan pemakaian AI dari citranya, dan izinnya tidak jelas.
- **Konsekuensi:** (+) Tidak perlu kredensial. (−) FDP Coffee tidak tersedia, sehingga `coffee_p_*` kosong dan `EXP-001`, `EXP-005`, `EXP-006` dilewati. (−) Salinan Source Cooperative tidak resmi dan dapat berhenti. (−) Satu blok wilayah baru butuh sekitar 30 detik, jadi isi cache sebelum demo. (−) Model dengan `DATA_SOURCE=open` tidak boleh dicampur dengan data `gee` tanpa uji ulang.
- **Atribusi wajib:** "The AlphaEarth Foundations Satellite Embedding dataset is produced by Google and Google DeepMind." (CC BY 4.0). Citra: memuat data Copernicus Sentinel 2020 dan 2025.
