import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'JEJAK GAYO — Pra-Pemeriksaan Kebun Kopi EUDR',
  description:
    'Aplikasi web pra-pemeriksaan kebun kopi Gayo terhadap aturan bebas deforestasi Uni Eropa (EUDR).',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
