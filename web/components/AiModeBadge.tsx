'use client';

import { Fragment } from 'react';
import { Info } from 'lucide-react';
import { isPrereleaseModel } from '@/lib/ai/prerelease';
import styles from './AiModeBadge.module.css';

/**
 * K-06: Label mode dibedakan tegas:
 * - cache -> "MODE DEMO — DATA TERSIMPAN"
 * - mock  -> "MODE SIMULASI — DATA CONTOH"
 * ADR-021: model pra-rilis selalu ditandai, pada mode live maupun cache.
 */
export function AiModeBadge({
  mode,
  modelVersion,
}: {
  mode: string | null | undefined;
  modelVersion?: string | null;
}) {
  const labels: string[] = [];
  if (mode === 'mock') labels.push('MODE SIMULASI — DATA CONTOH');
  if (mode === 'cache') labels.push('MODE DEMO — DATA TERSIMPAN');
  if (isPrereleaseModel(modelVersion)) {
    labels.push('MODEL PRA-RILIS — BELUM DIVERIFIKASI DI LAPANGAN');
  }

  if (labels.length === 0) return null;

  return (
    <div className={styles.strip} role="note" aria-label="Penanda mode dan status model">
      <Info size={16} className={styles.icon} aria-hidden="true" />
      <div className={styles.list}>
        {labels.map((label, idx) => (
          <Fragment key={label}>
            {idx > 0 && <span className={styles.divider} aria-hidden="true" />}
            <span className={styles.item}>{label}</span>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
