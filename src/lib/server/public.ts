import { isSmall } from '#lib/size.ts';
// The database: every product ever analyzed (the product and its 3 competitors), like TrustMRR's list.
// It shows products and what their users say — never who searched them (analyses stay private).
// A product claimed by its owner also shows the owner's fix statuses and fix score.
// Supabase: table public_products (slug, workspace_id = owner, score, value). Local: .data/products.json.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { db, dbOn } from './db.ts';
import { count, fixScore, slugify, type Analysis } from './reviewdb.ts';
import type { StoreApp, DbStats, DbRow, ProductData, Idea, Verified } from '#lib/review-types.ts';
export type { DbStats, DbRow };

export type DbProduct = { slug: string; owner: string | null; score: number | null; updatedAt: string; stats: DbStats; analysis: Analysis; ideas?: Idea[]; ideasAt?: string; verified?: Verified; breakdown?: import('./breakdown.ts').Breakdown; story?: FounderStory; research?: import('./research.ts').Research; gapIdea?: import('./gap-idea.ts').GapIdea; walkthrough?: import('./walkthrough.ts').Walkthrough };
/** What the founder told us (only after proving they run the product). Shown as "told by the founder". */
export type FounderStory = { at: string; ws: string; name: string; link: string; revenue: string; started: string; firstUsers: string; growth: string; stack: string; advice: string; written: Record<'en' | 'fr' | 'es', { headline: string; story: string[] }> | null };

const FILE = join(process.cwd(), '.data', 'products.json');
const local = (): DbProduct[] => {
	try {
		return existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : [];
	} catch {
		return [];
	}
};
const saveLocal = (rows: DbProduct[]) => {
	mkdirSync(join(process.cwd(), '.data'), { recursive: true });
	writeFileSync(FILE, JSON.stringify(rows));
};

// kept on globalThis so a code reload (dev) or a burst of requests never re-reads the whole table
const G = globalThis as unknown as { __ucFilling?: Promise<void> | null; __ucList?: { at: number; rows: DbRow[] } | null; __ucListJob?: Promise<DbRow[]> | null; __ucMeta?: Map<string, { at: number; v: unknown }> };
const stale = () => { if (G.__ucList) G.__ucList.at = 0; };

export const productSlug = (app: StoreApp) => slugify(app.name) || slugify(app.id);

function stats(a: Analysis): DbStats {
	const rated = a.main.reviews.filter((r) => r.stars);
	const complaints = a.themes.filter((t) => t.type === 'complaint').map((t) => ({ label: t.label, n: count(a.main, t.id) }));
	const total = complaints.reduce((s, c) => s + c.n, 0);
	const top = complaints.sort((x, y) => y.n - x.n)[0];
	return {
		reviews: a.main.reviews.length,
		complaintRate: a.main.badShare ?? (rated.length ? Math.round((rated.filter((r) => r.stars <= 3).length / rated.length) * 100) : null),
		topComplaint: top && top.n ? { label: top.label, share: Math.round((top.n / total) * 100) } : null
	};
}

// a product page is ~0.5 MB: keep the last ones opened for a few minutes
const pCache: Map<string, { at: number; p: DbProduct | null }> = ((globalThis as any).__ucP ??= new Map());
export async function getProduct(slug: string): Promise<DbProduct | null> {
	if (!dbOn()) return local().find((p) => p.slug === slug) ?? null;
	const hit = pCache.get(slug);
	if (hit && Date.now() - hit.at < 5 * 60_000) return hit.p ? structuredClone(hit.p) : null;
	const rows = await db.select<{ value: DbProduct }>('public_products', { slug: `eq.${slug}`, select: 'value' });
	const p = rows[0]?.value ?? null;
	if (pCache.size > 60) pCache.delete(pCache.keys().next().value!);
	pCache.set(slug, { at: Date.now(), p });
	return p ? structuredClone(p) : null;
}

/** Only a product's breakdown (a few KB instead of the whole page), kept 5 minutes. null when it has no page. */
export async function bdOnly(slug: string): Promise<import('./breakdown.ts').Breakdown | null> {
	if (!dbOn()) return local().find((p) => p.slug === slug)?.breakdown ?? null;
	const full = pCache.get(slug);
	if (full && Date.now() - full.at < 5 * 60_000) return full.p?.breakdown ?? null;
	const m = (G.__ucMeta ??= new Map());
	const hit = m.get(`bd:${slug}`);
	if (hit && Date.now() - hit.at < 5 * 60_000) return hit.v as any;
	const rows = await db.select<{ b: any }>('public_products', { slug: `eq.${slug}`, select: 'b:value->breakdown' });
	const v = rows[0]?.b ?? null;
	m.set(`bd:${slug}`, { at: Date.now(), v });
	return v;
}

/** Several products at once, only what a card needs (no reviews): one small query instead of N full pages. */
export async function cardsOf(slugs: string[]): Promise<{ slug: string; app: StoreApp; research: DbProduct['research'] | null; traction: { installs: string | null; ratings: number | null; grossing?: { rank: number; genre: string } | null; released?: string | null } | null; pricing?: { free: boolean; iap: string | null; price: string | null } | null; story?: FounderStory | null }[]> {
	if (!slugs.length) return [];
	if (!dbOn()) return local().filter((p) => slugs.includes(p.slug)).map((p) => ({ slug: p.slug, app: p.analysis.main.app, research: p.research ?? null, traction: p.breakdown?.traction ?? null, pricing: p.breakdown?.pricing ?? null, story: p.story ?? null }));
	const m = (G.__ucMeta ??= new Map());
	const key = `cards:${slugs.join(',')}`;
	const hit = m.get(key);
	if (hit && Date.now() - hit.at < 60_000) return hit.v as any;
	const rows = await db.select<{ slug: string; app: StoreApp; research: DbProduct['research'] | null; traction: any; pricing: any; story: FounderStory | null }>('public_products', { slug: `in.(${slugs.map((x) => `"${x}"`).join(',')})`, select: 'slug,app:value->analysis->main->app,research:value->research,traction:value->breakdown->traction,pricing:value->breakdown->pricing,story:value->story' });
	if (rows.length === slugs.length) m.set(key, { at: Date.now(), v: rows }); // a missing one may be on its way: ask again next time
	return rows;
}

/** Keep stored pages light: the newest reviews only, with shorter text. */
const slim = (p: ProductData, n: number): ProductData => ({ ...p, fixes: p.fixes, reviews: p.reviews.slice(0, n).map((r) => ({ ...r, text: r.text.slice(0, 400), title: r.title.slice(0, 120) })) });

async function put(p: DbProduct) {
	stale();
	pCache.delete(p.slug);
	G.__ucMeta?.delete(`bd:${p.slug}`);
	for (const k of G.__ucMeta?.keys() ?? []) if (k.startsWith('cards:') && k.includes(p.slug)) G.__ucMeta!.delete(k);
	if (dbOn()) await db.upsert('public_products', { slug: p.slug, workspace_id: p.owner, score: p.score ?? 0, value: p, updated_at: p.updatedAt }, 'slug');
	else saveLocal([p, ...local().filter((x) => x.slug !== p.slug)]);
}

/** Add the 4 products of an analysis to the database (each one as main product, the 3 others as competitors). */
export async function indexAnalysis(a: Analysis) {
	const all = [a.main, ...a.competitors];
	// only the analysed product gets a page: its competitors were chosen for it, they are not each other's competitors
	for (let i = 0; i < 1; i++) {
		const main = { ...slim(all[i], 600), fixes: undefined };
		const view: Analysis = { ...a, id: `db-${a.id}-${i}`, insights: i === 0 ? a.insights : undefined, watch: undefined, claimed: undefined, published: undefined, ideas: undefined, ideasAt: undefined, cached: undefined, main, competitors: all.filter((_, j) => j !== i).map((c) => ({ ...slim(c, 300), fixes: undefined })) };
		const slug = productSlug(main.app);
		const old = await getProduct(slug).catch(() => null);
		// a claimed product keeps its owner's version (fix statuses) — only the owner updates it
		if (old?.owner) continue;
		const fresh = i === 0 && a.ideas?.length ? { ideas: a.ideas, ideasAt: a.ideasAt } : { ideas: old?.ideas, ideasAt: old?.ideasAt };
		await put({ slug, owner: null, score: null, updatedAt: new Date().toISOString(), stats: stats(view), analysis: view, ...fresh, verified: old?.verified, breakdown: old?.breakdown, story: old?.story, research: old?.research, gapIdea: old?.gapIdea, walkthrough: old?.walkthrough }); // a verified product stays verified when it is refreshed
	}
}

/** Mark a product as run by this account (after the email or website proof). */
export async function setVerified(slug: string, v: Verified | null) {
	const p = await getProduct(slug);
	if (!p) throw new Error('This product is not in the database yet.');
	await put({ ...p, verified: v ?? undefined });
}

/** Save the founder's story on a verified product. */
export async function setStory(slug: string, story: FounderStory) {
	const p = await getProduct(slug);
	if (!p) throw new Error('This product is not in the database yet.');
	if (!p.verified || p.verified.ws !== story.ws) throw new Error('Only the verified team can tell this story.');
	await put({ ...p, story });
}

/** What public sources say about the product (web search, sourced), made at most once every 30 days, one at a time per product. */
const researching = new Map<string, Promise<unknown>>();
export function researchOf(slug: string, force = false) {
	if (researching.has(slug)) return researching.get(slug)!;
	const job = (async () => {
		const p = await getProduct(slug);
		if (!p) return null;
		if (!force && p.research && Date.now() - Date.parse(p.research.at) < 30 * 864e5) return p.research;
		const { research } = await import('./research.ts');
		const a = p.analysis.main.app;
		const r = await research({ name: a.name, genre: a.genre, seller: a.seller, domain: p.breakdown?.domain ?? a.domain ?? null });
		const now = await getProduct(slug); // saved on the latest version (a story or breakdown may have been added meanwhile)
		if (now) await put({ ...now, research: r });
		return r;
	})().finally(() => researching.delete(slug));
	researching.set(slug, job);
	return job;
}
export const isResearching = (slug: string) => researching.has(slug);

/** The walkthrough of a breakdown (the app screen by screen, from its store screenshots): one AI call, kept 30 days. */
const walking = new Map<string, Promise<unknown>>();
export function walkthroughOf(slug: string, force = false) {
	if (walking.has(slug)) return walking.get(slug)!;
	const job = (async () => {
		const p = await getProduct(slug);
		if (!p?.breakdown?.screens?.length) return null;
		const { makeWalkthrough, WALK_VERSION } = await import('./walkthrough.ts');
		if (!force && p.walkthrough && p.walkthrough.v >= WALK_VERSION && Date.now() - Date.parse(p.walkthrough.at) < 30 * 864e5) return p.walkthrough;
		const a = p.analysis.main.app;
		const w = await makeWalkthrough({ name: a.name, genre: a.genre }, p.breakdown.screens);
		const now = await getProduct(slug);
		if (now && w) await put({ ...now, walkthrough: w });
		return w;
	})().finally(() => walking.delete(slug));
	walking.set(slug, job);
	return job;
}
export const isWalking = (slug: string) => walking.has(slug);

/** The gap of the product's market, always written out (one cheap AI call, kept 30 days). */
const gapping = new Map<string, Promise<unknown>>();
export function gapIdeaOf(slug: string) {
	if (gapping.has(slug)) return gapping.get(slug)!;
	const job = (async () => {
		const p = await getProduct(slug);
		if (!p) return null;
		const { makeGapIdea, GAP_VERSION } = await import('./gap-idea.ts');
		if (p.gapIdea && (p.gapIdea.v ?? 1) >= GAP_VERSION && Date.now() - Date.parse(p.gapIdea.at) < 30 * 864e5) return p.gapIdea;
		const g = await makeGapIdea(p);
		const now = await getProduct(slug);
		if (g && now) await put({ ...now, gapIdea: g });
		return g;
	})().finally(() => gapping.delete(slug));
	gapping.set(slug, job);
	return job;
}

/** The product's breakdown (traction, revenue, marketing, tools), made at most once a week. */
export async function breakdownOf(slug: string, force = false) {
	const p = await getProduct(slug);
	if (!p) return null;
	if (!force && p.breakdown && Date.now() - Date.parse(p.breakdown.at) < 7 * 864e5) return p.breakdown;
	const { makeBreakdown } = await import('./breakdown.ts');
	const b = await makeBreakdown(p.analysis.main.app);
	await put({ ...p, breakdown: b });
	return b;
}

/** Make the missing or old breakdowns of the whole database, 4 at a time (no AI, only public pages). */
export const breakdownJob = { running: false, done: 0, total: 0, errors: 0 };
export async function breakdownAll() {
	if (breakdownJob.running) return breakdownJob;
	const rows = await listProducts();
	Object.assign(breakdownJob, { running: true, done: 0, total: rows.length, errors: 0 });
	void (async () => {
		for (let k = 0; k < rows.length; k += 4) {
			await Promise.all(
				rows.slice(k, k + 4).map(async (r) => {
					try {
						await breakdownOf(r.slug);
					} catch {
						breakdownJob.errors++;
					}
					breakdownJob.done++;
				})
			);
		}
		breakdownJob.running = false;
		stale();
	})();
	return breakdownJob;
}

/** Small shared documents next to the products (the weekly ranking snapshot). Stored as rows without an app, so lists skip them. */
export async function readMeta<T>(key: string, fallback: T): Promise<T> {
	if (!dbOn()) {
		try {
			const f = join(process.cwd(), '.data', `${key}.json`);
			return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : fallback;
		} catch {
			return fallback;
		}
	}
	const m = (G.__ucMeta ??= new Map());
	const hit = m.get(key);
	if (hit && Date.now() - hit.at < 60_000) return structuredClone(hit.v ?? fallback) as T;
	const rows = await db.select<{ value: T }>('public_products', { slug: `eq.__${key}__`, select: 'value' }).catch(() => null);
	if (!rows) return hit ? (structuredClone(hit.v ?? fallback) as T) : fallback;
	m.set(key, { at: Date.now(), v: rows[0]?.value ?? null });
	return rows[0]?.value ?? fallback;
}
export async function writeMeta(key: string, value: unknown) {
	if (!dbOn()) {
		mkdirSync(join(process.cwd(), '.data'), { recursive: true });
		return writeFileSync(join(process.cwd(), '.data', `${key}.json`), JSON.stringify(value));
	}
	await db.upsert('public_products', { slug: `__${key}__`, workspace_id: null, score: 0, value, updated_at: new Date().toISOString() }, 'slug');
	(G.__ucMeta ??= new Map()).set(key, { at: Date.now(), v: structuredClone(value) });
}

/** A brand-new app with no reviews yet (a launch): its page starts from the store page / website and the founder's
 *  story; the reviews are added when they come (the next analysis replaces this). */
export async function indexBare(app: StoreApp, input: string) {
	const slug = productSlug(app);
	const old = await getProduct(slug).catch(() => null);
	if (old) return slug;
	const now = new Date().toISOString();
	const analysis: Analysis = { id: `bare-${slug}`, input, createdAt: now, refreshedAt: now, themes: [], main: { app, reviews: [] }, competitors: [] };
	await put({ slug, owner: null, score: null, updatedAt: now, stats: { reviews: 0, complaintRate: null, topComplaint: null }, analysis });
	return slug;
}

/** The owner claims (or updates) their product: their fix statuses become public, with the fix score. */
export async function claimProduct(a: Analysis, ws: string | null) {
	const slug = productSlug(a.main.app);
	const old = await getProduct(slug).catch(() => null);
	if (old?.owner && old.owner !== (ws ?? 'local')) throw new Error('This product is already claimed by another account.');
	const view: Analysis = { ...a, claimed: undefined, published: undefined, ideas: undefined, ideasAt: undefined, main: slim(a.main, 300), competitors: a.competitors.map((c) => slim(c, 200)) };
	await put({ slug, owner: ws ?? 'local', score: fixScore(a), updatedAt: new Date().toISOString(), stats: stats(view), analysis: view, ideas: a.ideas ?? old?.ideas, ideasAt: a.ideasAt ?? old?.ideasAt });
	return slug;
}

export async function unclaimProduct(a: Analysis, ws: string | null) {
	const slug = productSlug(a.main.app);
	const old = await getProduct(slug).catch(() => null);
	if (!old || old.owner !== (ws ?? 'local')) return;
	await put({ ...old, owner: null, score: null, analysis: { ...old.analysis, main: { ...old.analysis.main, fixes: undefined } } });
}

/** Pages made from someone else's analysis (a competitor shown with the other competitors): their "competitors" are wrong.
 *  They are hidden until they are analysed again on their own (rebuildSecondHand). */
export const isSecondHand = (aid?: string | null) => Boolean(aid && /^db-.+-[123]$/.test(aid));

const summaryOf = (b?: import('./breakdown.ts').Breakdown | null): import('#lib/review-types.ts').BdSummary | null =>
	b ? { installs: b.traction.installs, ratings: b.traction.ratings, grossing: b.traction.grossing?.rank ?? null, grossingGenre: b.traction.grossing?.genre ?? null, revenue: Boolean(b.revenue), tools: b.tools.map((t) => t.name).slice(0, 6), channels: b.marketing.map((m) => m.channel).slice(0, 8), model: b.pricing.price && !/free|gratis|^\D*0([.,]0+)?\D*$/i.test(b.pricing.price) ? 'paid' : b.pricing.iap ? 'iap' : b.pricing.free ? 'free' : null } : null;

/** The whole database as light rows (no reviews), for the tables. */
export let dbProblem = '';
const CACHE_MS = 5 * 60_000;

type LightRow = { aid?: string; bt?: any; bp?: any; btl?: any[]; bm?: any[]; brv?: string | null; verified?: Verified | null; sh?: string | null; slug: string; score: number | null; updated_at: string; workspace_id: string | null; stats: DbStats; app: StoreApp; c0?: StoreApp; c1?: StoreApp; c2?: StoreApp };

/** The whole database as light rows (no reviews), for the tables. Only the small fields are read from Supabase. */
export async function listProducts(): Promise<DbRow[]> {
	const c = G.__ucList;
	if (c && Date.now() - c.at < CACHE_MS) return c.rows;
	// stale: answer at once with what we have, refresh behind (stale-while-revalidate)
	G.__ucListJob ??= loadList().finally(() => (G.__ucListJob = null));
	return c ? c.rows : G.__ucListJob;
}

async function loadList(): Promise<DbRow[]> {
	try {
		let rows: DbRow[];
		if (dbOn()) {
			const light = await db.select<LightRow>('public_products', {
				select: 'aid:value->analysis->id,bt:value->breakdown->traction,bp:value->breakdown->pricing,btl:value->breakdown->tools,bm:value->breakdown->marketing,brv:value->breakdown->revenue->>kind,sh:value->story->>at,verified:value->verified,slug,score,updated_at,workspace_id,stats:value->stats,app:value->analysis->main->app,c0:value->analysis->competitors->0->app,c1:value->analysis->competitors->1->app,c2:value->analysis->competitors->2->app',
				limit: '2000'
			});
			rows = light
				.filter((r) => r.app && !isSecondHand(r.aid))
				.map((r) => ({
					slug: r.slug,
					app: r.app,
					owner: Boolean(r.workspace_id),
					score: r.workspace_id ? r.score : null,
					updatedAt: r.updated_at,
					stats: r.stats ?? { reviews: 0, complaintRate: null, topComplaint: null },
					verified: Boolean(r.verified),
					founder: Boolean(r.sh),
					bd: r.bt ? summaryOf({ traction: r.bt, pricing: r.bp ?? {}, tools: r.btl ?? [], marketing: r.bm ?? [], revenue: r.brv ? {} : null } as unknown as import('./breakdown.ts').Breakdown) : null,
					competitors: [r.c0, r.c1, r.c2].filter((c): c is StoreApp => Boolean(c)).map((c) => ({ slug: productSlug(c), name: c.name, icon: c.icon }))
				}));
		} else {
			rows = local()
				.filter((p) => p?.analysis?.main?.app && !isSecondHand(p.analysis.id))
				.map((p) => ({
					slug: p.slug,
					app: p.analysis.main.app,
					owner: Boolean(p.owner),
					score: p.owner ? p.score : null,
					updatedAt: p.updatedAt,
					stats: p.stats,
					verified: Boolean(p.verified),
					founder: Boolean(p.story),
					bd: summaryOf(p.breakdown),
					competitors: p.analysis.competitors.map((c) => ({ slug: productSlug(c.app), name: c.app.name, icon: c.app.icon }))
				}));
		}
		dbProblem = '';
		G.__ucList = { at: Date.now(), rows };
		return rows;
	} catch (e) {
		dbProblem = (e as Error).message;
		console.warn('[undercut] database', dbProblem);
		return G.__ucList?.rows ?? [];
	}
}

/** How many small apps are researched (for filling the library). */
async function librarySeedCount() {
	if (!dbOn()) return 15;
	const r = await db.select<{ slug: string; ok: string | null }>('public_products', { select: 'slug,ok:value->research->l->en->>summary', limit: '2000' }).catch(() => []);
	const rows = await listProducts();
	const ok = new Set(r.filter((x) => x.ok).map((x) => x.slug));
	return rows.filter((x) => ok.has(x.slug) && isSmall(x)).length;
}

/** The library of case studies people see: the 15 best small apps with a complete research (picked once), every
 *  breakdown (one every 3 days joins it) and every app launched by its founder. The other apps stay in the engine
 *  (market comparisons, ideas, niche searches) without being listed. */
export async function librarySlugs(): Promise<Set<string>> {
	let seed = await readMeta<string[] | null>('library2', null).catch(() => null);
	const rows = await listProducts();
	if (!seed) {
		// researched, and really small: not a big company (public, acquired, or making millions a year)
		const big = (summary: string, revenue: string) => {
			if (/\b(nyse|nasdaq|publicly traded|public company|ipo|acquired by|subsidiary|fortune 500)\b/i.test(summary)) return true;
			const m = revenue.match(/([\d.,]+)\s?(billion|bn|b\b|million|m\b)/i);
			if (!m) return false;
			const n = Number(m[1].replace(/,/g, '')) * (/^b/i.test(m[2]) ? 1e9 : 1e6);
			return /month|mrr|\/mo/i.test(revenue) ? n >= 1e6 : n >= 12e6;
		};
		const researched = new Set<string>();
		if (dbOn()) {
			const r = await db.select<{ slug: string; at: string | null; ok: string | null; rev: string | null }>('public_products', { select: 'slug,at:value->research->>at,ok:value->research->l->en->>summary,rev:value->research->l->en->revenue->>text', limit: '2000' }).catch(() => []);
			for (const x of r) if (x.at && x.ok && !big(x.ok, x.rev ?? '')) researched.add(x.slug);
		} else for (const p of local()) if (p.research?.l && !big(p.research.l.en.summary, p.research.l.en.revenue?.text ?? '')) researched.add(p.slug);
		const small = rows.filter((r) => isSmall(r) && r.app.icon).sort((a, b) => (b.bd?.ratings ?? 0) - (a.bd?.ratings ?? 0));
		seed = small.filter((r) => researched.has(r.slug)).slice(0, 15).map((r) => r.slug);
		if (seed.length >= 15) await writeMeta('library2', seed).catch(() => null);
		else if (!G.__ucFilling) {
			// not 15 yet: research the next small apps, one at a time, in the background (a few cents each), then pick again
			const todo = small.filter((r) => !researched.has(r.slug)).slice(0, (15 - seed.length) * 2).map((r) => r.slug);
			G.__ucFilling = (async () => {
				for (const slug of todo) {
					await researchOf(slug, true).catch(() => null);
					if ((await librarySeedCount()) >= 15) break;
				}
			})().finally(() => (G.__ucFilling = null));
		}
	}
	const { allEpisodes } = await import('./episodes.ts');
	const eps = (await allEpisodes().catch(() => [])).map((e) => e.slug);
	return new Set([...seed, ...eps, ...rows.filter((r) => r.founder).map((r) => r.slug)]);
}

/** Free visitors see the first `free` (15) products (by share of bad reviews); the rest is sent blurred and without
 *  names, icons or complaints — the data never reaches the browser. Paying users see everything. */
export const MIN_REVIEWS = 30;
export function lockRows(rows: DbRow[], full: boolean, free = 15): DbRow[] {
	// products with too few reviews don't compete in the ranking (2 reviews at 100% means nothing)
	const key = (r: DbRow) => (r.stats.reviews >= MIN_REVIEWS ? (r.stats.complaintRate ?? -1) : -2 + r.stats.reviews / 1000);
	const sorted = [...rows].sort((a, b) => key(b) - key(a));
	if (full) return sorted;
	// open on the free plan: every founder story (they launched to be seen), then small apps first (Undercut's focus)
	const small = (r: DbRow) => isSmall(r);
	const open = new Set(sorted.filter((r) => r.founder).map((r) => r.slug));
	for (const r of [...sorted.filter(small), ...sorted.filter((r) => !small(r))]) if (open.size < free + sorted.filter((x) => x.founder).length && !open.has(r.slug)) open.add(r.slug);
	return sorted.map((r, i) =>
		open.has(r.slug)
			? r
			: {
					slug: `locked-${i}`,
					locked: true,
					owner: false,
					score: null,
					updatedAt: r.updatedAt,
					competitors: [],
					stats: { reviews: r.stats.reviews, complaintRate: r.stats.complaintRate, topComplaint: null },
					app: { ...r.app, id: '', name: 'Locked product', icon: '', seller: '', url: '', iosId: undefined, playId: undefined, domain: undefined, notes: '' }
				}
	);
}

/** Save the ideas found for a product, so the next person sees them without a new AI call. */
export async function saveIdeas(slug: string, ideas: Idea[]) {
	const p = await getProduct(slug);
	if (!p) return;
	await put({ ...p, ideas, ideasAt: new Date().toISOString() });
}

/** Light list of every product that already has ideas (for the Ideas page). */
export async function productsWithIdeas(): Promise<{ slug: string; name: string; icon: string; genre: string; ideasAt: string; ideas: Idea[] }[]> {
	if (dbOn()) {
		const rows = await db.select<{ slug: string; ideas: Idea[] | null; ideasAt: string | null; app: StoreApp }>('public_products', { select: 'slug,ideas:value->ideas,ideasAt:value->ideasAt,app:value->analysis->main->app', 'value->ideas': 'not.is.null', limit: '500' });
		return rows.filter((r) => r.ideas?.length && r.app).map((r) => ({ slug: r.slug, name: r.app.name, icon: r.app.icon, genre: r.app.genre, ideasAt: r.ideasAt ?? '', ideas: r.ideas! }));
	}
	return local()
		.filter((p) => p.ideas?.length)
		.map((p) => ({ slug: p.slug, name: p.analysis.main.app.name, icon: p.analysis.main.app.icon, genre: p.analysis.main.app.genre, ideasAt: p.ideasAt ?? '', ideas: p.ideas! }));
}

// ---------- repair: products saved while the AI grouping was failing get their topics grouped again ----------
let repairing = false;
export async function repairDatabase() {
	if (repairing) return;
	repairing = true;
	try {
		const { regroup } = await import('./reviewdb.ts');
		let todo: string[];
		if (dbOn()) {
			const rows = await db.select<{ slug: string; note: string | null; t0: string | null }>('public_products', { select: 'slug,note:value->analysis->themeNote,t0:value->analysis->themes->0->id', limit: '2000' });
			todo = rows.filter((r) => r.note || ['price', 'bugs', 'slow', 'login', 'ads', 'support', 'other-complaints', 'complaints'].includes(r.t0 ?? '')).map((r) => r.slug);
		} else todo = local().filter((p) => p.analysis.themeNote).map((p) => p.slug);
		if (todo.length) console.log(`[undercut] regrouping ${todo.length} products with AI`);
		for (let k = 0; k < todo.length; k += 1) {
			await Promise.all(
				todo.slice(k, k + 1).map(async (slug) => {
					try {
						const p = await getProduct(slug);
						if (!p || p.owner) return;
						const a = await regroup(p.analysis);
						if (a.themeNote) return; // AI still not answering: try again next time
						await put({ ...p, analysis: a, stats: stats(a), ideas: undefined, ideasAt: undefined });
					} catch (e) {
						console.warn('[repair]', slug, (e as Error).message);
					}
				})
			);
		}
	} finally {
		repairing = false;
	}
}

/** A database product the account may open (free plans: the first 15 of the ranking). */
export async function openProduct(slug: string, full: boolean): Promise<DbProduct | null> {
	const p = await getProduct(slug).catch(() => null);
	if (!p || isSecondHand(p.analysis.id)) return null; // its competitors are being chosen again
	if (full) return p;
	const row = lockRows(await listProducts(), false).find((r) => r.slug === slug);
	return row && !row.locked ? p : null;
}

/** Save a database product as it is (e.g. after caching an analysis or screenshots). */
export async function saveDbProduct(p: DbProduct) {
	await put(p);
}

/** Pages to analyse again with competitors chosen for them: first the second-hand ones (hidden), then the pages made
 *  before competitors were picked by what the product is used for (shown meanwhile). */
const COMPETITORS_FIXED_AT = '2026-11-26T00:00:00Z';
export async function secondHandSlugs(): Promise<{ slug: string; name: string; url: string; app: StoreApp; hidden: boolean }[]> {
	let rows: { slug: string; aid?: string; app: StoreApp; at: string }[];
	if (dbOn()) {
		const r = await db.select<{ slug: string; aid: string; app: StoreApp; updated_at: string }>('public_products', { select: 'slug,updated_at,aid:value->analysis->id,app:value->analysis->main->app', limit: '2000' });
		rows = r.filter((x) => x.app).map((x) => ({ slug: x.slug, aid: x.aid, app: x.app, at: x.updated_at }));
	} else rows = local().filter((p) => p.analysis?.main?.app).map((p) => ({ slug: p.slug, aid: p.analysis.id, app: p.analysis.main.app, at: p.updatedAt }));
	return rows
		.filter((r) => isSecondHand(r.aid) || r.at < COMPETITORS_FIXED_AT)
		.map((r) => ({ slug: r.slug, name: r.app.name, url: r.app.url, app: r.app, hidden: isSecondHand(r.aid) }));
}
