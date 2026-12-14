'use client';

import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';

export function TrafficLightChip({
  light,
}: {
  light: 'GREEN' | 'YELLOW' | 'RED' | null;
}) {
  if (light === 'GREEN') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          borderRadius: 999,
          background: '#dcfce7',
          color: '#14532d',
          fontWeight: 700,
          fontSize: 13,
        }}
      >
        <CheckCircle2 size={15} aria-hidden />
        Hijau
      </span>
    );
  }
  if (light === 'YELLOW') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          borderRadius: 999,
          background: '#fef3c7',
          color: '#78350f',
          fontWeight: 700,
          fontSize: 13,
        }}
      >
        <AlertTriangle size={15} aria-hidden />
        Kuning
      </span>
    );
  }
  if (light === 'RED') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          borderRadius: 999,
          background: '#fee2e2',
          color: '#7f1d1d',
          fontWeight: 700,
          fontSize: 13,
        }}
      >
        <XCircle size={15} aria-hidden />
        Merah
      </span>
    );
  }
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        borderRadius: 999,
        background: '#e2e8f0',
        color: '#334155',
        fontWeight: 600,
        fontSize: 13,
      }}
    >
      <Clock size={15} aria-hidden />
      Belum dicek
    </span>
  );
}
