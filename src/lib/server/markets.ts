// Markets: where the money is on the App Store right now (an AppMonkey-style map, made from public data only).
// Every day, per zone (North America, Europe, Asia, Latin America, Oceania): Apple's Top Grossing chart of each app category in its countries (top 100, public RSS, no key), the store facts of
// each app (lookup API), a revenue range per app ("Estimación Undercut", the model below) and its niche
// (grouped by a small AI model, once per app). The day's ranks are kept, so "rising this week" and the market map's
// 30-day change fill in by themselves as the days go by.
import * as env from '$app/env/private';
import { messages, textOf } from './claude-api.ts';
import { readMeta, writeMeta } from './public.ts';

type L3 = { en: string; es: string; fr: string };
// the app categories of the App Store (games left out: Undercut is about apps, SaaS and sites)
export const GENRES: Record<string, L3> = {
	'6013': { en: 'Health & Fitness', es: 'Salud y forma física', fr: 'Santé et forme' },
	'6012': { en: 'Lifestyle', es: 'Estilo de vida', fr: 'Style de vie' },
	'6007': { en: 'Productivity', es: 'Productividad', fr: 'Productivité' },
	'6017': { en: 'Education', es: 'Educación', fr: 'Éducation' },
	'6008': { en: 'Photo & Video', es: 'Foto y vídeo', fr: 'Photo et vidéo' },
	'6002': { en: 'Utilities', es: 'Utilidades', fr: 'Utilitaires' },
	'6016': { en: 'Entertainment', es: 'Entretenimiento', fr: 'Divertissement' },
	'6005': { en: 'Social Networking', es: 'Redes sociales', fr: 'Réseaux sociaux' },
	'6015': { en: 'Finance', es: 'Finanzas', fr: 'Finance' },
	'6000': { en: 'Business', es: 'Negocios', fr: 'Économie et entreprise' },
	'6011': { en: 'Music', es: 'Música', fr: 'Musique' },
	'6018': { en: 'Books', es: 'Libros', fr: 'Livres' },
	'6006': { en: 'Reference', es: 'Consulta', fr: 'Référence' },
	'6020': { en: 'Medical', es: 'Medicina', fr: 'Médecine' },
	'6023': { en: 'Food & Drink', es: 'Comida y bebida', fr: 'Cuisine et boissons' },
	'6003': { en: 'Travel', es: 'Viajes', fr: 'Voyages' },
	'6004': { en: 'Sports', es: 'Deportes', fr: 'Sports' },
	'6024': { en: 'Shopping', es: 'Compras', fr: 'Shopping' },
	'6027': { en: 'Graphics & Design', es: 'Gráficos y diseño', fr: 'Graphisme et design' },
	'6009': { en: 'News', es: 'Noticias', fr: 'Actualités' },
	'6010': { en: 'Navigation', es: 'Navegación', fr: 'Navigation' },
	'6001': { en: 'Weather', es: 'Tiempo', fr: 'Météo' },
	'6026': { en: 'Developer Tools', es: 'Herramientas de desarrollo', fr: 'Outils de développement' }
};

export type MApp = { id: string; name: string; icon: string; seller: string; genre: string; rank: number; niche: string; low: number; high: number; giant: boolean; rating: number | null; ratings: number | null; released: string | null; url: string };
export type Label = 'beatable' | 'dominated' | 'crowded' | 'open' | null;
export type Niche = { key: string; genre: string; name: L3; low: number; high: number; mid: number; count: number; topShare: number; median: number; label: Label; why: { rating?: number; year?: number; share?: number; count?: number } | null; apps: string[] };
export type Cat = { genre: string; low: number; high: number; mid: number; count: number; change: number | null; changes?: Record<string, number | null> };
export type Mover = { id: string; from: number | null; to: number };
export type Markets = { at: string; day: string; firstDay: string; apps: Record<string, MApp>; niches: Niche[]; cats: Cat[]; movers: Mover[] | null; moverSpan: number | null; young?: string[]; mapSpan: number | null; spanDays?: Record<string, number | null>; region?: string; countries?: string[] };

type NicheBook = Record<string, { labels: Record<string, L3>; apps: Record<string, string> }>;
type Day = Record<string, string[]>; // genre → app ids in rank order

const G = globalThis as unknown as { __ucMk?: { running: boolean; done: number; total: number } | null; __ucMkJob?: Promise<void> | null };
export const marketsJob = () => ({ ...(G.__ucMk ?? { running: false, done: 0, total: 0 }), error: ((G as any).__ucMkErr as string | undefined) ?? null });

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (day: string, n: number) => new Date(Date.parse(day) - n * 864e5).toISOString().slice(0, 10);
const UA = { 'user-agent': 'Mozilla/5.0 (Undercut markets)' };
const getJson = (url: string) => fetch(url, { signal: AbortSignal.timeout(15000), headers: UA }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Apple answered ${r.status}`))));
const mid = (a: { low: number; high: number; giant?: boolean }) => (a.giant || !Number.isFinite(a.high) || a.high < 0 ? a.low : Math.sqrt(a.low * a.high));

// The revenue model ("Estimación Undercut", explained on the page). Store charts follow a power law: an app ranked r
// makes about (r/100)^-0.95 times what #100 makes. The overall US Top Grossing chart (every category) is the common
// yardstick: #100 overall ≈ $1M a month. Each category's own chart is placed on it with the apps that appear in both,
// so a category whose apps rank high overall (Entertainment, Photo & Video) is bigger than one that never gets there
// (Weather, Reference): those are put below #100 overall. A range of ×0.6–1.6 around the middle figure.
const B = 0.95;
const TOP100 = 1_000_000;
const overall = (r: number) => TOP100 * Math.pow(r / 100, -B);
function scaleOf(cat: string[], all: string[]): number | null {
	const pts = cat.map((id, i) => ({ k: i + 1, r: all.indexOf(id) + 1 })).filter((x) => x.r > 0).map((x) => overall(x.r) * Math.pow(x.k, B)).sort((a, b) => a - b);
	return pts.length ? pts[Math.floor(pts.length / 2)] : null; // not one app in the overall top 100
}
/** Categories with no app in the overall top 100: sized from how many ratings their 10 leaders have, with the line
 *  that links ratings and size in the categories we could place; always below #100 overall. */
function fillScales(scales: Record<string, number | null>, ratings: Record<string, number>) {
	const known = Object.keys(scales).filter((g) => scales[g] && ratings[g] > 0).map((g) => ({ x: Math.log(ratings[g]), y: Math.log(scales[g]!) }));
	const n = known.length;
	const mx = known.reduce((s, p) => s + p.x, 0) / (n || 1);
	const my = known.reduce((s, p) => s + p.y, 0) / (n || 1);
	const slope = n >= 3 ? known.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / Math.max(1e-9, known.reduce((s, p) => s + (p.x - mx) ** 2, 0)) : 0;
	const out: Record<string, number> = {};
	const guess: Record<string, number> = {};
	for (const g of Object.keys(scales)) if (!scales[g]) guess[g] = ratings[g] > 0 && n >= 3 ? Math.exp(my + Math.max(0.3, Math.min(1, slope)) * (Math.log(ratings[g]) - mx)) : TOP100 * 0.3;
	// they all stay below #100 overall: if the line puts the biggest above it, every guess is scaled down together (the order is kept)
	const fit = Math.min(1, (TOP100 * 0.9) / Math.max(1, ...Object.values(guess)));
	for (const g of Object.keys(scales)) out[g] = scales[g] ?? Math.max(TOP100 * 0.02, guess[g] * fit);
	return out;
}
const median = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : 0);
const catTotal = (scale: number, n: number) => Array.from({ length: n }, (_, i) => scale * Math.pow(i + 1, -B)).reduce((s, x) => s + x, 0);

// The zones of the map. Each one adds up the Top Grossing charts of its countries. A country's money is set by how much
// people spend on iOS apps there compared with the US: iOS digital goods in 2025 as reported by Apple (US $62B, UK
// $6.7B, Germany $4.4B, France $2.5B, Italy $1.3B, Spain $0.9B, Japan $15B, Australia & New Zealand $3.5B, Brazil
// $1.4B). Only countries with such a figure are counted.
type Region = 'na' | 'eu' | 'asia' | 'latam' | 'oce';
export const REGIONS: Record<Region, { name: L3; countries: string[] }> = {
	na: { name: { en: 'North America', es: 'Norteamérica', fr: 'Amérique du Nord' }, countries: ['us'] },
	eu: { name: { en: 'Europe', es: 'Europa', fr: 'Europe' }, countries: ['gb', 'de', 'fr', 'it', 'es'] },
	asia: { name: { en: 'Asia', es: 'Asia', fr: 'Asie' }, countries: ['jp'] },
	latam: { name: { en: 'Latin America', es: 'Latinoamérica', fr: 'Amérique latine' }, countries: ['br'] },
	oce: { name: { en: 'Oceania', es: 'Oceanía', fr: 'Océanie' }, countries: ['au'] }
};
export const isRegion = (r: string | null | undefined): r is Region => Boolean(r && r in REGIONS);
const SPEND: Record<string, number> = { us: 62, gb: 6.7, de: 4.4, fr: 2.5, it: 1.3, es: 0.9, jp: 15, au: 3.5, br: 1.4 };
const COUNTRIES = Object.values(REGIONS).flatMap((r) => r.countries);
const docKey = (r: Region) => (r === 'na' ? 'markets' : `markets-${r}`);
const dayKey = (cc: string, day: string) => (cc === 'us' ? `mk-day-${day}` : `mk-day-${cc}-${day}`);
const daysKey = (cc: string) => (cc === 'us' ? 'mk-days' : `mk-days-${cc}`);

const docs = () => ((G as any).__ucMkDocs ??= new Map<string, { at: number; v: Markets }>()) as Map<string, { at: number; v: Markets }>;
const reads = () => ((G as any).__ucMkReads ??= new Map<string, Promise<Markets | null>>()) as Map<string, Promise<Markets | null>>;

/** The markets document of a zone (made once a day). Null while the first one is being made. */
export async function markets(region: Region = 'na'): Promise<Markets | null> {
	// the document is big: kept in memory 10 minutes, then read again behind (the page answers with the old one meanwhile)
	const c = docs().get(region);
	if (!c || Date.now() - c.at > 10 * 60_000) {
		if (!reads().has(region))
			reads().set(
				region,
				readMeta<Markets | null>(docKey(region), null)
					.catch(() => null)
					.then((v) => {
						if (v) docs().set(region, { at: Date.now(), v });
						return v;
					})
					.finally(() => reads().delete(region))
			);
		if (!c) await reads().get(region);
	}
	const m = docs().get(region)?.v ?? null;
	if (!m || m.day !== today()) void buildMarkets();
	return m;
}

/** Hourly from the scheduler: makes today's markets once (a few cents of AI only for apps never seen before). */
export async function marketsDaily() {
	const m = await readMeta<Markets | null>(docKey('eu'), null).catch(() => null);
	if (!m || m.day !== today()) await buildMarkets();
}

export function buildMarkets(): Promise<void> {
	G.__ucMkJob ??= build()
		.catch((e) => {
			console.warn('[markets]', (e as Error).message);
			(G as any).__ucMkErr = `${(e as Error).message} ${(e as Error).stack?.split('\n')[1] ?? ''}`;
		})
		.finally(() => {
			G.__ucMkJob = null;
			G.__ucMk = null;
		});
	return G.__ucMkJob;
}

type Entry = { id: string; rank: number; name: string; icon: string; seller: string; released: string | null; summary: string; url: string };
type Country = { cc: string; all: string[]; ranks: Day; lists: Record<string, Entry[]>; scales: Record<string, number> };

const entryOf = (e: any, i: number): Entry => ({ id: String(e.id?.attributes?.['im:id'] ?? ''), rank: i + 1, name: String(e['im:name']?.label ?? ''), icon: String(e['im:image']?.at(-1)?.label ?? ''), seller: String(e['im:artist']?.label ?? ''), released: String(e['im:releaseDate']?.label ?? '').slice(0, 10) || null, summary: String(e.summary?.label ?? '').replace(/\s+/g, ' ').slice(0, 160), url: String(e.link?.attributes?.href ?? e.id?.label ?? '') });

/** One country's charts: the overall chart and each category's top 100. */
async function chartsOf(cc: string): Promise<Omit<Country, 'scales'>> {
	const allFeed = await getJson(`https://itunes.apple.com/${cc}/rss/topgrossingapplications/limit=200/json`).catch(() => null);
	const all: string[] = (allFeed?.feed?.entry ?? []).map((e: any) => String(e.id?.attributes?.['im:id'] ?? '')).filter(Boolean);
	const ranks: Day = {};
	const lists: Record<string, Entry[]> = {};
	const genres = Object.keys(GENRES);
	for (let k = 0; k < genres.length; k += 4) {
		await Promise.all(
			genres.slice(k, k + 4).map(async (g) => {
				const feed = await getJson(`https://itunes.apple.com/${cc}/rss/topgrossingapplications/limit=200/genre=${g}/json`).catch(() => null);
				const list = ((feed?.feed?.entry ?? []) as any[]).map(entryOf).filter((a) => a.id);
				if (list.length) [lists[g], ranks[g]] = [list, list.map((a) => a.id)];
				G.__ucMk!.done++;
			})
		);
	}
	return { cc, all, ranks, lists };
}

async function build() {
	const genres = Object.keys(GENRES);
	G.__ucMk = { running: true, done: 0, total: genres.length * COUNTRIES.length };
	const day = today();
	const book = await readMeta<NicheBook>('mk-niches', {});

	// 1. every country's charts, then the store facts of the US apps (ratings: one lookup per 150 apps)
	const raw: Omit<Country, 'scales'>[] = [];
	for (const cc of COUNTRIES) raw.push(await chartsOf(cc));
	const us = raw.find((c) => c.cc === 'us')!;
	if (us.all.length < 50 || Object.keys(us.lists).length < 15) throw new Error('the charts did not answer'); // keep yesterday's documents
	const facts = new Map<string, any>();
	const usIds = [...new Set(Object.values(us.lists).flat().map((a) => a.id))];
	for (let j = 0; j < usIds.length; j += 150) {
		const r = await getJson(`https://itunes.apple.com/lookup?country=us&id=${usIds.slice(j, j + 150).join(',')}`).catch(() => null);
		for (const x of r?.results ?? []) facts.set(String(x.trackId), x);
	}

	// 2. the niche of each app never seen before (grouped by the AI once, whatever the country)
	for (let k = 0; k < genres.length; k += 3) {
		await Promise.all(
			genres.slice(k, k + 3).map(async (g) => {
				const nb = (book[g] ??= { labels: {}, apps: {} });
				const seen = new Set<string>();
				const fresh = raw.flatMap((c) => c.lists[g] ?? []).filter((a) => !nb.apps[a.id] && !seen.has(a.id) && seen.add(a.id));
				if (fresh.length) await classify(g, fresh, nb).catch((e) => console.warn('[markets] niches', g, (e as Error).message));
			})
		);
	}
	await writeMeta('mk-niches', book);

	// 3. each country's money per category: the US as before; the others placed on their own overall chart and sized
	// to their market (a category never in a country's overall top 100 takes the US size, scaled to that market)
	const lead: Record<string, number> = Object.fromEntries(Object.keys(us.lists).map((g) => [g, median(us.ranks[g].slice(0, 10).map((id) => Number(facts.get(id)?.userRatingCount ?? 0)).filter((x) => x > 0))]));
	const usScales = fillScales(Object.fromEntries(Object.keys(us.lists).map((g) => [g, scaleOf(us.ranks[g], us.all)])), lead);
	const countries: Country[] = raw.map((c) => {
		const f = (SPEND[c.cc] ?? 0) / SPEND.us;
		const scales: Record<string, number> = {};
		for (const g of Object.keys(c.lists)) scales[g] = c.cc === 'us' ? usScales[g] : ((c.all.length ? scaleOf(c.ranks[g], c.all) : null) ?? (usScales[g] ?? TOP100 * 0.3)) * f;
		return { ...c, scales };
	});

	// 4. today's ranks are kept, per country
	const history: Record<string, string[]> = {};
	for (const c of countries) {
		if (!Object.keys(c.ranks).length) continue;
		await writeMeta(dayKey(c.cc, day), { ...c.ranks, all: c.all });
		history[c.cc] = [...new Set([...(await readMeta<string[]>(daysKey(c.cc), [])), day])].sort().slice(-60);
		await writeMeta(daysKey(c.cc), history[c.cc]);
	}
	const pickDay = (cc: string, min: number, max: number) => (history[cc] ?? []).filter((d) => d < day).map((d) => ({ d, n: Math.round((Date.parse(day) - Date.parse(d)) / 864e5) })).filter((x) => x.n >= min && x.n <= max).sort((a, b) => Math.abs(a.n - max) - Math.abs(b.n - max))[0] ?? null;
	const usScaleNow = (c: Country, g: string, old: Day) => (c.cc === 'us' ? scaleOf(old[g], old.all ?? []) : ((old.all?.length ? scaleOf(old[g], old.all) : null) ?? usScales[g] ?? TOP100 * 0.3) * ((SPEND[c.cc] ?? 0) / SPEND.us));

	for (const region of Object.keys(REGIONS) as Region[]) {
		const cs = countries.filter((c) => REGIONS[region].countries.includes(c.cc) && Object.keys(c.lists).length);
		if (!cs.length) continue;
		const main = cs[0];
		// 5. each app's money in the zone = what it makes in each of the zone's countries
		const money = new Map<string, { m: number; e: Entry; g: string; best: number }>();
		for (const c of cs)
			for (const [g, list] of Object.entries(c.lists))
				for (const e of list) {
					const v = c.scales[g] * Math.pow(e.rank, -B);
					const x = money.get(e.id);
					if (x) [x.m, x.best] = [x.m + v, Math.min(x.best, e.rank)];
					else money.set(e.id, { m: v, e, g, best: e.rank });
				}
		const apps: Record<string, MApp> = {};
		for (const g of genres) {
			const inG = [...money.values()].filter((x) => x.g === g).sort((a, b) => b.m - a.m);
			inG.forEach((x, i) => {
				const f = facts.get(x.e.id);
				const nk = book[g]?.apps[x.e.id];
				apps[x.e.id] = { id: x.e.id, name: x.e.name, icon: f?.artworkUrl100 ?? x.e.icon, seller: x.e.seller, genre: g, rank: i + 1, niche: nk ? `${g}-${nk}` : `${g}-other`, low: Math.round(x.m * 0.6), high: Math.round(x.m * 1.6), giant: false, rating: f?.averageUserRating ? Math.round(f.averageUserRating * 10) / 10 : null, ratings: f ? Number(f.userRatingCount ?? 0) : null, released: /^\d{4}-\d{2}-\d{2}/.test(String(f?.releaseDate ?? x.e.released ?? '')) ? String(f?.releaseDate ?? x.e.released).slice(0, 10) : null, url: f?.trackViewUrl ?? x.e.url };
			});
		}

		// 6. rising apps: the biggest climbs in the category charts of every country of the zone, since the closest
		// earlier day (up to a week); an app that climbs in several countries counts once, with its biggest climb
		const best = new Map<string, Mover & { gain: number }>();
		let moverSpan: number | null = null;
		for (const c of cs) {
			const wk = pickDay(c.cc, 1, 8);
			if (!wk) continue;
			const old = await readMeta<Day>(dayKey(c.cc, wk.d), {});
			if (!Object.keys(old).length) continue;
			moverSpan = Math.max(moverSpan ?? 0, wk.n);
			for (const [g, list] of Object.entries(c.lists))
				for (const e of list) {
					const from = old[g]?.includes(e.id) ? old[g].indexOf(e.id) + 1 : null;
					if (!apps[e.id] || !(from === null ? e.rank <= 50 : from - e.rank >= (wk.n >= 4 ? 5 : 3))) continue;
					const gain = (c.scales[g] ?? 0) * (Math.pow(e.rank, -B) - Math.pow(from ?? 101, -B));
					const x = best.get(e.id);
					if (!x || gain > x.gain) best.set(e.id, { id: e.id, from, to: e.rank, gain });
				}
		}
		const movers: Mover[] | null = moverSpan === null ? null : [...best.values()].sort((a, b) => b.gain - a.gain).slice(0, 12).map(({ id, from, to }) => ({ id, from, to }));
		const week = moverSpan === null ? null : { n: moverSpan };

		// 7. the map's change over 1 / 7 / 14 / 30 days (only countries we have both days for), plus the longest we have
		const spanDays: Record<string, number | null> = {};
		const olds: Record<string, Record<string, Day | null>> = {};
		for (const [k, lo, hi] of [['1', 1, 2], ['7', 6, 9], ['14', 12, 17], ['30', 26, 35], ['max', 1, 60]] as const) {
			olds[k] = {};
			let n: number | null = null;
			for (const c of cs) {
				const pd = k === 'max' ? ((history[c.cc] ?? []).filter((d) => d < day)[0] ? { d: history[c.cc][0], n: Math.round((Date.parse(day) - Date.parse(history[c.cc][0])) / 864e5) } : null) : pickDay(c.cc, lo, hi);
				olds[k][c.cc] = pd ? await readMeta<Day>(dayKey(c.cc, pd.d), {}) : null;
				if (pd) n = Math.max(n ?? 0, pd.n);
			}
			spanDays[k] = n;
		}
		const changeOf = (g: string, k: string) => {
			let now = 0, was = 0;
			for (const c of cs) {
				const old = olds[k][c.cc];
				if (!old?.[g]?.length || !c.ranks[g]) continue;
				const s0 = usScaleNow(c, g, old);
				if (!s0) continue;
				now += catTotal(c.scales[g], c.ranks[g].length);
				was += catTotal(s0, old[g].length);
			}
			return was ? Math.round(((now - was) / was) * 1000) / 10 : null;
		};

		// 8. niches and categories
		const byNiche = new Map<string, MApp[]>();
		for (const a of Object.values(apps)) byNiche.set(a.niche, [...(byNiche.get(a.niche) ?? []), a]);
		const niches: Niche[] = [];
		for (const [key, list] of byNiche) {
			const g = list[0].genre;
			const slug = key.slice(g.length + 1);
			if (slug === 'other') continue;
			list.sort((x, y) => x.rank - y.rank);
			const mids = list.map((a) => mid(a)).sort((x, y) => x - y);
			const total = mids.reduce((s, n) => s + n, 0);
			const leader = list[0];
			const topShare = total ? mid(leader) / total : 1;
			const year = leader.released ? Number(leader.released.slice(0, 4)) : null;
			// the label, with its reason shown to the reader
			let label: Label = null;
			let why: Niche['why'] = null;
			if (leader.rating !== null && leader.rating < 4.3) [label, why] = ['beatable', { rating: leader.rating }];
			else if (year && year >= new Date().getFullYear() - 2) [label, why] = ['beatable', { year }];
			else if (list.length >= 2 && topShare >= 0.6) [label, why] = ['dominated', { share: Math.round(topShare * 100) }];
			else if (list.length >= 15) [label, why] = ['crowded', { count: list.length }];
			else if (list.length <= 3) [label, why] = ['open', { count: list.length }];
			niches.push({ key, genre: g, name: book[g]?.labels[slug] ?? { en: slug, es: slug, fr: slug }, low: list.reduce((s, a) => s + a.low, 0), high: list.reduce((s, a) => s + a.high, 0), mid: total, count: list.length, topShare: Math.round(topShare * 100) / 100, median: mids[Math.floor(mids.length / 2)], label, why, apps: list.map((a) => a.id) });
		}
		niches.sort((a, b) => b.mid - a.mid);
		const cats: Cat[] = genres
			.filter((g) => cs.some((c) => c.ranks[g]?.length))
			.map((g) => {
				const list = Object.values(apps).filter((a) => a.genre === g);
				const changes = Object.fromEntries(['1', '7', '14', '30', 'max'].map((k) => [k, changeOf(g, k)]));
				return { genre: g, low: list.reduce((s, a) => s + a.low, 0), high: list.reduce((s, a) => s + a.high, 0), mid: list.reduce((s, a) => s + mid(a), 0), count: list.length, change: changes['30'] ?? changes.max ?? null, changes };
			})
			.sort((a, b) => b.mid - a.mid);

		// always there: apps out for less than a year that are already in the top 30 of their category (they rose fast)
		const yearAgo = daysAgo(day, 365);
		const young = Object.values(apps).filter((a) => /^\d{4}-\d{2}-\d{2}/.test(a.released ?? '') && a.released! >= yearAgo && a.rank <= 30).sort((x, y) => x.rank - y.rank || (y.released ?? '').localeCompare(x.released ?? '')).slice(0, 12).map((a) => a.id);
		const doc: Markets = { at: new Date().toISOString(), day, firstDay: history[main.cc]?.[0] ?? day, apps, niches, cats, movers, moverSpan: week?.n ?? null, young, mapSpan: spanDays['30'] ?? null, spanDays, region, countries: cs.map((c) => c.cc) };
		await writeMeta(docKey(region), doc);
		docs().set(region, { at: Date.now(), v: doc });
	}
}

/** Groups a category's apps into niches with a small model (once per app; known niches are reused). */
async function classify(genre: string, list: { id: string; name: string; summary: string }[], nb: NicheBook[string]) {
	const known = Object.entries(nb.labels).map(([k, l]) => `${k} (${l.en})`);
	for (let k = 0; k < list.length; k += 60) {
		const part = list.slice(k, k + 60);
		const prompt = `These are top-grossing iPhone apps in the App Store category "${GENRES[genre].en}". Put each app in a niche: what the app does for its user, specific enough that a founder could build in it (e.g. "calorie counters", "period trackers", "AI photo editors", "Bible apps"), broad enough that most niches have 2 or more apps. Use 5 to 15 niches for the category. A big all-in-one app goes in the niche of its main use.
${known.length ? `Reuse these niches when they fit (same key): ${known.join('; ')}.\n` : ''}
Apps (id | name | description):
${part.map((a) => `${a.id} | ${a.name} | ${a.summary}`).join('\n')}

Answer with JSON only, no other text:
{"niches":[{"key":"calorie-counters","en":"Calorie counters","es":"Contadores de calorías","fr":"Compteurs de calories"}],"apps":{"<id>":"calorie-counters"}}
Every app id gets a key. Keys: lowercase words joined by "-". Names: short, plural, natural in each language.`;
		const res = await messages(env.IDEAS_MODEL || 'claude-haiku-5-5', prompt, 4000, 90000);
		if (!res.ok) throw new Error(`AI ${res.status}`);
		const txt = textOf(await res.json());
		const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
		for (const n of j.niches ?? []) if (n?.key && n.en) nb.labels[String(n.key)] = { en: String(n.en), es: String(n.es ?? n.en), fr: String(n.fr ?? n.en) };
		for (const [id, key] of Object.entries(j.apps ?? {})) if (nb.labels[String(key)]) nb.apps[id] = String(key);
		for (const [k2, l] of Object.entries(nb.labels)) known.includes(`${k2} (${l.en})`) || known.push(`${k2} (${l.en})`);
	}
}

/** Meta Ad Library search for an app's name: the ads it runs now on Facebook and Instagram. */
export const adLibrary = (name: string) => `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&media_type=all&search_type=keyword_unordered&q=${encodeURIComponent(name.split(/\s[-–—|:]\s|:/)[0].trim())}`;
