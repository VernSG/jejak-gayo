import type { Metadata } from 'next';
import '@fontsource-variable/red-hat-display';
import '@fontsource-variable/red-hat-mono';
import '@fontsource-variable/red-hat-text';
import './globals.css';

const FAVICON_SVG = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#f2622e"/><path d="M5 22c5-9 9-11 13-7s6 3 9-3M5 27c6-8 10-9 14-5s6 2 8-2" fill="none" stroke="#16120f" stroke-width="2.2" stroke-linecap="round"/><circle cx="11" cy="9" r="3.4" fill="#16120f"/></svg>',
);

export const metadata: Metadata = {
  title: 'JEJAK GAYO: pra-pemeriksaan kebun kopi untuk EUDR',
  description:
    'Aplikasi web pra-pemeriksaan kebun kopi Gayo terhadap aturan bebas deforestasi Uni Eropa (EUDR).',
  icons: {
    icon: `data:image/svg+xml,${FAVICON_SVG}`,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>
        <a href="#konten-utama" className="skip-link">
          Langsung ke isi utama
        </a>
        {children}
      </body>
    </html>
  );
}
