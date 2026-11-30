// Starter-Story-style research: what public sources (founder interviews, articles, the product's own blog, podcasts)
// say about how a product makes money, how it grew and what it does exactly on each channel. Claude searches the web
// and every fact must come with the page it comes from: a fact whose link wasn't in the search results is dropped.
// One call per product (a few searches), cached on the product and refreshed every 30 days.
import * as env from '$app/env/private';

export type Fact = { text: string; src: string[] };
export type ResearchLang = { thesis: string; why: Fact[]; playbook: string[]; summary: string; money: Fact[]; growth: Fact[]; channels: { channel: string; what: string; src: string[] }[]; revenue: Fact | null; team: Fact | null };
export type Research = { at: string; founded: string | null; sources: { url: string; title: string }[]; l: Record<'en' | 'fr' | 'es', ResearchLang> | null };

type Block = { type: string; text?: string; content?: { type: string; url?: string; title?: string }[] };

export async function call(body: object) {
	const res = await fetch('https://api.anthropic.com/v1/messages', {
		method: 'POST',
		headers: { 'x-api-key': env.ANTHROPIC_API_KEY ?? '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
		signal: AbortSignal.timeout(150_000),
		body: JSON.stringify({ ...body, thinking: { type: 'disabled' } })
	});
	if (!res.ok) throw new Error(`research ${res.status}: ${(await res.text()).slice(0, 300)}`);
	return (await res.json()) as { content: Block[]; stop_reason: string };
}

export async function research(app: { name: string; genre: string; seller?: string; domain?: string | null }): Promise<Research> {
	const prompt = `Research the product "${app.name}" (${app.genre}${app.seller ? `, made by ${app.seller}` : ''}${app.domain ? `, website ${app.domain}` : ''}) like a Starter Story case study, using web search.
Look for: founder interviews, podcasts, articles, the product's own blog and pricing page, Indie Hackers / Starter Story / TrustMRR pages, press, agency case studies about its ads or UGC, its social media profiles.
Find, ONLY when a source says it:
- how it makes money (plans, prices, business model)
- how it grew (first users, launches, what worked)
- what it does exactly on each marketing and social media channel: the kind of content, the format, how often, one real example, the audience size with its date when a source gives it, whether it uses UGC (user-generated videos, creators, ambassadors, influencers: who, how many, what format), paid ads (which networks, what the ads show), partnerships, and a link to a real example post or campaign when a source shows one (e.g. "TikTok: 15-second videos of users' results with a text hook, posted daily, 6.9M followers (2026)", "SEO: 300 blog posts on training plans", "affiliate program paying 30%"), not just the channel name
- revenue figures (revenue, MRR, ARR, or a revenue estimate by a named firm like Sensor Tower), with the date and who reported it. User or subscriber counts are NOT revenue: put them in growth
- who founded it, when, team size

Then, like the YouTube show "App Breakdown", explain WHY it works:
- thesis: ONE short sentence (max 18 words), the single strongest reason this app works, like a video title (e.g. "Runna sold a PDF before building the app")
- why: the 3 reasons it works, each one a sourced fact
- playbook: 4 concrete steps another small founder can copy for their own app (imperative, specific, based on the facts above; these are advice, no URL needed)

Rules: never guess or estimate facts. Every item needs the URL(s) of the page(s) it comes from, copied exactly from the search results. Skip what you can't source. Short, concrete sentences.
Write the result in English, French and Spanish.
Your final answer must be JSON only:
{"founded":"<year or null>","en":{"thesis":"...","why":[{"text":"...","src":["https://..."]}],"playbook":["...","...","...","..."],"summary":"<1-2 sentences: what it is and the most interesting thing about how it makes money or grew>","money":[{"text":"...","src":["https://..."]}],"growth":[{"text":"...","src":["https://..."]}],"channels":[{"channel":"TikTok","what":"...","src":["https://..."]}],"revenue":{"text":"<max 16 words: the most reliable revenue figure, its date and who reported it, e.g. \"~$5.6M/month in-app revenue (Sensor Tower, 2026)\">","src":["https://..."]} or null (null when no source gives a revenue figure),"team":{"text":"...","src":["https://..."]} or null},"fr":{...same keys...},"es":{...same keys...}}`;
	const model = env.RESEARCH_MODEL || env.IDEAS_MODEL || 'claude-haiku-5-5';
	const tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }];
	const messages: { role: string; content: unknown }[] = [{ role: 'user', content: prompt }];
	let out = await call({ model, max_tokens: 10000, tools, messages });
	for (let i = 0; out.stop_reason === 'pause_turn' && i < 2; i++) {
		messages.push({ role: 'assistant', content: out.content });
		out = await call({ model, max_tokens: 10000, tools, messages });
	}
	const blocks = [...messages.filter((m) => m.role === 'assistant').flatMap((m) => m.content as Block[]), ...out.content];
	// the pages the search really returned: the only links a fact may cite
	const seen = new Map<string, string>();
	for (const b of blocks) if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const r of b.content) if (r.url) seen.set(r.url.replace(/\/$/, ''), r.title ?? r.url);
	const txt = out.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('');
	let j: any = null;
	try {
		j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
	} catch {
		j = null;
	}
	const used = new Set<string>();
	const srcs = (x: unknown) =>
		(Array.isArray(x) ? x : [])
			.map((u) => String(u).replace(/\/$/, ''))
			.filter((u) => seen.has(u))
			.slice(0, 3)
			.map((u) => (used.add(u), u));
	const fact = (f: any): Fact | null => {
		const src = srcs(f?.src);
		const text = String(f?.text ?? '').trim().slice(0, 400);
		return text && src.length ? { text, src } : null;
	};
	const facts = (x: unknown) => (Array.isArray(x) ? x.map(fact).filter((f): f is Fact => Boolean(f)).slice(0, 6) : []);
	const one = (c: any): ResearchLang => ({
		thesis: String(c?.thesis ?? '').slice(0, 220),
		why: facts(c?.why).slice(0, 3),
		playbook: (Array.isArray(c?.playbook) ? c.playbook : []).map((x: unknown) => String(x).slice(0, 240)).filter(Boolean).slice(0, 5),
		summary: String(c?.summary ?? '').slice(0, 400),
		money: facts(c?.money),
		growth: facts(c?.growth),
		channels: (Array.isArray(c?.channels) ? c.channels : [])
			.map((x: any) => ({ channel: String(x?.channel ?? '').replace(/\s*\(([^)]*)$/, ' ($1)').slice(0, 70), what: String(x?.what ?? '').slice(0, 450), src: srcs(x?.src) }))
			.filter((x: { channel: string; what: string; src: string[] }) => x.channel && x.what && x.src.length)
			.slice(0, 8),
		revenue: fact(c?.revenue),
		team: fact(c?.team)
	});
	const l = j?.en ? { en: one(j.en), fr: one(j.fr ?? j.en), es: one(j.es ?? j.en) } : null;
	const empty = !l || (!l.en.money.length && !l.en.growth.length && !l.en.channels.length && !l.en.revenue);
	return {
		at: new Date().toISOString(),
		founded: j?.founded && /^\d{4}$/.test(String(j.founded)) ? String(j.founded) : null,
		sources: [...used].map((url) => ({ url, title: seen.get(url) ?? url })),
		l: empty ? null : l
	};
}
