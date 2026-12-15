export const BACKOFF_BASE_MS = 5_000;
export const BACKOFF_MAX_MS = 300_000;

/** NFR-03: jeda 5, 10, 20, ... detik dengan batas 5 menit. `attempt` mulai dari 1. */
export function nextBackoffMs(attempt: number): number {
  return Math.min(BACKOFF_BASE_MS * 2 ** (attempt - 1), BACKOFF_MAX_MS);
}

export interface SyncScheduler {
  /** Sinkron sekarang (tombol, event online, item baru). Membatalkan jeda yang berjalan. */
  trigger: () => Promise<void>;
  /** Pemeriksaan rutin. Tidak memotong jeda backoff. */
  tick: () => Promise<void>;
  stop: () => void;
}

/** Hanya NETWORK_ERROR yang dijadwalkan ulang. AUTH_REQUIRED menunggu login pengguna. */
export function createSyncScheduler(run: () => Promise<string>): SyncScheduler {
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let running: Promise<void> | null = null;
  let stopped = false;

  function clear() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  function trigger(): Promise<void> {
    if (stopped) return Promise.resolve();
    if (running) return running;
    clear();
    running = run()
      .catch(() => 'NETWORK_ERROR')
      .then((status) => {
        running = null;
        if (status !== 'NETWORK_ERROR') {
          failures = 0;
          return;
        }
        failures += 1;
        if (!stopped) timer = setTimeout(() => void trigger(), nextBackoffMs(failures));
      });
    return running;
  }

  return {
    trigger,
    tick: () => (timer ? Promise.resolve() : trigger()),
    stop: () => {
      stopped = true;
      clear();
    },
  };
}
