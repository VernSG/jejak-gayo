import type { TrafficLight } from './labels';

/** Bentuk lampu: cakram = Hijau, segitiga = Kuning, wajik = Merah, cincin = belum dicek. */
export function LampMark({ light, size = 14 }: { light: TrafficLight; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
      {light === 'GREEN' && <circle cx="8" cy="8" r="6" />}
      {light === 'YELLOW' && <path d="M8 1.6 15 14H1z" />}
      {light === 'RED' && <path d="M8 .8 15.2 8 8 15.2.8 8z" />}
      {light === null && (
        <circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="2" />
      )}
    </svg>
  );
}
