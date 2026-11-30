// Built-in scheduler for self-hosting (Docker / Coolify). On Vercel, vercel.json crons call /api/cron instead.
// Every hour: the idea of the day, this week's breakdown, the store breakdowns, and the idea email of each account.
import * as env from '$app/env/private';
import { allWorkspaces, loadWorkspace } from './store.ts';
import { inWorkspace } from './context.ts';
import { dbOn } from './db.ts';

let started = false;

// per account, every hour: the idea of the day by email (sent once a day, in the morning)
async function runFor(_base: string) {
	await import('./idea-email.ts').then((m) => m.sendIdeaEmail()).catch((e) => console.warn('[idea email]', (e as Error).message));
}

/** Run the daily jobs now (scheduler tick and /api/cron). */
export async function runScheduled(base: string) {
	// the idea of the day: made by the first hourly run after midnight (UTC), so no visitor waits for it (1 cheap AI call a day)
	const { ideaOf } = await import('./idea-of-day.ts');
	await ideaOf().catch((e) => console.error('[scheduler] idea of the day', e));
	// this week's breakdown (one web-search research a week)
	const { weeklyEpisode } = await import('./episodes.ts');
	await weeklyEpisode().catch((e) => console.warn('[episode]', (e as Error).message));
	// store breakdowns older than a week are made again (public pages only, no AI)
	const { breakdownAll } = await import('./public.ts');
	await breakdownAll().catch((e) => console.error('[scheduler] breakdowns', e));
	if (!dbOn()) return runFor(base);
	for (const ws of await allWorkspaces()) {
		try {
			await loadWorkspace(ws, true);
			await inWorkspace(ws, () => runFor(base));
		} catch (e) {
			console.error('[scheduler]', ws, e);
		}
	}
}

export function startScheduler(origin: string) {
	if (started || env.SCHEDULER === 'off' || process.env.VERCEL) return;
	started = true;
	const base = env.PUBLIC_BASE_URL || origin;
	const tick = () => runScheduled(base).catch((e) => console.error('[scheduler]', e));
	setTimeout(tick, 30_000);
	setInterval(tick, 60 * 60_000).unref?.();
}
