// Built-in scheduler for self-hosting (Docker / Coolify). On Vercel, vercel.json crons call /api/cron instead.
// Every hour: the idea of the day, this week's breakdown, the store breakdowns, and the idea email of each account.
import * as env from '$app/env/private';
import { dev } from '$app/environment';
import { allWorkspaces, loadWorkspace } from './store.ts';
import { inWorkspace } from './context.ts';
import { dbOn } from './db.ts';

let started = false;

// per account: the idea of the day by email (sent once a day, at noon Brussels time; live server only)
async function runFor(_base: string) {
	if (dev) return;
	await import('./idea-email.ts').then((m) => m.sendIdeaEmail()).catch((e) => console.warn('[idea email]', (e as Error).message));
}

/** Every 5 minutes: the timed emails (idea at 12:00, market on Mondays at 10:00, Brussels), so they leave on time. */
async function runEmails(base: string) {
	if (dev) return;
	const { sendMarketEmail } = await import('./marketing.ts');
	await sendMarketEmail().catch((e) => console.warn('[market email]', (e as Error).message));
	// the social posts (Instagram, TikTok, X through Postiz): market on Mondays 10:00, idea 12:00, new breakdown 18:00
	await import('./social.ts').then((m) => m.runSocial()).catch((e) => console.warn('[social]', (e as Error).message));
	// 20 founders to contact, every morning, in Laura's Notion (she sends the messages herself)
	await import('./outreach.ts').then((m) => m.runOutreach()).catch((e) => console.warn('[outreach]', (e as Error).message));
	if (!dbOn()) return runFor(base);
	for (const ws of await allWorkspaces()) {
		try {
			await loadWorkspace(ws, true);
			await inWorkspace(ws, () => runFor(base));
		} catch (e) {
			console.error('[emails]', ws, e);
		}
	}
}

/** Run the daily jobs now (scheduler tick and /api/cron). */
export async function runScheduled(base: string) {
	// the idea of the day: made by the first hourly run after midnight (UTC), so no visitor waits for it (1 cheap AI call a day)
	const { ideaOf } = await import('./idea-of-day.ts');
	await ideaOf().catch((e) => console.error('[scheduler] idea of the day', e));
	// this week's breakdown (one web-search research a week)
	const { weeklyEpisode } = await import('./episodes.ts');
	await weeklyEpisode().catch((e) => console.warn('[episode]', (e as Error).message));
	// the new breakdown by email, once, to members, free accounts that said yes and the waitlist
	// (only on the live server: a local copy never emails real people; the admin page sends a test instead)
	const { sendBreakdownEmail } = await import('./marketing.ts');
	if (!dev) await sendBreakdownEmail().catch((e) => console.warn('[breakdown email]', (e as Error).message));
	// the markets (Apple's Top Grossing charts, priced and grouped into niches): once a day, today's ranks are kept
	const { marketsDaily } = await import('./markets.ts');
	await marketsDaily().catch((e) => console.warn('[markets]', (e as Error).message));
	// the blog's weekly App Store report: saved every Monday, from the fresh markets
	await import('./blog.ts').then((m) => m.saveWeek()).catch((e) => console.warn('[blog]', (e as Error).message));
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
	let busy = false;
	setInterval(() => {
		if (busy) return;
		busy = true;
		runEmails(base).catch((e) => console.error('[emails]', e)).finally(() => (busy = false));
	}, 5 * 60_000).unref?.();
}
