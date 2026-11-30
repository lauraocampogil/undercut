// The founder's own story, written up as a short case study. Only from what the founder answered: Claude orders and
// translates it, it never adds numbers or facts. Haiku, one call per story (a few cents).
import * as env from '$app/env/private';
import { messages } from './claude-api.ts';
import type { FounderStory } from './public.ts';

type Answers = Omit<FounderStory, 'at' | 'ws' | 'written'>;

export async function writeStory(app: { name: string; genre: string }, a: Answers): Promise<FounderStory['written']> {
	const prompt = `A founder answered questions about their product "${app.name}" (${app.genre}). Write a short case study from ONLY these answers. Do not add any number, fact, tool or claim that is not in the answers. If an answer is empty, skip it. Plain, concrete, no hype, no emojis. Never guess the founder's gender: use their name, "the founder" or the product's name.

Founder: ${a.name}
Revenue (as declared by the founder): ${a.revenue || '—'}
How it started: ${a.started || '—'}
The first users: ${a.firstUsers || '—'}
What makes it grow now: ${a.growth || '—'}
Stack and tools: ${a.stack || '—'}
Advice for someone starting: ${a.advice || '—'}

Reply with JSON only:
{"en":{"headline":"<max 12 words: how ${app.name} got its users or revenue, from the answers>","story":["<paragraph: how it started>","<paragraph: the first users>","<paragraph: what makes it grow now, and the advice>"]},"fr":{...same keys, in French...},"es":{...same keys, in Spanish...}}`;
	let res = await messages(env.IDEAS_MODEL || 'claude-haiku-5-5', prompt, 1800, 60000);
	if (res.status === 404) res = await messages(env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', prompt, 1800, 90000);
	if (!res.ok) return null;
	try {
		const txt: string = ((await res.json()).content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('');
		const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)) as Record<string, { headline?: unknown; story?: unknown }>;
		const one = (l: string) => {
			const c = j[l];
			const story = Array.isArray(c?.story) ? c.story.map((x) => String(x).slice(0, 900)).filter(Boolean).slice(0, 4) : [];
			return { headline: String(c?.headline ?? '').slice(0, 120), story };
		};
		const out = { en: one('en'), fr: one('fr'), es: one('es') };
		return out.en.headline && out.en.story.length ? out : null;
	} catch {
		return null;
	}
}
