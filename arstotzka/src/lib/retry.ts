/**
 * Retries a call that must not be lost until it succeeds: saving the end of the
 * experiment (#58), without which the export comes out partial although the participant
 * finished. It waits longer after each failure, then keeps to the last delay.
 */

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

export async function retryUntilDone<T>(
  attempt: () => Promise<T>,
  {
    delaysMs,
    wait = sleep,
    onFailure
  }: {
    /** Waits after the first, second... failure; the last one repeats from then on. */
    delaysMs: [number, ...number[]]
    wait?: (ms: number) => Promise<void>
    onFailure?: (err: unknown) => void
  }
): Promise<T> {
  for (let failures = 0; ; failures++) {
    try {
      return await attempt()
    } catch (err) {
      onFailure?.(err)
      await wait(delaysMs[Math.min(failures, delaysMs.length - 1)])
    }
  }
}
