// Small apps for the database: what indie founders can learn from (a few hundred to ~100k ratings, not Canva or Spotify).
// Niche by niche, the most rated app that is still small and not in the database yet is analysed and added.
// Each one costs one analysis (AI): run it in small batches.
import { analyze, resolveFrom } from './reviewdb.ts';
import { indexAnalysis, listProducts, productSlug } from './public.ts';
import { searchMarket } from './appstore.ts';

export const NICHES = [
	'habit tracker', 'journaling app', 'budget app', 'expense tracker', 'meal planner', 'calorie counter', 'intermittent fasting', 'home workout',
	'running coach', 'soccer training', 'yoga app', 'meditation timer', 'sleep sounds', 'pomodoro timer', 'focus app', 'study planner',
	'flashcards', 'language exchange', 'plant care', 'dog training', 'baby tracker', 'period tracker', 'sobriety tracker', 'gratitude journal',
	'recipe organizer', 'grocery list', 'invoice maker', 'time tracking', 'freelance crm', 'habit coach', 'couples app', 'mood tracker',
	'water reminder', 'posture app', 'screen time', 'bird identification', 'plant identifier', 'workout log', 'chess puzzles', 'piano learning'
];
export const SMALL = { min: 300, max: 100_000 }; // ratings on the US App Store

export const smallJob = { running: false, done: 0, added: [] as string[], skipped: 0, errors: [] as string[] };

/** Analyse up to `n` new small apps, one niche after another. */
export async function seedSmall(n = 10) {
	if (smallJob.running) return smallJob;
	Object.assign(smallJob, { running: true, done: 0, added: [], skipped: 0, errors: [] });
	void (async () => {
		const known = new Set((await listProducts()).map((r) => r.slug));
		for (const niche of NICHES) {
			if (smallJob.added.length >= n) break;
			try {
				const hits = await searchMarket(niche, 'us');
				const pick = hits.find((h: { count: number; name: string }) => h.count >= SMALL.min && h.count <= SMALL.max);
				if (!pick) {
					smallJob.skipped++;
					continue;
				}
				const app = await resolveFrom({ iosId: pick.id });
				if (!app || known.has(productSlug(app))) {
					smallJob.skipped++;
					continue;
				}
				const a = await analyze(app.name, app);
				await indexAnalysis(a);
				known.add(productSlug(app));
				smallJob.added.push(`${app.name} (${niche}, ${pick.count} ratings)`);
			} catch (e) {
				smallJob.errors.push(`${niche}: ${(e as Error).message.slice(0, 80)}`);
			}
			smallJob.done++;
		}
		smallJob.running = false;
	})();
	return smallJob;
}
