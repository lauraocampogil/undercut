// "Your app": the founder's own product and its marketing plan. The plan is built from what really works for the
// apps around it (their breakdowns: channels, what they post, how they charge) and from what the founder's own users
// love and hate in their reviews. One account = one app. The plan is made by Haiku (a few cents) and kept.
import * as env from '$app/env/private';
import { readData, writeData } from './store.ts';
import { analyze, resolveProduct, count } from './reviewdb.ts';
import { getProduct, indexAnalysis, productSlug, researchOf } from './public.ts';
import { messages } from './claude-api.ts';
import { moneyOf } from './money.ts';

export type MyApp = { slug: string; name: string; icon: string; genre: string; input: string; at: string };
export type Plan = {
	at: string;
	lang: string;
	positioning: string;
	message: string[];
	channels: { channel: string; why: string; tactics: string[]; cadence: string; from: string | null }[];
	posts: { hook: string; format: string }[];
	month: string[];
	measure: string[];
	prompt: string;
};

export const myApp = () => readData<MyApp | null>('my-app.json', null);
export const myPlan = () => readData<Plan | null>('my-plan.json', null);

const reading = new Map<string, Promise<unknown>>();
/** Set the account's app from a link or a name. Reads it (reviews, competitors) if it isn't in Undercut yet. */
export async function setMyApp(input: string): Promise<MyApp | null> {
	const app = await resolveProduct(input).catch(() => null);
	if (!app) return null;
	const slug = productSlug(app);
	const me: MyApp = { slug, name: app.name, icon: app.icon, genre: app.genre, input, at: new Date().toISOString() };
	writeData('my-app.json', me);
	writeData('my-plan.json', null);
	if (!(await getProduct(slug).catch(() => null)) && !reading.has(slug)) {
		const job = analyze(input, app)
			.then((a) => indexAnalysis(a))
			.catch((e) => console.warn('[my app]', (e as Error).message))
			.finally(() => reading.delete(slug));
		reading.set(slug, job);
	}
	return me;
}
/** Set the account's app from one of its verified apps (already in Undercut). */
export async function setMyAppFromSlug(slug: string): Promise<MyApp | null> {
	const row = await getProduct(slug).catch(() => null);
	const app = row?.analysis?.main?.app;
	if (!app) return null;
	const me: MyApp = { slug, name: app.name, icon: app.icon, genre: app.genre, input: slug, at: new Date().toISOString() };
	writeData('my-app.json', me);
	writeData('my-plan.json', null);
	writeData('my-week.json', null);
	return me;
}
export const isReading = (slug: string) => reading.has(slug);
export const clearMyApp = () => (writeData('my-app.json', null), writeData('my-plan.json', null), writeData('my-week.json', null));

/** The marketing plan, from the breakdowns of the apps around it and its own reviews. */
export async function makePlan(lang: string): Promise<Plan | null> {
	const me = myApp();
	if (!me) return null;
	const p = await getProduct(me.slug);
	if (!p) return null;
	const a = p.analysis;
	const themes = a.themes.filter((t) => t.kind !== 'reliability');
	const top = (type: 'praise' | 'complaint') =>
		themes
			.filter((t) => t.type === type)
			.map((t) => ({ label: t.label, n: count(a.main, t.id) }))
			.filter((t) => t.n > 0)
			.sort((x, y) => y.n - x.n)
			.slice(0, 5);
	// what works for the apps around it: their research (made now if missing, a few cents each)
	const around = await Promise.all(
		a.competitors.slice(0, 3).map(async (c) => {
			const slug = productSlug(c.app);
			const cp = await getProduct(slug).catch(() => null);
			const r = cp ? (cp.research ?? (await researchOf(slug).catch(() => null))) : null;
			const l = (r as { l?: { en: { channels: { channel: string; what: string }[]; growth: { text: string }[]; thesis: string } } } | null)?.l?.en;
			return { name: c.app.name, channels: l?.channels ?? [], growth: l?.growth.slice(0, 3).map((g) => g.text) ?? [], thesis: l?.thesis ?? '', detected: cp?.breakdown?.marketing.map((m) => m.channel) ?? [] };
		})
	);
	const money = await moneyOf([a.main.app, ...a.competitors.map((c) => c.app)]).catch(() => null);
	const own = p.breakdown;
	const language = ({ en: 'English', fr: 'French', es: 'Spanish' } as Record<string, string>)[lang] ?? 'English';
	const prompt = `You are a growth marketer for small app founders. Write a concrete marketing plan for "${me.name}" (${me.genre}), in ${language}.

What its users LOVE (from its reviews, use their words for the message):
${top('praise').map((x) => `- ${x.label} (${x.n} reviews)`).join('\n') || '- (unknown)'}
What its users HATE (fix or address it in the message):
${top('complaint').map((x) => `- ${x.label} (${x.n} reviews)`).join('\n') || '- (unknown)'}
Its own channels today: ${own?.marketing.map((m) => m.channel).join(', ') || 'none found'}. Its pricing: ${own?.pricing.price ?? own?.pricing.iap ?? 'free'}.

What works for similar apps (real, from public sources):
${around.map((x) => `- ${x.name}: ${x.thesis}\n  Channels: ${x.channels.map((c) => `${c.channel}: ${c.what}`).join(' | ') || x.detected.join(', ') || 'unknown'}\n  Growth: ${x.growth.join(' | ') || 'unknown'}`).join('\n')}
How the market charges: ${(money?.apps ?? []).map((m) => `${m.name}: ${m.charges ?? 'unknown'} ${m.price ?? m.iap ?? ''}`).join('; ')}

Rules: base every channel on what works for the similar apps above (say which app it comes from), adapted to a solo founder with little money. Concrete tactics (what to post, where, how often), no generic advice, no invented numbers.
Answer with JSON only:
{"positioning":"<one sentence, max 30 words: for who, what, unlike whom>","message":["<3 benefits in the users' words>"],"channels":[{"channel":"<name>","why":"<max 20 words: it works for X because...>","from":"<app it comes from or null>","tactics":["<3 concrete actions>"],"cadence":"<how often>"}],"posts":[{"hook":"<a first line that stops the scroll>","format":"<e.g. 15s TikTok, carousel, Reddit post>"}],"month":["<week 1>","<week 2>","<week 3>","<week 4>"],"measure":["<3 numbers to watch each week>"],"prompt":"<a ready-to-paste prompt, in English, to ask an AI to write the first 10 posts for the best channel, with the app's message>"}
channels: 3. posts: 6.`;
	let res = await messages(env.IDEAS_MODEL || 'claude-haiku-5-5', prompt, 3500, 90000);
	if (res.status === 404) res = await messages(env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', prompt, 3500, 120000);
	if (!res.ok) return null;
	try {
		const txt: string = ((await res.json()).content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('');
		const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
		const str = (x: unknown, n: number) => String(x ?? '').slice(0, n);
		const arr = (x: unknown, n: number) => (Array.isArray(x) ? x.slice(0, n) : []);
		const plan: Plan = {
			at: new Date().toISOString(),
			lang,
			positioning: str(j.positioning, 420),
			message: arr(j.message, 3).map((x) => str(x, 160)),
			channels: arr(j.channels, 3).map((c: any) => ({ channel: str(c?.channel, 40), why: str(c?.why, 200), from: c?.from ? str(c.from, 60) : null, tactics: arr(c?.tactics, 4).map((t) => str(t, 200)), cadence: str(c?.cadence, 80) })),
			posts: arr(j.posts, 6).map((x: any) => ({ hook: str(x?.hook, 200), format: str(x?.format, 60) })),
			month: arr(j.month, 4).map((x) => str(x, 240)),
			measure: arr(j.measure, 3).map((x) => str(x, 120)),
			prompt: str(j.prompt, 1500)
		};
		if (!plan.channels.length) return null;
		writeData('my-plan.json', plan);
		return plan;
	} catch {
		return null;
	}
}
