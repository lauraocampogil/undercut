// Analyses run in the background so the scan screen can show each real step while it happens.
// One Node process (adapter-node): an in-memory map is enough. Jobs are forgotten after 15 minutes.
import { randomUUID } from 'node:crypto';
import { inWorkspace } from '#lib/server/context.ts';
import type { ScanEvent } from '#lib/server/reviewdb.ts';

export type Job = { id: string; owner: string; at: number; events: ScanEvent[]; done?: string; error?: string };
const jobs = new Map<string, Job>();
const TTL = 15 * 60_000;

function sweep() {
	for (const [id, j] of jobs) if (Date.now() - j.at > TTL) jobs.delete(id);
}

/** Start work in the background; `run` gets an emit function and returns the analysis id. */
export function startJob(owner: string, ws: string | null, run: (emit: (e: ScanEvent) => void) => Promise<string>): string {
	sweep();
	const job: Job = { id: randomUUID(), owner, at: Date.now(), events: [] };
	jobs.set(job.id, job);
	const emit = (e: ScanEvent) => void job.events.push(e);
	const work = async () => {
		try {
			job.done = await run(emit);
		} catch (e) {
			job.error = (e as Error).message || 'Something went wrong.';
		}
	};
	void (ws ? inWorkspace(ws, work) : work());
	return job.id;
}

export function readJob(id: string, owner: string): Job | null {
	const j = jobs.get(id);
	return j && j.owner === owner ? j : null;
}

/** Who may read a job: the same workspace and user that started it. */
export const ownerOf = (locals: App.Locals) => `${(locals as any).ws ?? 'local'}:${locals.user?.email ?? ''}`;
