// A queue that runs at most `limit` async tasks at once. The API client sends every request through one shared
// queue, so a landmark's 1 + Q + N calls never flood the server. A task aborted while it waits is dropped, never
// started. Spec §5.4; t:1300.

export interface TaskQueue {
  /** Runs `task` when a slot is free. Rejects with the signal's reason if aborted before it starts. */
  run<T>(task: () => Promise<T>, signal?: AbortSignal): Promise<T>;
}

export function createTaskQueue(limit: number): TaskQueue {
  let running = 0;
  const waiting: (() => void)[] = [];

  function startNext(): void {
    if (running >= limit) return;
    waiting.shift()?.();
  }

  return {
    run<T>(task: () => Promise<T>, signal?: AbortSignal): Promise<T> {
      return new Promise<T>((resolve, reject) => {
        if (signal?.aborted) {
          reject(abortReason(signal));
          return;
        }

        const start = (): void => {
          signal?.removeEventListener('abort', dropWhileWaiting);
          running += 1;
          task()
            .then(resolve, reject)
            .finally(() => {
              running -= 1;
              startNext();
            });
        };

        function dropWhileWaiting(): void {
          const index = waiting.indexOf(start);
          if (index >= 0) waiting.splice(index, 1);
          if (signal) reject(abortReason(signal));
        }

        signal?.addEventListener('abort', dropWhileWaiting, { once: true });
        waiting.push(start);
        startNext();
      });
    },
  };
}

/** The signal's reason as an Error, so callers always reject with one. */
function abortReason(signal: AbortSignal): Error {
  return signal.reason instanceof Error ? signal.reason : new DOMException('Aborted', 'AbortError');
}
