// "Start this idea": a launch plan for one idea, built from what the apps of its market really do
// (their prices, marketing channels and tools from the breakdowns, their users' words from the reviews).
// Written once by the cheap model per idea and language, then cached.
import * as env from '$app/env/private';
import { messages } from './claude-api.ts';
import { getProduct, readMeta, writeMeta } from './public.ts';
import { ideaOf } from './idea-of-day.ts';

export type StartPlan = {
	key: string;
	at: string;
	title: string;
	ask: string;
	market: { name: string; icon: string; slug: string; pricing: string | null; channels: string[]; tools: string[] }[];
	names: string[];
	pitch: string;
	mvp: { feature: string; why: string }[];
	pricing: { plan: string; price: string; why: string }[];
	landing: { headline: string; sub: string; cta: string; bullets: string[] };
	firstUsers: { where: string; how: string }[];
	stack: string[];
	week: string[];
	prompt: string;
};

type Source = { key: string; title: string; ask: string; slugs: string[]; quotes: string[]; extra: string };

/** What an idea (of the day) or a gap (of a case study) is built from. */
async function sourceOf(from: { idea?: string; slug?: string; gap?: string }, lang: string): Promise<Source | null> {
	if (from.idea) {
		const i = await ideaOf(from.idea);
		if (!i) return null;
		const c = i.copy[lang as 'en'] ?? i.copy.en;
		return { key: `idea-${i.date}`, title: c.title, ask: c.ask, slugs: i.apps.map((a) => (a as { slug?: string }).slug ?? '').filter(Boolean), quotes: i.quotes.map((q) => q.text), extra: `${c.oneLiner}\nProblem: ${c.problem}\nWho: ${c.who}` };
	}
	if (from.slug && from.gap) {
		const p = await getProduct(from.slug);
		if (!p) return null;
		const t = p.analysis.themes.find((x) => x.label === from.gap);
		const apps = [p.analysis.main, ...p.analysis.competitors];
		const quotes = t ? apps.flatMap((a) => a.reviews.filter((r) => r.theme === t.id && r.text.length > 50)).slice(0, 10).map((r) => r.text.slice(0, 240)) : [];
		const { productSlug } = await import('./public.ts');
		return { key: `gap-${from.slug}-${(t?.id ?? from.gap).slice(0, 60)}`, title: from.gap, ask: from.gap, slugs: apps.map((a) => productSlug(a.app)), quotes, extra: '' };
	}
	return null;
}

export async function startPlan(from: { idea?: string; slug?: string; gap?: string }, lang = 'en'): Promise<StartPlan | null> {
	const src = await sourceOf(from, lang);
	if (!src) return null;
	const cacheKey = `plan3-${src.key}-${lang}`.replace(/[^a-z0-9-]/gi, '-').slice(0, 120);
	const hit = await readMeta<StartPlan | null>(cacheKey, null).catch(() => null);
	if (hit) return hit;

	// the real market: what the apps users already pay for charge, where they talk to people, what they run on
	const market = (
		await Promise.all(
			src.slugs.slice(0, 4).map(async (slug) => {
				const p = await getProduct(slug).catch(() => null);
				if (!p) return null;
				const b = p.breakdown;
				const r = p.research?.l?.en;
				return { name: p.analysis.main.app.name, icon: p.analysis.main.app.icon, slug, pricing: b?.pricing.iap ?? b?.pricing.price ?? null, channels: b?.marketing.map((m) => m.channel) ?? [], tools: b?.tools.map((t) => t.name) ?? [], facts: r ? [...r.money.slice(0, 2), ...r.growth.slice(0, 2)].map((f) => f.text).concat(r.channels.slice(0, 3).map((c) => `${c.channel}: ${c.what}`)) : [] };
			})
		)
	).filter((x) => x != null);

	const language = ({ en: 'English', fr: 'French', es: 'Spanish' } as Record<string, string>)[lang] ?? 'English';
	const prompt = `A solo founder wants to start this product: "${src.title}". Users of existing apps keep asking for: "${src.ask}".
${src.extra}
The apps of this market today (real data):
${market.map((m) => `- ${m.name}: price ${m.pricing ?? 'unknown'}; marketing channels: ${m.channels.join(', ') || 'unknown'}; tools: ${m.tools.join(', ') || 'unknown'}${m.facts.length ? `\n  From public sources: ${m.facts.join(' | ')}` : ''}`).join('\n')}
What their users say:
${src.quotes.slice(0, 8).map((q) => `- ${q.replace(/\s+/g, ' ')}`).join('\n')}

Write a concrete launch plan for ONE solo founder with little money, in ${language}. Base prices and channels on the real data above; when you suggest something the data doesn't show, keep it simple and plain. No invented numbers about the market.
Answer ONLY JSON:
{"title":"<the idea in max 9 words, in the plan's language>","names":["<3 short product names>"],"pitch":"<one sentence>","mvp":[{"feature":"<max 10 words>","why":"<max 14 words, from the users' words>"}],"pricing":[{"plan":"<name>","price":"<price>","why":"<max 14 words, compared with the market>"}],"landing":{"headline":"<max 9 words>","sub":"<max 25 words>","cta":"<max 4 words>","bullets":["<3 bullets, max 10 words>"]},"firstUsers":[{"where":"<a real place: a channel, community or the reviews of an app>","how":"<max 18 words>"}],"stack":["<4-6 simple tools to build and launch it>"],"week":["<7 items, one per day in order, max 14 words each, without a \"Day 1:\" prefix>"],"prompt":"<a ready-to-paste prompt, in the plan's language, to ask an AI coding tool to build the first version: the product, the 4-5 MVP features, the screens, and a simple stack. Max 180 words>"}
mvp: 4-5 items. pricing: 2 plans. firstUsers: 4 items.`;
	let res = await messages(env.IDEAS_MODEL || 'claude-haiku-5-5', prompt, 2600, 70000);
	if (res.status === 404) res = await messages(env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', prompt, 2600, 90000);
	if (!res.ok) return null;
	try {
		const txt: string = ((await res.json()).content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('');
		const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
		const arr = (x: unknown, n: number) => (Array.isArray(x) ? x.slice(0, n) : []);
		const str = (x: unknown, n: number) => String(x ?? '').slice(0, n);
		const plan: StartPlan = {
			key: cacheKey,
			at: new Date().toISOString(),
			title: str(j.title, 90) || src.title,
			ask: src.ask,
			market,
			names: arr(j.names, 3).map((x) => str(x, 40)),
			pitch: str(j.pitch, 220),
			mvp: arr(j.mvp, 5).map((x: any) => ({ feature: str(x?.feature, 90), why: str(x?.why, 140) })),
			pricing: arr(j.pricing, 3).map((x: any) => ({ plan: str(x?.plan, 40), price: str(x?.price, 40), why: str(x?.why, 140) })),
			landing: { headline: str(j.landing?.headline, 90), sub: str(j.landing?.sub, 220), cta: str(j.landing?.cta, 40), bullets: arr(j.landing?.bullets, 3).map((x) => str(x, 90)) },
			firstUsers: arr(j.firstUsers, 5).map((x: any) => ({ where: str(x?.where, 80), how: str(x?.how, 160) })),
			stack: arr(j.stack, 6).map((x) => str(x, 90)),
			week: arr(j.week, 7).map((x) => str(x, 140)),
			prompt: str(j.prompt, 1600)
		};
		if (!plan.mvp.length) return null;
		await writeMeta(cacheKey, plan);
		return plan;
	} catch {
		return null;
	}
}
