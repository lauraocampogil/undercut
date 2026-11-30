// "Your week": every week, for the account's app:
//   1. users you can steal: the new bad reviews of its competitors (real quotes) + a message and a post to reach them,
//   2. the tactic of the latest breakdown, adapted to this app,
//   3. three concrete tasks, marked done, with a number to note the result.
// The competitors' reviews are read again once a week. One Haiku call writes the messages, the tactic and the tasks.
import * as env from '$app/env/private';
import { readData, writeData } from './store.ts';
import { refresh, count } from './reviewdb.ts';
import { getProduct, indexAnalysis, productSlug } from './public.ts';
import { messages } from './claude-api.ts';
import { translateAll } from './translate.ts';
import { allEpisodes } from './episodes.ts';
import { myApp, myPlan } from './my-app.ts';

export type Quote = { text: string; stars: number; source: string; date: string };
export type Steal = { app: string; icon: string; slug: string; label: string; n: number; quotes: Quote[]; message: string; post: string };
export type Task = { id: string; text: string; post: string | null; done: boolean; result: string };
export type Week = {
	id: string;
	at: string;
	lang: string;
	steal: Steal[];
	tactic: { from: { name: string; slug: string; n: number }; title: string; why: string; steps: string[]; text: string } | null;
	tasks: Task[];
};

/** ISO week, e.g. 2026-W49 (a new week starts on Monday). */
export function weekId(d = new Date()) {
	const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
	const day = t.getUTCDay() || 7;
	t.setUTCDate(t.getUTCDate() + 4 - day);
	const y = t.getUTCFullYear();
	const w = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
	return `${y}-W${String(w).padStart(2, '0')}`;
}

export const myWeek = () => readData<Week | null>('my-week.json', null);
export const pastWeeks = () => readData<{ id: string; done: number; of: number; results: string[] }[]>('my-weeks.json', []);

let making = false;
export async function makeWeek(lang: string): Promise<Week | null> {
	if (making) return null;
	making = true;
	try {
		const me = myApp();
		if (!me) return null;
		let p = await getProduct(me.slug);
		if (!p) return null;
		// the competitors' new reviews, once a week
		if (Date.now() - Date.parse(p.updatedAt) > 6 * 864e5) {
			try {
				const fresh = await refresh(structuredClone(p.analysis));
				await indexAnalysis(fresh);
				p = (await getProduct(me.slug)) ?? p;
			} catch (e) {
				console.warn('[my week] refresh', (e as Error).message);
			}
		}
		const a = p.analysis;
		const complaints = a.themes.filter((t) => t.type === 'complaint' && t.kind !== 'reliability');
		const recent = (d: string, days: number) => Date.now() - Date.parse(d) < days * 864e5;

		// 1. users to steal: the competitors' bad reviews of the last month (or the latest ones), grouped by complaint
		let steal: Omit<Steal, 'message' | 'post'>[] = [];
		for (const c of a.competitors) {
			const bad = c.reviews.filter((r) => r.stars <= 2 && r.theme && complaints.some((t) => t.id === r.theme));
			const pool = bad.filter((r) => recent(r.date, 30)).length >= 3 ? bad.filter((r) => recent(r.date, 30)) : bad.slice(0, 40);
			const by = new Map<string, typeof pool>();
			for (const r of pool) by.set(r.theme!, [...(by.get(r.theme!) ?? []), r]);
			for (const [id, rs] of [...by.entries()].sort((x, y) => y[1].length - x[1].length).slice(0, 2)) {
				const t = complaints.find((x) => x.id === id)!;
				steal.push({ app: c.app.name, icon: c.app.icon, slug: productSlug(c.app), label: t.label, n: rs.length, quotes: rs.filter((r) => r.text.length > 30).slice(0, 2).map((r) => ({ text: r.text.replace(/\s+/g, ' ').slice(0, 240), stars: r.stars, source: r.source ?? 'appstore', date: r.date.slice(0, 10) })) });
			}
		}
		steal = steal.filter((s) => s.n >= 2).sort((x, y) => y.n - x.n).slice(0, 4);

		// 2. the latest breakdown (not this app's own)
		const eps = (await allEpisodes()).filter((e) => e.slug !== me.slug);
		const last = eps[eps.length - 1];
		const ep = last ? await getProduct(last.slug).catch(() => null) : null;
		const epL = ep?.research?.l?.en ?? null;

		const loves = a.themes.filter((t) => t.type === 'praise').map((t) => ({ label: t.label, n: count(a.main, t.id) })).filter((x) => x.n > 0).sort((x, y) => y.n - x.n).slice(0, 3);
		const plan = myPlan();
		const language = ({ en: 'English', fr: 'French', es: 'Spanish' } as Record<string, string>)[lang] ?? 'English';
		const prompt = `You help the solo founder of "${me.name}" (${me.genre}) grow this week. Write in ${language}. No hype, no invented numbers.
What its users love: ${loves.map((x) => x.label).join('; ') || 'unknown'}.
${plan ? `Its marketing plan: ${plan.positioning} Channels: ${plan.channels.map((c) => c.channel).join(', ')}.` : ''}

A) Unhappy users of its competitors this week (real bad reviews):
${steal.map((s, i) => `${i + 1}. ${s.app}: "${s.label}" (${s.n} reviews). E.g. ${s.quotes.map((q) => `"${q.text}"`).join(' ')}`).join('\n') || '(none)'}
For each one: a short message the founder can post where these users talk (Reddit, communities, social media, comments), and a social post hook. The founder can NOT reply to reviews inside another app's store page: never suggest that. No spam, helpful, honest about being the maker.

B) The latest Undercut breakdown is about ${ep?.analysis.main.app.name ?? 'an app'}: ${epL?.thesis ?? ''}
Why it works: ${(epL?.why ?? []).map((f) => f.text).join(' | ')}
What it does: ${(epL?.channels ?? []).map((c) => `${c.channel}: ${c.what}`).join(' | ')}
Adapt its best tactic to ${me.name}. The title MUST start with "${ep?.analysis.main.app.name ?? 'X'}" and say what it did, then how ${me.name} would do it (e.g. "${ep?.analysis.main.app.name ?? 'X'} grew with an ambassador program: here is how you'd do it"), why it fits this app, 3-4 concrete steps, and a ready-to-use text (post, message or page copy).

C) 3 tasks for this week, small enough for one person, based on A and B (each with a ready post or message when it helps). Never 'reply to competitors' reviews'.

JSON only:
{"steal":[{"message":"...","post":"..."}],"tactic":{"title":"...","why":"...","steps":["..."],"text":"..."},"tasks":[{"text":"<max 16 words>","post":"... or null"}]}
steal: exactly ${steal.length} items, same order.`;
		let res = await messages(env.IDEAS_MODEL || 'claude-haiku-5-5', prompt, 3500, 90000);
		if (res.status === 404) res = await messages(env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', prompt, 3500, 120000);
		if (!res.ok) return null;
		const txt: string = ((await res.json()).content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('');
		let j: any;
		try {
			j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
		} catch {
			return null;
		}
		const str = (x: unknown, n: number) => String(x ?? '').trim().slice(0, n);
		// the quotes and complaint labels in the reader's language
		const flat = steal.flatMap((s) => [s.label, ...s.quotes.map((q) => q.text)]);
		const tr = lang !== 'en' && flat.length ? await translateAll(flat, lang).catch(() => null) : null;
		let k = 0;
		const stealOut: Steal[] = steal.map((s, i) => {
			const label = tr ? tr[k++] : s.label;
			const quotes = s.quotes.map((q) => ({ ...q, text: tr ? tr[k++] : q.text }));
			return { ...s, label, quotes, message: str(j.steal?.[i]?.message, 700), post: str(j.steal?.[i]?.post, 300) };
		});
		const week: Week = {
			id: weekId(),
			at: new Date().toISOString(),
			lang,
			steal: stealOut,
			tactic: j.tactic && ep ? { from: { name: ep.analysis.main.app.name, slug: last!.slug, n: last!.n }, title: str(j.tactic.title, 160), why: str(j.tactic.why, 400), steps: (Array.isArray(j.tactic.steps) ? j.tactic.steps : []).slice(0, 4).map((x: unknown) => str(x, 240)), text: str(j.tactic.text, 1200) } : null,
			tasks: (Array.isArray(j.tasks) ? j.tasks : []).slice(0, 3).map((t: any, i: number) => ({ id: `t${i + 1}`, text: str(t?.text, 160), post: t?.post && t.post !== 'null' ? str(t.post, 700) : null, done: false, result: '' }))
		};
		// keep a line about the week that ends
		const old = myWeek();
		if (old && old.id !== week.id) writeData('my-weeks.json', [{ id: old.id, done: old.tasks.filter((t) => t.done).length, of: old.tasks.length, results: old.tasks.map((t) => t.result).filter(Boolean) }, ...pastWeeks()].slice(0, 52));
		writeData('my-week.json', week);
		return week;
	} finally {
		making = false;
	}
}

/** Mark a task done (or not) and note its result. */
export function updateTask(id: string, done: boolean, result: string) {
	const w = myWeek();
	if (!w) return;
	writeData('my-week.json', { ...w, tasks: w.tasks.map((t) => (t.id === id ? { ...t, done, result: result.slice(0, 120) } : t)) });
}
