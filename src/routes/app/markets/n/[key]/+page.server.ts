import { error, redirect } from '@sveltejs/kit';
import { markets, GENRES } from '#lib/server/markets.ts';
import { libraryByIos, zoneOf } from '#lib/server/markets-lib.ts';
import { langOf } from '#lib/app-i18n.ts';
import { within } from '#lib/server/within.ts';

// One niche: what it makes, its label and why, its top 5 and the rest; and an idea to build in it.
export const load = async ({ params, cookies, url }) => {
	const zone = zoneOf(cookies, url);
	const lang = langOf(cookies) as 'en' | 'fr' | 'es';
	const [m, lib] = await Promise.all([within(markets(zone), 3000, null), within(libraryByIos(), 1500, new Map<string, string>())]);
	if (!m) redirect(303, '/app/markets');
	const n = m.niches.find((x) => x.key === params.key);
	if (!n) error(404, 'Not found');
	const apps = n.apps.map((id) => m.apps[id]).filter(Boolean).map((a) => ({ id: a.id, name: a.name, icon: a.icon, seller: a.seller, rank: a.rank, low: a.low, high: a.high, rating: a.rating, ratings: a.ratings, slug: lib.get(a.id) ?? null }));
	return {
		lang,
		niche: { key: n.key, name: n.name[lang], nameEn: n.name.en, genre: GENRES[n.genre]?.[lang] ?? '', low: n.low, high: n.high, count: n.count, topShare: n.topShare, median: n.median, label: n.label, why: n.why },
		apps
	};
};
