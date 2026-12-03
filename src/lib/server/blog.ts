// The blog (getundercut.app/blog, /fr/blog, /es/blog): SEO articles made from Undercut's own data, no new cost.
//  · a breakdown article for each episode (every 3 days): how the app makes money, grows, what its users hate
//  · a weekly App Store report (saved every Monday, so each week keeps its own page)
//  · a niche guide for each App Store niche: how much its apps make, who leads, if the leader can be beaten
// The research is already written in English, French and Spanish; complaint labels use the cached translator.
// Revenue figures that are estimates say so ("Undercut estimate").
import { cardsOf, getProduct, readMeta, writeMeta } from './public.ts';
import { count, slugify } from './reviewdb.ts';
import { brussels } from './marketing.ts';

export type BLang = 'en' | 'fr' | 'es';
type L3 = { en: string; es: string; fr: string };
export const usd = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`);

// ── 1. Breakdown articles ────────────────────────────────────────────────────────────────────────────────────────
export async function articles(lang: BLang = 'en') {
	const { episodes } = await import('./episodes.ts');
	return (await episodes(lang).catch(() => [])).map((e) => ({ slug: e.slug, n: e.n, at: e.at, name: e.name, icon: e.icon, genre: e.genre, thesis: e.thesis, summary: e.summary, revenue: e.revenue, revenueEst: e.revenueEst }));
}

export async function article(slug: string, lang: BLang = 'en') {
	const list = await articles(lang);
	const e = list.find((x) => x.slug === slug);
	if (!e) return null;
	const card = (await cardsOf([slug]).catch(() => []))[0];
	const p = await getProduct(slug).catch(() => null);
	const r = card?.research?.l?.[lang] ?? card?.research?.l?.en;
	if (!card || !r) return null;
	const main = p?.analysis.main;
	let complaints = main
		? p!.analysis.themes.filter((t) => t.type === 'complaint' && t.kind !== 'reliability').map((t) => ({ label: t.label, n: count(main, t.id) })).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 5)
		: [];
	if (lang !== 'en' && complaints.length) {
		const { translateLabels } = await import('./translate.ts');
		const { within } = await import('./within.ts');
		const tr = await within(translateLabels(complaints.map((c) => c.label), lang), 4000, {} as Record<string, string>);
		complaints = complaints.map((c) => ({ ...c, label: tr[c.label] ?? c.label }));
	}
	const quotes = (main?.reviews ?? []).filter((v) => v.stars <= 2 && v.text.length > 40 && v.text.length < 260).slice(0, 3).map((v) => ({ text: v.text, stars: v.stars }));
	const competitors = (p?.analysis.competitors ?? []).slice(0, 3).map((c) => ({ name: c.app.name, icon: c.app.icon }));
	const others = list.filter((x) => x.slug !== slug).slice(0, 3);
	return { ...e, research: r, sources: card.research?.sources ?? [], founded: card.research?.founded ?? null, traction: card.traction, complaints, quotes, competitors, others, updatedAt: card.research?.at ?? e.at };
}

// ── 2. The weekly App Store report ────────────────────────────────────────────────────────────────────────────────
export type Week = {
	day: string;
	span: number | null;
	cats: { genre: L3; change: number | null; low: number; high: number }[];
	rising: { name: string; icon: string; genre: L3; move: string; low: number; high: number; rating: number | null; url: string }[];
	niches: { slug: string; name: L3; genre: L3; low: number; high: number; count: number; rating: number | null }[];
};
const l3 = (v: unknown): L3 => (typeof v === 'string' ? { en: v, fr: v, es: v } : (v as L3)); // weeks saved before the 3 languages

async function snapshot(): Promise<Week | null> {
	const { markets, GENRES } = await import('./markets.ts');
	const m = await markets('na').catch(() => null);
	if (!m || Date.now() - Date.parse(m.at) > 2 * 864e5) return null; // never old numbers as this week's
	const g = (id: string): L3 => GENRES[id] ?? { en: id, fr: id, es: id };
	const k = (['7', 'max', '1'] as const).find((x) => m.cats.some((c) => c.changes?.[x] != null)) ?? null;
	const span = k === '7' ? 7 : k === '1' ? 1 : k === 'max' ? (m.spanDays?.max ?? null) : null;
	const cats = (k ? [...m.cats].filter((c) => c.changes?.[k] != null).sort((a, b) => Math.abs(b.changes![k]!) - Math.abs(a.changes![k]!)) : m.cats).slice(0, 8).map((c) => ({ genre: g(c.genre), change: k ? c.changes![k]! : null, low: c.low, high: c.high }));
	const rising = (m.movers ?? [])
		.filter((x) => m.apps[x.id])
		.slice(0, 10)
		.map((x) => {
			const a = m.apps[x.id];
			return { name: a.name, icon: a.icon, genre: g(a.genre), move: x.from ? `#${x.from} → #${x.to}` : `#${x.to}`, low: a.low, high: a.high, rating: a.rating, url: a.url };
		});
	const niches = m.niches.filter((n) => n.label === 'beatable' && n.count >= 2 && !n.key.endsWith('-other')).slice(0, 6).map((n) => ({ slug: slugify(n.name.en), name: n.name, genre: g(n.genre), low: n.low, high: n.high, count: n.count, rating: n.why?.rating ?? null }));
	return { day: m.day, span, cats, rising, niches };
}

export const weekDays = () => readMeta<string[]>('blog-weeks', []).catch(() => [] as string[]);
export async function week(day: string): Promise<Week | null> {
	const w = await readMeta<Week | null>(`blog-week-${day}`, null).catch(() => null);
	if (!w) return null;
	return { ...w, cats: w.cats.map((c) => ({ ...c, genre: l3(c.genre) })), rising: w.rising.map((r) => ({ ...r, genre: l3(r.genre) })), niches: w.niches.map((n) => ({ ...n, name: l3(n.name), genre: l3(n.genre) })) };
}

/** Every Monday (Brussels), the week's report is saved once; the first run also saves one so the blog never starts empty. */
export async function saveWeek() {
	const days = await weekDays();
	const b = brussels();
	if (days.length && b.weekday !== 1) return null;
	if (days.includes(b.day)) return null;
	const w = await snapshot();
	if (!w) return null;
	w.day = b.day;
	await writeMeta(`blog-week-${b.day}`, w);
	await writeMeta('blog-weeks', [b.day, ...days]);
	return w;
}

// ── 3. Niche guides ──────────────────────────────────────────────────────────────────────────────────────────────
export async function niches(lang: BLang = 'en') {
	const { markets, GENRES } = await import('./markets.ts');
	const m = await markets('na').catch(() => null);
	if (!m) return { at: null as string | null, list: [] };
	const seen = new Set<string>();
	const list = m.niches
		.filter((n) => n.count >= 3 && !n.key.endsWith('-other'))
		.map((n) => {
			const apps = n.apps.map((id) => m.apps[id]).filter(Boolean).sort((a, b) => b.high - a.high);
			const leader = apps[0];
			return {
				slug: slugify(n.name.en),
				name: n.name[lang] ?? n.name.en,
				genre: GENRES[n.genre]?.[lang] ?? n.genre,
				low: n.low,
				high: n.high,
				count: n.count,
				label: n.label,
				topShare: n.topShare,
				leader: leader ? { name: leader.name, rating: leader.rating, released: leader.released } : null,
				apps: apps.slice(0, 12).map((a) => ({ name: a.name, icon: a.icon, seller: a.seller, low: a.low, high: a.high, rating: a.rating, ratings: a.ratings, released: a.released, url: a.url }))
			};
		})
		.filter((n) => (seen.has(n.slug) ? false : (seen.add(n.slug), true)));
	return { at: m.at, list };
}

export async function niche(slug: string, lang: BLang = 'en') {
	const { at, list } = await niches(lang);
	const n = list.find((x) => x.slug === slug);
	if (!n) return null;
	const related = list.filter((x) => x.slug !== slug && x.genre === n.genre).slice(0, 4).map((x) => ({ slug: x.slug, name: x.name, low: x.low, high: x.high }));
	return { at, ...n, related };
}
