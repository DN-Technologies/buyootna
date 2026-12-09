/**
 * Time is injected so tests and demo runs are fast and reproducible: the
 * fake clock advances instantly instead of waiting.
 */
export interface Clock {
  now(): number;
  /** Resolves after `ms`, or rejects with the signal's reason when aborted */
  sleep(ms: number, signal?: AbortSignal): Promise<void>;
}

export const realClock: Clock = {
  now: () => performance.now(),
  sleep: (ms, signal) =>
    new Promise<void>((resolve, reject) => {
      if (signal?.aborted) return reject(signal.reason);
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(timer);
        reject(signal?.reason);
      };
      signal?.addEventListener('abort', onAbort, { once: true });
    }),
};

/**
 * A virtual clock: sleeps complete in order of their wake-up time, and the
 * clock jumps to it. Pending sleeps run on the microtask queue, so a deadline
 * and a slow response race exactly as they would in real time.
 */
export class FakeClock implements Clock {
  private current = 0;
  private sleepers: { wakeAt: number; seq: number; wake: () => void }[] = [];
  private seq = 0;
  private scheduled = false;

  now(): number {
    return this.current;
  }

  sleep(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      if (signal?.aborted) return reject(signal.reason);
      const sleeper = {
        wakeAt: this.current + Math.max(0, ms),
        seq: this.seq++,
        wake: () => {
          signal?.removeEventListener('abort', onAbort);
          resolve();
        },
      };
      const onAbort = () => {
        this.sleepers = this.sleepers.filter((s) => s !== sleeper);
        reject(signal?.reason);
      };
      signal?.addEventListener('abort', onAbort, { once: true });
      this.sleepers.push(sleeper);
      this.schedule();
    });
  }

  private schedule(): void {
    if (this.scheduled) return;
    this.scheduled = true;
    // Let every caller register its sleep before the earliest one fires
    setImmediate(() => {
      this.scheduled = false;
      this.sleepers.sort((a, b) => a.wakeAt - b.wakeAt || a.seq - b.seq);
      const next = this.sleepers.shift();
      if (!next) return;
      this.current = Math.max(this.current, next.wakeAt);
      next.wake();
      if (this.sleepers.length > 0) this.schedule();
    });
  }
}
