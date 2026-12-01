import { dev } from '$app/environment';
import { markets, marketsJob, buildMarkets, GENRES, REGIONS } from '#lib/server/markets.ts';
import { libraryByIos, zoneOf, zoneNames } from '#lib/server/markets-lib.ts';
import { langOf } from '#lib/app-i18n.ts';
import { within } from '#lib/server/within.ts';

// The Markets tab: rising apps, the map of categories and the niches. Made once a day; the page never waits for it.
export const load = async ({ cookies, url }) => {
	if (dev && url.searchParams.has('rebuild')) void buildMarkets(); // local only: make today's markets again
	const lang = langOf(cookies) as 'en' | 'fr' | 'es';
	const zone = zoneOf(cookies, url);
	const zones = zoneNames(lang);
	const [m, lib] = await Promise.all([within(markets(zone), 3000, null), within(libraryByIos(), 1500, new Map<string, string>())]);
	if (!m) return { lang, zone, zones, pending: true as const, job: marketsJob() };
	const app = (id: string) => {
		const a = m.apps[id];
		return a ? { id, name: a.name, icon: a.icon, rank: a.rank, genre: GENRES[a.genre]?.[lang] ?? '', low: a.low, high: a.high, slug: lib.get(id) ?? null } : null;
	};
	const dayMs = Date.parse(m.firstDay);
	const at = (n: number) => new Date(dayMs + n * 864e5).toLocaleDateString(lang, { day: 'numeric', month: 'long' });
	return {
		lang,
		zone,
		zones,
		countries: (m.countries ?? REGIONS[zone].countries).map((cc) => new Intl.DisplayNames([lang], { type: 'region' }).of(cc.toUpperCase()) ?? cc),
		spanDays: m.spanDays ?? {},
		pending: false as const,
		updated: new Date(m.at).toLocaleDateString(lang, { day: 'numeric', month: 'long' }),
		risingOn: at(7),
		mapOn: at(14),
		on: { '7': at(7), '14': at(14), '30': at(30) } as Record<string, string>,
		movers: m.movers ? m.movers.map((x) => ({ ...x, app: app(x.id) })).filter((x) => x.app) : null,
		moverSpan: m.moverSpan,
		young: (m.young ?? []).map((id) => ({ id, released: m.apps[id]?.released ?? '', app: app(id) })).filter((x) => x.app),
		mapSpan: m.mapSpan,
		cats: m.cats.map((c) => ({
			...c,
			name: GENRES[c.genre]?.[lang] ?? c.genre,
			// its leaders, shown inside its block on the map
			top: Object.values(m.apps).filter((a) => a.genre === c.genre).sort((x, y) => x.rank - y.rank).slice(0, 10).map((a) => ({ id: a.id, name: a.name, icon: a.icon, slug: lib.get(a.id) ?? null }))
		})),
		// one app alone is not a niche
		niches: m.niches.filter((n) => n.count >= 2).map((n) => ({ key: n.key, genre: n.genre, name: n.name[lang], low: n.low, high: n.high, count: n.count, topShare: n.topShare, median: n.median, label: n.label, why: n.why, icons: n.apps.slice(0, 3).map((id) => m.apps[id]?.icon ?? '').filter(Boolean) }))
	};
};
