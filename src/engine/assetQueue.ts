import { getActiveQualityPreset } from '@/engine/quality';

/**
 * BAYLINE P0-P4 Priority Asset Streaming Manager.
 *
 * Priority tiers:
 *   0 = P0 Critical (initial exterior preview GLBs & first frame)
 *   1 = P1 Immediate interaction (active inspector vehicle or user-selected model)
 *   2 = P2 Next interaction (next bay vehicle prefetch, approaching scene)
 *   3 = P3 Nearby sections (hall bay medium upgrades, nearby corridor cars)
 *   4 = P4 Background (idle-scheduled preloads that yield to P0-P2 and animation)
 */
export type AssetPriority = 0 | 1 | 2 | 3 | 4 | 5;

interface QueueTask<T> {
  key: string;
  priority: AssetPriority;
  run: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (err: unknown) => void;
  cancelled: boolean;
}

const inFlightByKey = new Map<string, Promise<unknown>>();
const queue: QueueTask<unknown>[] = [];
let activeCount = 0;
let idlePumpScheduled = false;
let completedCount = 0;
let deduplicatedHits = 0;

function getMaxConcurrency(): number {
  if (typeof navigator === 'undefined') return 2;
  return getActiveQualityPreset().maxDecodeConcurrency;
}

function scheduleIdlePump(): void {
  if (idlePumpScheduled) return;
  idlePumpScheduled = true;
  const runIdle = () => {
    idlePumpScheduled = false;
    pumpQueue(true);
  };
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(runIdle, { timeout: 240 });
  } else {
    setTimeout(runIdle, 60);
  }
}

function pumpQueue(allowIdleBackground = false): void {
  const limit = getMaxConcurrency();
  while (activeCount < limit && queue.length > 0) {
    queue.sort((a, b) => a.priority - b.priority);
    const peek = queue[0];
    if (!peek) break;
    if (peek.cancelled) {
      queue.shift();
      continue;
    }
    // P4 background jobs yield during active bursts and wait for idle time
    if (peek.priority >= 4 && (!allowIdleBackground || activeCount > 0)) {
      scheduleIdlePump();
      break;
    }
    const next = queue.shift()!;
    activeCount += 1;
    Promise.resolve()
      .then(() => next.run())
      .then(
        (res) => {
          activeCount = Math.max(0, activeCount - 1);
          completedCount += 1;
          next.resolve(res);
          pumpQueue(false);
        },
        (err) => {
          activeCount = Math.max(0, activeCount - 1);
          next.reject(err);
          pumpQueue(false);
        }
      );
  }
}

/**
 * Enqueue an async fetch/decode job with deduplication and priority promotion.
 */
export function enqueueAssetTask<T>(
  key: string,
  priority: AssetPriority,
  run: () => Promise<T>
): Promise<T> {
  const existing = inFlightByKey.get(key) as Promise<T> | undefined;
  if (existing) {
    deduplicatedHits += 1;
    const queued = queue.find((q) => q.key === key && !q.cancelled);
    if (queued && priority < queued.priority) {
      queued.priority = priority;
      if (priority < 4) pumpQueue(false);
    }
    return existing;
  }

  const p = new Promise<T>((resolve, reject) => {
    queue.push({
      key,
      priority,
      run,
      resolve: resolve as (v: unknown) => void,
      reject,
      cancelled: false,
    });
    pumpQueue(priority < 4);
  }).finally(() => {
    inFlightByKey.delete(key);
  });

  inFlightByKey.set(key, p);
  return p;
}

/**
 * Promote an already queued task to a higher priority tier (e.g. when user jumps to a car).
 */
export function bumpAssetPriority(key: string, priority: AssetPriority): void {
  const queued = queue.find((q) => q.key === key && !q.cancelled);
  if (queued && priority < queued.priority) {
    queued.priority = priority;
    pumpQueue(priority < 4);
  }
}

/**
 * Cancel pending (not-yet-started) background tasks cleanly on navigation change.
 */
export function cancelPendingByMinPriority(minPriority: AssetPriority): void {
  for (let i = queue.length - 1; i >= 0; i--) {
    const task = queue[i];
    if (task.priority >= minPriority) {
      task.cancelled = true;
      inFlightByKey.delete(task.key);
      task.reject(new DOMException('Cancelled lower-priority prefetch', 'AbortError'));
      queue.splice(i, 1);
    }
  }
}

export function getAssetQueueMetrics() {
  return {
    activeCount,
    queuedCount: queue.length,
    completedCount,
    deduplicatedHits,
  };
}

export function clearInFlightAssetTasks(): void {
  inFlightByKey.clear();
  queue.length = 0;
}
