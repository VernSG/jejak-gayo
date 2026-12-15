import { formatLightLabel, type TrafficLight } from './labels';
import { LampMark } from './LampMark';
import styles from './TrafficLightChip.module.css';

const TONE = { GREEN: styles.green, YELLOW: styles.yellow, RED: styles.red } as const;

export function TrafficLightChip({ light }: { light: TrafficLight }) {
  return (
    <span className={`${styles.chip} ${light ? TONE[light] : styles.pending}`}>
      <LampMark light={light} size={12} />
      <span>{formatLightLabel(light)}</span>
    </span>
  );
}
