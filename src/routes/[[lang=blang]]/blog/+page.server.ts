import { articles, niches, saveWeek, week, weekDays } from '#lib/server/blog.ts';
import type { BLang } from '#lib/blog-i18n.ts';

// The blog: breakdowns (every 3 days), the App Store each week, and a guide per niche. Public, in EN (/blog), FR, ES.
export const load = async ({ locals, params, setHeaders }) => {
	const lang = (params.lang ?? 'en') as BLang;
	setHeaders({ 'cache-control': 'public, max-age=600' });
	let days = await weekDays();
	if (!days.length && (await saveWeek().catch(() => null))) days = await weekDays(); // the very first visit: never an empty blog
	const weeks = (await Promise.all(days.slice(0, 12).map(week))).filter((w) => w !== null).map((w) => ({ day: w!.day, top: w!.rising[0]?.name ?? null, cat: w!.cats[0]?.genre[lang] ?? null }));
	const n = await niches(lang);
	return { lang, signedIn: Boolean(locals.user), posts: await articles(lang), weeks, niches: n.list.map((x) => ({ slug: x.slug, name: x.name, genre: x.genre, low: x.low, high: x.high, count: x.count, beatable: x.label === 'beatable' })) };
};
