'use client';

/**
 * K-06: Label mode dibedakan tegas:
 * - cache -> "MODE DEMO — DATA TERSIMPAN"
 * - mock  -> "MODE SIMULASI — DATA CONTOH"
 */
export function AiModeBadge({ mode }: { mode: string | null | undefined }) {
  if (!mode || mode === 'live') return null;

  const isMock = mode.toLowerCase() === 'mock';
  const label = isMock
    ? 'MODE SIMULASI — DATA CONTOH'
    : 'MODE DEMO — DATA TERSIMPAN';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 10px',
        borderRadius: 6,
        background: isMock ? '#fef2f2' : '#fffbeb',
        border: `1px solid ${isMock ? '#fca5a5' : '#fcd34d'}`,
        color: isMock ? '#991b1b' : '#92400e',
        fontWeight: 700,
        fontSize: 12,
      }}
    >
      {label}
    </span>
  );
}
