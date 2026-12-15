import Link from 'next/link';
import { LampMark } from '@/components/LampMark';
import type { TrafficLight } from '@/components/labels';
import { BandingCitra } from './_depan/BandingCitra';
import { HeroPeta } from './_depan/HeroPeta';
import styles from './_depan/depan.module.css';

const LAMPU: Array<{
  light: Exclude<TrafficLight, null>;
  nama: string;
  arti: string;
  tindakan: string;
  jumlah: number;
  nada: string;
}> = [
    {
      light: 'GREEN',
      nama: 'Hijau',
      arti: 'Kopi di bawah pohon pelindung, stabil sejak 2020.',
      tindakan: 'Masuk paket bukti.',
      jumlah: 11,
      nada: styles.nadaHijau,
    },
    {
      light: 'YELLOW',
      nama: 'Kuning',
      arti: 'AI belum yakin, atau data kebun belum lengkap.',
      tindakan: 'Perbaiki data, lalu cek ulang.',
      jumlah: 11,
      nada: styles.nadaKuning,
    },
    {
      light: 'RED',
      nama: 'Merah',
      arti: 'Ada tanda pembukaan lahan setelah 2020.',
      tindakan: 'Cek lapangan. Tidak ikut diekspor.',
      jumlah: 3,
      nada: styles.nadaMerah,
    },
  ];

export default function HalamanDepan() {
  return (
    <>
      <header className={styles.atas}>
        <div className={`container ${styles.atasIsi}`}>
          <Link href="/" className={styles.nama}>
            Jejak Gayo
          </Link>
          <nav aria-label="Bagian halaman" className={styles.tautan}>
            <a href="#contoh">Contoh</a>
            <a href="#lampu">Tiga lampu</a>
            <a href="#lapangan">Di lapangan</a>
            <a href="#batasan">Batasan</a>
          </nav>
          <Link href="/lots" className="btn">
            Buka aplikasi
          </Link>
        </div>
      </header>

      <main id="konten-utama" className={styles.utama}>
        <HeroPeta>
          <h1 id="judul-depan">Periksa kebun sebelum kopinya diekspor.</h1>
          <p className={styles.pengantar}>
            Bandingkan citra satelit 2020 dan 2025 untuk setiap kebun kopi Gayo.
          </p>
          <div className={styles.aksi}>
            <Link href="/lots" className="btn btn-primary">
              Periksa lot
            </Link>
            <a href="#contoh" className="btn">
              Lihat contoh
            </a>
          </div>
        </HeroPeta>

        <section id="contoh" className={`container ${styles.contoh}`}>
          <BandingCitra />
          <div className={styles.contohTeks}>
            <h2>Lahan ini berubah setelah 2020</h2>
            <p className={styles.pengantar}>Geser garisnya. Jalan baru terlihat di citra 2025.</p>
            <dl className={styles.fakta}>
              <div>
                <dt>Titik contoh</dt>
                <dd>DEMO-14</dd>
              </div>
              <div>
                <dt>Hasil</dt>
                <dd className={styles.nadaMerah}>
                  <LampMark light="RED" />
                  Merah
                </dd>
              </div>
              <div>
                <dt>Batas tanggal EUDR</dt>
                <dd className="num">31-12-2020</dd>
              </div>
              <div>
                <dt>Lebar citra</dt>
                <dd className="num">2,4 km</dd>
              </div>
            </dl>
            <p className={styles.catatan}>
              Lingkaran oranye menandai titiknya. Ini titik uji, bukan kebun petani.
            </p>
          </div>
        </section>

        <section id="lampu" className={`container ${styles.lampu}`}>
          <h2>Tiga lampu, tiga tindakan</h2>
          <table className={styles.lampuTabel}>
            <thead>
              <tr>
                <th scope="col">Lampu</th>
                <th scope="col">Artinya</th>
                <th scope="col">Yang dilakukan</th>
                <th scope="col">Lot contoh</th>
              </tr>
            </thead>
            <tbody>
              {LAMPU.map((l) => (
                <tr key={l.light}>
                  <th scope="row" className={l.nada}>
                    <LampMark light={l.light} size={24} />
                    {l.nama}
                  </th>
                  <td>{l.arti}</td>
                  <td>{l.tindakan}</td>
                  <td className="tabular">{l.jumlah} kebun</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className={styles.layar}>
          <div className="container">
            <div className={styles.layarKepala}>
              <h2>Seluruh lot dalam satu meja</h2>
              <p className={styles.pengantar}>
                Kebun yang perlu tindakan tampil paling atas, lengkap dengan alasannya.
              </p>
            </div>
            <img
              src="/depan/layar-lot.webp"
              alt="Layar lot contoh: daftar kebun di kiri, kartu catatan kebun dengan citra 2020 dan 2025 di kanan."
              width={2880}
              height={2100}
              loading="lazy"
              className={styles.layarGambar}
            />
          </div>
        </section>

        <section id="lapangan" className={`container ${styles.lapangan}`}>
          <div className={`${styles.alas} notebook`}>
            <img
              src="/depan/layar-lapangan.webp"
              alt="Mode lapangan di ponsel: formulir kebun dengan tombol ambil titik GPS."
              width={780}
              height={1500}
              loading="lazy"
              className={styles.ponsel}
            />
          </div>
          <div>
            <h2>Catat kebun tanpa sinyal</h2>
            <p className={styles.pengantar}>Data tersimpan di ponsel, lalu terkirim saat ada sinyal.</p>
            <ul className={styles.daftar}>
              <li>
                <h3>Di bawah 4 ha</h3>
                <p>Ambil satu titik GPS di tengah kebun.</p>
              </li>
              <li>
                <h3>4 ha atau lebih</h3>
                <p>Jalan keliling batas kebun sampai tertutup.</p>
              </li>
              <li>
                <h3>Punya berkas</h3>
                <p>Unggah CSV atau GeoJSON untuk satu lot sekaligus.</p>
              </li>
            </ul>
          </div>
        </section>

        <section className={`container ${styles.paket}`}>
          <div>
            <h2>Bukti yang bisa dikirim ke pembeli</h2>
            <ul className={styles.daftar}>
              <li>
                <h3>PDF dan GeoJSON</h3>
                <p>Laporan untuk dibaca dan lokasi kebun untuk sistem pembeli.</p>
              </li>
              <li>
                <h3>Kode SHA-256</h3>
                <p>Perubahan pada berkas mudah diketahui.</p>
              </li>
              <li>
                <h3>Persetujuan petani</h3>
                <p>Kebun tanpa persetujuan tidak ikut diekspor.</p>
              </li>
            </ul>
          </div>
          <figure className={styles.lembarBukti}>
            <img
              src="/depan/paket-bukti.webp"
              alt="Halaman pertama laporan PDF dari lot contoh."
              width={1200}
              height={1698}
              loading="lazy"
            />
          </figure>
        </section>

        <section id="batasan" className={styles.batasan}>
          <div className={`container ${styles.batasanIsi}`}>
            <h2>Yang belum bisa dijawab</h2>
            <ul>
              <li>
                <h3>Model masih pra-rilis</h3>
                <p>
                  Hasilnya cocok 92,2% dengan peta kopi terbuka pada 398 titik uji. Belum ada
                  verifikasi di lapangan.
                </p>
              </li>
              <li>
                <h3>Data berhenti di 2025</h3>
                <p>Pembukaan lahan setelah tahun itu tidak terdeteksi.</p>
              </li>
              <li>
                <h3>Bukan keputusan resmi</h3>
                <p>Ini pra-pemeriksaan. Uji tuntas EUDR tetap tugas pembeli dan eksportir.</p>
              </li>
            </ul>
          </div>
        </section>

        <section className={styles.tutup}>
          <div className={`container ${styles.tutupIsi}`}>
            <h2>Mulai dari satu lot</h2>
            <Link href="/lots" className="btn">
              Buka aplikasi
            </Link>
          </div>
        </section>
      </main>

      <footer className={styles.kaki}>
        <div className={`container ${styles.kakiIsi}`}>
          <p className={styles.kakiNama}>Jejak Gayo</p>
          <div>
            <p>Purwarupa pra-pemeriksaan kebun kopi di Aceh Tengah dan Bener Meriah.</p>
            <p>
              Citra: data Copernicus Sentinel yang dimodifikasi, 2020 dan 2025. Kontur: Copernicus
              DEM GLO-90, © DLR e.V. 2010 sampai 2014 dan © Airbus Defence and Space GmbH 2014 sampai 2018,
              disediakan oleh Uni Eropa dan ESA. Fitur AI: AlphaEarth Foundations, Google dan Google
              DeepMind, CC BY 4.0. Titik contoh: Zenodo 20509111, CC BY 4.0.
            </p>
          </div>
          <nav aria-label="Aplikasi">
            <Link href="/lots">Daftar lot</Link>
            <Link href="/lapangan">Mode lapangan</Link>
            <Link href="/login">Masuk</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
