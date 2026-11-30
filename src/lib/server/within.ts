/** Wait for slow work (AI, other servers) only up to `ms`: after that the page gets `fallback` at once, and the work
 *  keeps going in the background (it caches its result, so the next visit has it). A page never waits on it. */
export function within<T>(work: Promise<T>, ms: number, fallback: T): Promise<T> {
	const safe = work.catch(() => fallback);
	return Promise.race([safe, new Promise<T>((r) => setTimeout(() => r(fallback), ms))]);
}
