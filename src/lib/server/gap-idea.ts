// The gap of a market, always written out. When users ask for the same thing in at least 3 of the 4 apps, that is the
// gap. When not, there is still an opening: a narrower audience, another business model, a simpler version, the thing
// one app does well fixed where the others fail... Claude writes it from the real numbers only. Cached on the product.
import * as env from '$app/env/private';
import { messages } from './claude-api.ts';
import { count } from './reviewdb.ts';
import { getProduct, productSlug, readMeta, type DbProduct } from './public.ts';
import type { Breakdown } from './breakdown.ts';

export type GapIdeaLang = { title: string; why: string; how: string[]; who: string };
export type GapIdea = { at: string; v?: number; kind: 'gap' | 'angle'; l: Record<'en' | 'fr' | 'es', GapIdeaLang> };
export const GAP_VERSION = 2; // v2: starts from what each app does (the white space), reviews as evidence

export async function makeGapIdea(p: DbProduct): Promise<GapIdea | null> {
	const a = p.analysis;
	const apps = [a.main, ...a.competitors];
	const themes = a.themes.filter((t) => t.kind !== 'reliability');
	const rows = themes
		.filter((t) => t.type === 'complaint')
		.map((t) => ({ label: t.label, counts: apps.map((x) => count(x, t.id)) }))
		.map((r) => ({ ...r, hit: r.counts.filter((n) => n >= 2).length, total: r.counts.reduce((s, n) => s + n, 0) }))
		.filter((r) => r.total > 0)
		.sort((x, y) => y.hit - x.hit || y.total - x.total)
		.slice(0, 10);
	const loves = themes
		.filter((t) => t.type === 'praise')
		.map((t) => ({ label: t.label, counts: apps.map((x) => count(x, t.id)) }))
		.filter((r) => r.counts.some((n) => n > 0))
		.slice(0, 6);
	const shared = rows.some((r) => r.hit >= 3 && r.total >= 10);
	// what each app is and does (its own website, the research, its store listing)
	const about = await Promise.all(
		apps.map(async (x) => {
			const slug = productSlug(x.app);
			const own = slug === p.slug ? p : await getProduct(slug).catch(() => null);
			const bd = own?.breakdown ?? (await readMeta<Breakdown | null>(`bd-${slug}`, null).catch(() => null));
			const r = own?.research?.l?.en;
			const site = bd?.site?.description || bd?.brand?.headline || '';
			return `- ${x.app.name} (${x.app.seller || 'unknown maker'}): ${[site, r?.summary].filter(Boolean).join(' ') || x.app.genre}. Model: ${bd?.pricing.price ?? (bd?.pricing.iap ? `in-app purchases ${bd.pricing.iap}` : x.app.price || 'free')}.${bd?.traction.installs ? ` ${bd.traction.installs} downloads.` : ''}`;
		})
	);
	const pricing = apps.map((x) => `${x.app.name}: ${x.app.price && !/free/i.test(x.app.price) ? x.app.price : 'free download'}${x.app.rating ? `, ${x.app.rating}★` : ''}${x.app.count ? `, ${x.app.count} ratings` : ''}`).join('; ');
	const prompt = `Market of "${a.market || a.main.app.name}" (${a.main.app.genre}). The 4 main apps and what each one does:
${about.join('\n')}

Evidence from their reviews (count of bad reviews per app, in the order above):
${rows.map((r) => `- ${r.label}: ${r.counts.join(' / ')}`).join('\n') || '- (few complaints)'}
What users love:
${loves.map((r) => `- ${r.label}: ${r.counts.join(' / ')}`).join('\n') || '- (unknown)'}

Find THE opportunity for a solo founder in this market. Think like a strategist, not a review reader:
1. Map what each app does, for whom, and how it charges.
2. Find what NO app here does yet: an audience nobody serves well, a use case, a format, a platform, a business model (e.g. one-time price), a simpler version, or a combination of what different apps do. Small, precise differences can make a big business (like one new app in a crowded market that only changed who it is for).
3. Use the reviews only as supporting evidence${shared ? ' (a complaint is shared by at least 3 apps: use it if it fits)' : ''}.
Cite the real facts and numbers above, no invented market figures. Concrete, plain words.
Write it in English, French and Spanish. JSON only:
{"en":{"title":"<the opportunity, max 10 words>","why":"<max 3 short sentences, max 70 words: what the apps do, what none of them does yet, and the evidence>","how":["<3 things to build or do differently>"],"who":"<who would switch and pay, max 25 words>"},"fr":{...},"es":{...}}`;
	let res = await messages(env.IDEAS_MODEL || 'claude-haiku-5-5', prompt, 2500, 60000);
	if (res.status === 404) res = await messages(env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', prompt, 2500, 90000);
	if (!res.ok) return null;
	try {
		const txt: string = ((await res.json()).content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('');
		const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
		const one = (c: any): GapIdeaLang => ({ title: String(c?.title ?? '').slice(0, 120), why: String(c?.why ?? '').slice(0, 900), how: (Array.isArray(c?.how) ? c.how : []).slice(0, 3).map((x: unknown) => String(x).slice(0, 220)), who: String(c?.who ?? "").slice(0, 320) });
		const l = { en: one(j.en), fr: one(j.fr ?? j.en), es: one(j.es ?? j.en) };
		return l.en.title ? { at: new Date().toISOString(), v: GAP_VERSION, kind: shared ? 'gap' : 'angle', l } : null;
	} catch {
		return null;
	}
}
