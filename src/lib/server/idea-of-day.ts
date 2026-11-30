// The idea of the day: one real gap from the database (an ask users make in at least 3 of 4 similar apps),
// written up once a day by the cheap model, in the 3 languages. Every number comes from the reviews, never from the AI.
import * as env from '$app/env/private';
import { messages } from './claude-api.ts';
import { count } from './reviewdb.ts';
import { getProduct, listProducts, readMeta, writeMeta, MIN_REVIEWS, productSlug } from './public.ts';
import type { Analysis, Review } from '#lib/review-types.ts';

type Copy = { name: string; title: string; oneLiner: string; problem: string; who: string; build: string[]; whyNow: string; ask: string };
export type DailyIdea = {
	date: string;
	slug: string; // the product page it comes from
	themeId: string;
	kind: string;
	apps: { name: string; icon: string; slug: string; asks: number; users: number }[];
	scores: { demand: number; pain: number; failing: number; of: number; users: number };
	quotes: { text: string; stars: number; app: string; source: string; url: string; date: string }[];
	copy: Record<'en' | 'fr' | 'es', Copy>;
};

const today = () => new Date().toISOString().slice(0, 10);
const slugOf = (name: string) => name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The gaps of one product page: asks made in at least 3 of its 4 apps. */
function gapsOf(a: Analysis) {
	const apps = [a.main, ...a.competitors];
	return a.themes
		.filter((t) => t.type === 'complaint' && t.kind !== 'reliability')
		.map((t) => {
			const counts = apps.map((p) => count(p, t.id));
			const hit = counts.filter((n) => n >= 2).length;
			const total = counts.reduce((s, n) => s + n, 0);
			return { t, counts, hit, total };
		})
		.filter((g) => g.hit >= 3 && g.total >= 10)
		.sort((x, y) => y.hit - x.hit || y.total - x.total);
}

async function pick(used: string[]) {
	const rows = (await listProducts()).filter((r) => r.stats.reviews >= MIN_REVIEWS).sort((x, y) => y.stats.reviews - x.stats.reviews).slice(0, 60);
	const recent = new Set(used.slice(-14).map((u) => u.split('|')[0])); // not the same product twice in two weeks
	const done = new Set(used);
	let best: { a: Analysis; slug: string; g: ReturnType<typeof gapsOf>[number]; score: number } | null = null;
	for (let k = 0; k < rows.length; k += 6) {
		const pages = await Promise.all(rows.slice(k, k + 6).map((r) => getProduct(r.slug).catch(() => null)));
		for (const p of pages) {
			if (!p || recent.has(p.slug)) continue;
			for (const g of gapsOf(p.analysis)) {
				if (done.has(`${p.slug}|${g.t.id}`)) continue;
				const small = [p.analysis.main, ...p.analysis.competitors].some((x) => (x.app.count || 0) > 0 && x.app.count <= 100_000);
				const score = g.hit * 100 + g.total + (small ? 400 : 0); // markets with small apps first: what an indie can learn from
				if (!best || score > best.score) best = { a: p.analysis, slug: p.slug, g, score };
			}
		}
	}
	return best;
}

async function write(a: Analysis, label: string, kind: string, apps: DailyIdea['apps'], quotes: Review[]): Promise<Record<'en' | 'fr' | 'es', Copy> | null> {
	const prompt = `You help indie founders decide what to build. Users of these ${apps.length} similar apps (${a.main.app.genre}) all ask for the same thing: "${label}".
How many reviews ask for it in each app: ${apps.map((x) => `${x.name} ${x.asks}`).join(', ')}.
Some of those reviews:
${quotes.map((r) => `- ${r.stars ? r.stars + '★ ' : ''}${(r.title + '. ' + r.text).replace(/\s+/g, ' ').slice(0, 260)}`).join('\n')}

Write ONE concrete product idea that solves exactly this, for a solo founder. Use only what these reviews say: no invented numbers, no market sizes, no claims about the apps beyond the reviews. Plain words, short sentences.
Give it in English, French and Spanish. Answer ONLY JSON:
{"en":{"name":"<a short made-up product name>","title":"<the idea in max 9 words>","oneLiner":"<one sentence: what it is and for whom>","problem":"<2 sentences: the problem, in the users' words>","who":"<who would use and pay, from the reviews>","build":["<first version: 3 features, max 12 words each>","...","..."],"whyNow":"<1 sentence: why the existing apps leave this open, from the reviews>","ask":"<the users' ask, max 8 words>"},"fr":{...same keys...},"es":{...same keys...}}`;
	let res = await messages(env.IDEAS_MODEL || 'claude-haiku-5-5', prompt, 2200, 60000);
	if (res.status === 404) res = await messages(env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', prompt, 2200, 90000);
	if (!res.ok) return null;
	try {
		const txt: string = ((await res.json()).content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('');
		const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
		const clean = (c: any): Copy => ({
			name: String(c?.name ?? '').slice(0, 40),
			title: String(c?.title ?? '').slice(0, 90),
			oneLiner: String(c?.oneLiner ?? '').slice(0, 200),
			problem: String(c?.problem ?? '').slice(0, 600),
			who: String(c?.who ?? '').slice(0, 400),
			build: (Array.isArray(c?.build) ? c.build : []).slice(0, 3).map((x: unknown) => String(x).slice(0, 120)),
			whyNow: String(c?.whyNow ?? '').slice(0, 400),
			ask: String(c?.ask ?? label).slice(0, 80)
		});
		const out = { en: clean(j.en), fr: clean(j.fr ?? j.en), es: clean(j.es ?? j.en) };
		return out.en.title ? out : null;
	} catch {
		return null;
	}
}

async function build(date: string): Promise<DailyIdea | null> {
	const used = await readMeta<string[]>('idea-used', []).catch(() => []);
	const best = await pick(used);
	if (!best) return null;
	const { a, slug, g } = best;
	const products = [a.main, ...a.competitors];
	const apps = products.map((p, i) => ({ name: p.app.name, icon: p.app.icon, slug: productSlug(p.app), asks: g.counts[i], users: p.app.count || 0 }));
	const asking = products.flatMap((p) => p.reviews.filter((r) => r.theme === g.t.id).map((r) => ({ r, app: p.app })));
	const rated = asking.filter((x) => x.r.stars);
	const quotes = asking
		.filter((x) => x.r.text.length > 60 && (!x.r.stars || x.r.stars <= 3))
		.sort((x, y) => y.r.date.localeCompare(x.r.date))
		.slice(0, 12);
	const copy = await write(a, g.t.label, g.t.kind ?? 'other', apps, quotes.map((x) => x.r));
	if (!copy) return null;
	const idea: DailyIdea = {
		date,
		slug,
		themeId: g.t.id,
		kind: g.t.kind ?? 'other',
		apps,
		scores: {
			demand: g.total,
			pain: rated.length ? Math.round((rated.filter((x) => x.r.stars <= 2).length / rated.length) * 100) : 0,
			failing: g.hit,
			of: products.length,
			users: apps.reduce((s, x) => s + x.users, 0)
		},
		// a few real reviews as proof (the App Store has no link to one review)
		quotes: quotes.slice(0, 4).map((x) => ({ text: x.r.text.replace(/\s+/g, ' ').slice(0, 240), stars: x.r.stars, app: x.app.name, source: x.r.source ?? 'appstore', url: x.r.source === 'appstore' ? '' : (x.r.url ?? ''), date: x.r.date.slice(0, 10) })),
		copy
	};
	await writeMeta(`idea-${date}`, idea);
	await writeMeta('idea-used', [...used, `${slug}|${g.t.id}`].slice(-400));
	const index = await readMeta<{ date: string; title: Record<string, string> }[]>('idea-index', []).catch(() => []);
	await writeMeta('idea-index', [{ date, title: { en: copy.en.title, fr: copy.fr.title, es: copy.es.title } }, ...index.filter((x) => x.date !== date)].slice(0, 365));
	return idea;
}

let building: Promise<DailyIdea | null> | null = null;
const memo = new Map<string, { at: number; v: DailyIdea | null }>();

/** Today's idea (made on the first visit of the day), or the one of a given day. */
export async function ideaOf(date = today()): Promise<DailyIdea | null> {
	const hit = memo.get(date);
	if (hit && (hit.v || Date.now() - hit.at < 10 * 60_000)) return hit.v;
	let v = await readMeta<DailyIdea | null>(`idea-${date}`, null).catch(() => null);
	if (!v && date === today()) {
		building ??= build(date).finally(() => (building = null));
		v = await building;
		// AI down: show yesterday's idea rather than nothing
		if (!v) v = await readMeta<DailyIdea | null>(`idea-${new Date(Date.now() - 864e5).toISOString().slice(0, 10)}`, null).catch(() => null);
	}
	memo.set(date, { at: Date.now(), v });
	return v;
}

export const pastIdeas = () => readMeta<{ date: string; title: Record<string, string> }[]>('idea-index', []).catch(() => []);

/** For pages that must not wait for the AI (landing, dashboard): today's idea if it's ready, else yesterday's. Starts today's in the background. */
export async function ideaIfReady(): Promise<DailyIdea | null> {
	const d = today();
	const hit = memo.get(d);
	if (hit?.v) return hit.v;
	const v = await readMeta<DailyIdea | null>(`idea-${d}`, null).catch(() => null);
	if (v) {
		memo.set(d, { at: Date.now(), v });
		return v;
	}
	void ideaOf().catch(() => null);
	return readMeta<DailyIdea | null>(`idea-${new Date(Date.now() - 864e5).toISOString().slice(0, 10)}`, null).catch(() => null);
}
