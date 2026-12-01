// Breakdowns: one new episode every 3 days, numbered like a show (#1, #2…). An episode is a case study with its
// research (why it works, how it makes money and grows, what it does on social media, how to copy it).
// The scheduler picks the next small app, researches it (web search, a few cents) and publishes it.
import { estimate, figureOf, formatRange } from '#lib/estimate.ts';
import { cardsOf, getProduct, listProducts, readMeta, researchOf, writeMeta } from './public.ts';
import { isSmall } from '#lib/size.ts';

type Ep = { n: number; slug: string; at: string };
const KEY = 'episodes';
const EVERY = 3 * 864e5; // a new breakdown every 3 days
const THESIS_SINCE = '2026-11-30T00:00:00Z'; // research made before this has no thesis yet: redone once

export const allEpisodes = () => readMeta<Ep[]>(KEY, []).catch(() => [] as Ep[]);

/** Start the show again from #1 with one product (admin/dev). */
export async function resetEpisodes(slug: string) {
	await writeMeta(KEY, [{ n: 1, slug, at: new Date().toISOString() }]);
}

/** (unused) the products already researched as episodes, oldest first. */
async function backfill(): Promise<Ep[]> {
	const rows = await listProducts();
	const done = (await Promise.all(rows.map(async (r) => ({ r, p: await getProduct(r.slug).catch(() => null) })))).filter((x) => x.p?.research?.l).sort((a, b) => a.p!.research!.at.localeCompare(b.p!.research!.at));
	const eps = done.map((x, i) => ({ n: i + 1, slug: x.r.slug, at: x.p!.research!.at }));
	if (eps.length) await writeMeta(KEY, eps);
	return eps;
}

let running = false;
/** Publish the next episode when the last one is 3 days old (called by the scheduler every hour). */
export async function weeklyEpisode(force = false) {
	if (running) return null;
	running = true;
	try {
		const eps = await allEpisodes();
		const last = eps[eps.length - 1];
		if (!force && last && Date.now() - Date.parse(last.at) < EVERY) return null;
		const taken = new Set(eps.map((e) => e.slug));
		// small apps first (Undercut's focus): founder stories, then the most rated small apps
		// a new app for the readers: never one already in the library (it joins the library with its breakdown)
		const { librarySlugs } = await import('./public.ts');
		const lib = await librarySlugs().catch(() => new Set<string>());
		const rows = (await listProducts()).filter((r) => !taken.has(r.slug) && r.app.icon);
		const fresh = rows.filter((r) => !lib.has(r.slug));
		const pick = [...rows.filter((r) => r.founder), ...fresh.filter((r) => isSmall(r)).sort((a, b) => (b.bd?.ratings ?? 0) - (a.bd?.ratings ?? 0)), ...fresh][0];
		if (!pick) return null;
		const r = await researchOf(pick.slug, true);
		if (!r || !(r as { l?: unknown }).l) return null; // nothing public to tell: try another one next hour
		const ep = { n: (last?.n ?? 0) + 1, slug: pick.slug, at: new Date().toISOString() };
		await writeMeta(KEY, [...eps, ep]);
		return ep;
	} finally {
		running = false;
	}
}

export type EpisodeCard = { n: number; slug: string; at: string; name: string; icon: string; genre: string; thesis: string; summary: string; installs: string | null; ratings: number | null; revenue: string | null; revenueEst: boolean };

// the card's revenue: always a short figure — the published one, else the Undercut estimate (marked as such)
function rev(text: string | null, p: Awaited<ReturnType<typeof cardsOf>>[number], lang: string): { revenue: string | null; revenueEst: boolean } {
	const f = text ? figureOf(text, lang) : null;
	if (f) return { revenue: f.figure, revenueEst: false };
	const e = estimate({ installs: p.traction?.installs, ratings: p.traction?.ratings ?? (p.app.count || null), price: p.pricing?.price ?? p.app.price, iap: p.pricing?.iap, grossing: p.traction?.grossing, released: p.traction?.released });
	return e ? { revenue: formatRange(e, lang), revenueEst: true } : { revenue: null, revenueEst: false };
}

/** The episodes, newest first, with what the cards show. */
export async function episodes(lang: string): Promise<EpisodeCard[]> {
	const eps = await allEpisodes();
	const rows = new Map((await cardsOf(eps.map((e) => e.slug)).catch(() => [])).map((r) => [r.slug, r]));
	const out = [...eps].reverse().map((e): EpisodeCard | null => {
		const p = rows.get(e.slug);
		const l = p?.research?.l?.[lang as 'en' | 'fr' | 'es'] ?? p?.research?.l?.en;
		if (!p || !l) return null;
		// researched before breakdowns had a thesis: research it again once (in the background, a few cents)
		if (!l.thesis && p.research && Date.parse(p.research.at) < Date.parse(THESIS_SINCE)) void researchOf(e.slug, true).catch(() => null);
		const a = p.app;
		return { n: e.n, slug: e.slug, at: e.at, name: a.name, icon: a.icon, genre: a.genre, thesis: l.thesis || '', summary: l.summary, installs: p.traction?.installs ?? null, ratings: p.traction?.ratings ?? null, ...rev(l.revenue?.text ?? null, p, lang) };
	});
	return out.filter((x): x is EpisodeCard => Boolean(x));
}

/** The episode number of a product, if it is one (shown on its page). */
export async function episodeOf(slug: string) {
	return (await allEpisodes()).find((e) => e.slug === slug)?.n ?? null;
}
