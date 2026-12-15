import { ExternalLink } from 'lucide-react';
import { googleEarthLinks } from '@/lib/geo/google-earth';
import type { SupportedGeometry } from '@/lib/geo/normalize';
import styles from './GoogleEarthButtons.module.css';

export function GoogleEarthButtons({
  geometry,
  baselineYear,
}: {
  geometry: SupportedGeometry;
  baselineYear: number;
}) {
  const links = googleEarthLinks(geometry, baselineYear);
  if (!links) return null;
  return (
    <div className={styles.wrap}>
      <div className={styles.actions}>
        <a className="btn" href={links.history} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15} aria-hidden="true" />
          <span>Google Earth {baselineYear}</span>
        </a>
        <a className="btn" href={links.pin} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15} aria-hidden="true" />
          <span>Google Earth terbaru</span>
        </a>
      </div>
      <p className={styles.note}>Di Google Earth, titik merah menandai kebun ini. Butuh internet.</p>
    </div>
  );
}
