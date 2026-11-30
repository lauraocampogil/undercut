// What people ask for on public forums about a topic: "I wish there was an app that…", "is there an app for…".
// Every sentence is a real one from the forum, with its link (the AI only picks and translates). One search per topic, kept 30 days.
import * as env from '$app/env/private';
import { readMeta, writeMeta } from './public.ts';

export type RedditAsk = { text: string; tr: Record<'en' | 'fr' | 'es', string>; url: string; sub: string };
export type RedditAsks = { at: string; topic: string; asks: RedditAsk[] };


const key = (topic: string) => `asks-${topic.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)}`;
const making = new Map<string, Promise<RedditAsks | null>>();

/** Cached asks for a topic; when missing or old they are searched in the background (the caller never waits). */
// reddit.com blocks the AI's web search and its API needs an account and a commercial licence: for now the asks come
// from Hacker News (public API, no account). Reddit can be added later through its official API.
const ENABLED = true;
export async function redditAsksOf(topic: string): Promise<RedditAsks | null> {
	if (!ENABLED || !topic.trim()) return null;
	const k = key(topic);
	const hit = await readMeta<RedditAsks | null>(k, null).catch(() => null);
	if (hit && Date.now() - Date.parse(hit.at) < 30 * 864e5) return hit;
	if (!making.has(k) && env.ANTHROPIC_API_KEY) {
		making.set(
			k,
			search(topic)
				.then(async (r) => (await writeMeta(k, r), r))
				.catch((e) => (console.warn('[reddit asks]', (e as Error).message), null))
				.finally(() => making.delete(k))
		);
	}
	return hit;
}
export const isSearchingReddit = (topic: string) => making.has(key(topic));

const NEED = /(i wish|wish (there was|there were|there's|someone would|i had|i could find)|(i'd|i would) love (an?|some|something)|i want (an?|something)|someone should (build|make)|if only (there|someone)|always forget|never found an? (app|tool|good)|still looking for|haven't found an? (app|tool|good)|the one thing i want|is there (an?|any) (app|tool|service|website|site)|looking for an? (app|tool|service|way)|would (happily |gladly )?pay for|i need an? (app|tool|way)|(does )?anyone know (of )?an? (app|tool)|recommend an? (app|tool)|why (is there|isn't there) no|there should be an? (app|tool)|can't find an? (app|tool)|i'd pay)/i;
const strip = (h: string) => h.replace(/<p>/g, ' ').replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&#x2F;/g, '/').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const ask = async (prompt: string, max: number) => {
	const { messages, textOf } = await import('./claude-api.ts');
	let res = await messages(env.IDEAS_MODEL || 'claude-haiku-5-5', prompt, max, 60000);
	if (res.status === 404) res = await messages(env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', prompt, max, 90000);
	if (!res.ok) throw new Error(`asks ${res.status}`);
	const txt = textOf(await res.json());
	return JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
};

/** Public forums (Hacker News, free public API, no account): sentences where people say they need something on the topic. */
export async function search(topic: string): Promise<RedditAsks> {
	// 1. short English searches for the topic
	const q = await ask(`Topic: "${topic}". Give 3 short English search queries (2-4 words each) that people would use when talking about this need on a forum (e.g. for "app de lista de la compra": "grocery list app", "shopping list", "forget groceries"). Answer ONLY with JSON: {"q":["...","...","..."]}`, 200).catch(() => ({ q: [topic] }));
	const queries: string[] = (Array.isArray(q?.q) ? q.q : [topic]).map((x: unknown) => String(x).slice(0, 60)).filter(Boolean).slice(0, 3);
	// 2. Hacker News comments and "Ask HN" posts of the last 3 years that express a need
	const since = Math.floor(Date.now() / 1000) - 3 * 365 * 864e2;
	const hits = (
		await Promise.all(
			queries.flatMap((x) => [`${x} wish`, `${x} looking for`, x]).flatMap((x) =>
				['comment', 'ask_hn'].map((tag) =>
					fetch(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(x)}&tags=${tag}&hitsPerPage=50&numericFilters=created_at_i>${since}`, { signal: AbortSignal.timeout(10000) })
						.then((r) => (r.ok ? r.json() : { hits: [] }))
						.then((j) => (j.hits ?? []) as any[])
						.catch(() => [])
				)
			)
		)
	).flat();
	const seen = new Set<string>();
	const hn = hits
		.map((h) => ({ id: `hn${h.objectID}`, text: strip(h.comment_text ?? `${h.title ?? ''} ${h.story_text ?? ''}`), url: `https://news.ycombinator.com/item?id=${h.objectID}`, src: 'Hacker News' }))
		.filter((c) => c.text.length >= 30 && NEED.test(c.text) && !seen.has(c.id) && seen.add(c.id))
		.map((c) => {
			// keep the sentence that says the need (with a little context), not the whole comment
			const m = c.text.match(NEED)!;
			const start = Math.max(0, c.text.lastIndexOf('. ', m.index!) + 1);
			return { ...c, text: c.text.slice(start, start + 240).trim() };
		});
	// Software Recommendations (Stack Exchange): every question there is someone asking for an app that does X
	const se = (
		await Promise.all(
			queries.map((x) =>
				fetch(`https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${encodeURIComponent(x)}&site=softwarerecs&pagesize=15`, { signal: AbortSignal.timeout(10000) })
					.then((r) => (r.ok ? r.json() : { items: [] }))
					.then((j) => (j.items ?? []) as any[])
					.catch(() => [])
			)
		)
	)
		.flat()
		.map((q) => ({ id: `se${q.question_id}`, text: strip(String(q.title ?? '')), url: String(q.link ?? ''), src: 'Software Recommendations' }))
		.filter((c) => c.text.length >= 15 && /^https:\/\/softwarerecs\.stackexchange\.com\//.test(c.url) && !seen.has(c.id) && seen.add(c.id));
	const cands = [...se.slice(0, 20), ...hn.slice(0, 25)];
	if (!cands.length) return { at: new Date().toISOString(), topic, asks: [] };
	// 3. keep the ones really about this topic, and translate them
	const j = await ask(`Topic: "${topic}". Below are real forum sentences (id: text). Keep ONLY the ones where a person asks for, needs or wishes for something SPECIFICALLY about this topic (not a nearby topic, not a developer promoting their own app). When unsure, drop it. At most 6, clearest first.
${cands.map((c) => `${c.id}: ${c.text}`).join('\n')}

Answer ONLY with JSON: {"keep":[{"id":"<id>","fr":"<French translation>","es":"<Spanish translation>"}]}. If none fits, {"keep":[]}.`, 2500);
	const byId = new Map(cands.map((c) => [c.id, c]));
	const asks: RedditAsk[] = (Array.isArray(j?.keep) ? j.keep : [])
		.map((k: any) => {
			const c = byId.get(String(k?.id));
			if (!c) return null; // only sentences that really came from the forum
			const fr = String(k?.fr ?? '').slice(0, 300) || c.text;
			const es = String(k?.es ?? '').slice(0, 300) || c.text;
			return { text: c.text, tr: { en: c.text, fr, es }, url: c.url, sub: c.src };
		})
		.filter((x: RedditAsk | null): x is RedditAsk => Boolean(x))
		.slice(0, 6);
	return { at: new Date().toISOString(), topic, asks };
}
