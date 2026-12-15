'use client';

import { RotateCcw } from 'lucide-react';
import { LampMark } from './LampMark';
import type { TrafficLight } from './labels';
import styles from './StatusSummaryBar.module.css';

export type StatusFilterValue = 'ALL' | 'RED' | 'YELLOW' | 'PENDING' | 'GREEN';

export interface StatusCounts {
  red: number;
  yellow: number;
  pending: number;
  green: number;
  total: number;
}

interface StatusSummaryBarProps {
  counts: StatusCounts;
  value: StatusFilterValue;
  onChange: (next: StatusFilterValue) => void;
  ariaLabel?: string;
}

export function StatusSummaryBar({
  counts,
  value,
  onChange,
  ariaLabel = 'Ringkasan dan filter status kebun',
}: StatusSummaryBarProps) {
  const allSegments: Array<{
    key: Exclude<StatusFilterValue, 'ALL'>;
    label: string;
    count: number;
    toneClass: string;
    light: TrafficLight;
  }> = [
    { key: 'RED', label: 'Merah', count: counts.red, toneClass: styles.red, light: 'RED' },
    { key: 'YELLOW', label: 'Kuning', count: counts.yellow, toneClass: styles.yellow, light: 'YELLOW' },
    { key: 'PENDING', label: 'Belum dicek', count: counts.pending, toneClass: styles.pending, light: null },
    { key: 'GREEN', label: 'Hijau', count: counts.green, toneClass: styles.green, light: 'GREEN' },
  ];
  const segments = allSegments.filter((s) => s.count > 0);

  if (counts.total === 0 || segments.length === 0) {
    return (
      <div className={styles.emptyBar}>
        Belum ada kebun di lot ini.
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.barRow}>
        <div className={styles.bar} role="group" aria-label={ariaLabel}>
          {segments.map(({ key, label, count, toneClass, light }) => {
            const isSelected = value === key;
            const isDimmed = value !== 'ALL' && !isSelected;
            const className = [
              styles.segment,
              isDimmed ? styles.inactive : toneClass,
              isSelected ? styles.active : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <button
                key={key}
                type="button"
                className={className}
                style={{ flexGrow: count }}
                aria-pressed={isSelected}
                onClick={() => onChange(isSelected ? 'ALL' : key)}
              >
                <LampMark light={light} />
                <span>{label}</span>
                <span className={styles.count}>{count}</span>
              </button>
            );
          })}
        </div>

        {value !== 'ALL' && (
          <button
            type="button"
            className={styles.resetBtn}
            onClick={() => onChange('ALL')}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span className="tabular">Semua ({counts.total})</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function ProportionStrip({ counts }: { counts: StatusCounts }) {
  const pending = Math.max(0, counts.total - counts.red - counts.yellow - counts.green);
  if (counts.total === 0) {
    return <div className={styles.miniLegend}>Belum ada kebun</div>;
  }

  return (
    <div className={styles.miniWrap}>
      <div className={styles.miniTrack} aria-hidden="true">
        {counts.red > 0 && <span className={styles.miniRed} style={{ flexGrow: counts.red }} />}
        {counts.yellow > 0 && (
          <span className={styles.miniYellow} style={{ flexGrow: counts.yellow }} />
        )}
        {pending > 0 && <span className={styles.miniPending} style={{ flexGrow: pending }} />}
        {counts.green > 0 && (
          <span className={styles.miniGreen} style={{ flexGrow: counts.green }} />
        )}
      </div>
      <div className={styles.miniLegend}>
        {counts.red > 0 && <span className={styles.miniLegendRed}>{counts.red} Merah</span>}
        {counts.yellow > 0 && (
          <span className={styles.miniLegendYellow}>{counts.yellow} Kuning</span>
        )}
        {pending > 0 && <span>{pending} Belum dicek</span>}
        {counts.green > 0 && <span className={styles.miniLegendGreen}>{counts.green} Hijau</span>}
      </div>
    </div>
  );
}
