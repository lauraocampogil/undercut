import { error, redirect } from '@sveltejs/kit';
import { markets, GENRES, adLibrary } from '#lib/server/markets.ts';
import { libraryByIos, zoneOf } from '#lib/server/markets-lib.ts';
import { langOf } from '#lib/app-i18n.ts';
import { within } from '#lib/server/within.ts';

// The short card of an app that has no case study: only public facts and the estimate. An app of the library opens its case study.
export const load = async ({ params, cookies, url }) => {
	const zone = zoneOf(cookies, url);
	const lang = langOf(cookies) as 'en' | 'fr' | 'es';
	const lib = await within(libraryByIos(), 1500, new Map<string, string>());
	const slug = lib.get(params.id);
	if (slug) redirect(303, `/app/p/${slug}`);
	const m = await within(markets(zone), 3000, null);
	if (!m) redirect(303, '/app/markets');
	const a = m.apps[params.id];
	if (!a) error(404, 'Not found');
	const n = m.niches.find((x) => x.key === a.niche);
	return {
		lang,
		app: { id: a.id, name: a.name, icon: a.icon, seller: a.seller, rank: a.rank, genre: GENRES[a.genre]?.[lang] ?? '', low: a.low, high: a.high, rating: a.rating, ratings: a.ratings, released: a.released, url: a.url, ads: adLibrary(a.name) },
		niche: n ? { key: n.key, name: n.name[lang] } : null
	};
};
