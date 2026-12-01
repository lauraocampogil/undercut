// "The walkthrough" of a breakdown, like the App Breakdown show: the app screen by screen, in the order people use it,
// each moment a short lesson with a verdict (copy it / avoid it). The AI looks at the real screenshots of the store page
// (we can't install the app): it only says what it sees on them, nothing about screens it doesn't have.
import * as env from '$app/env/private';

export type Moment = { i: number; title: string; text: string; verdict: 'copy' | 'avoid' };
export type WalkLang = { intro: string; moments: Moment[] };
export type Walkthrough = { at: string; v: number; screens: string[]; l: Record<'en' | 'fr' | 'es', WalkLang> };
export const WALK_VERSION = 1;

export async function makeWalkthrough(app: { name: string; genre: string }, screens: string[]): Promise<Walkthrough | null> {
	const shots = screens.filter((s) => /^https:\/\//.test(s)).slice(0, 8);
	if (shots.length < 2) return null;
	const prompt = `You are an app designer who makes "App Breakdown" videos: you walk through an app screen by screen, in the order people use it, and for each moment you say what to learn from it or what is a rough edge.
These are the ${shots.length} real screenshots of the store page of "${app.name}" (${app.genre}), numbered 0 to ${shots.length - 1} in the order given.
Write the walkthrough:
- Order the moments as a user meets them (first screen, onboarding, paywall, home, the main feature, what makes you come back, sharing...). Only what you can SEE on these screenshots: never invent a screen, a price or a feature that isn't visible.
- 5 to 8 moments. Each one: the screenshot number, a title that is the lesson itself (max 8 words, like "Your whole year in one screen", "An ask framed as a gift", "Way too many things at once"), 1-2 short sentences that say what the screen does and why it works or not (concrete: what you see), and a verdict: "copy" (a good idea to copy) or "avoid" (a rough edge). Be honest: include at least one "avoid" when there is something to criticise.
- intro: one sentence in the show's style: "There's a lot to learn from it, like …. There are also some rough edges, like …."
Write it in English, French and Spanish (same moments, same order).
Answer ONLY JSON: {"en":{"intro":"...","moments":[{"i":0,"title":"...","text":"...","verdict":"copy"}]},"fr":{...},"es":{...}}`;
	const content = [...shots.map((url) => ({ type: 'image', source: { type: 'url', url } })), { type: 'text', text: prompt }];
	const call = (model: string) =>
		fetch('https://api.anthropic.com/v1/messages', {
			method: 'POST',
			headers: { 'x-api-key': env.ANTHROPIC_API_KEY ?? '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
			signal: AbortSignal.timeout(120_000),
			body: JSON.stringify({ model, max_tokens: 6000, thinking: { type: 'disabled' }, messages: [{ role: 'user', content }] })
		});
	let res = await call(env.ANTHROPIC_MODEL || 'claude-sonnet-5-5');
	if (!res.ok) res = await call(env.IDEAS_MODEL || 'claude-haiku-5-5');
	if (!res.ok) throw new Error(`walkthrough ${res.status}: ${(await res.text()).slice(0, 200)}`);
	const j = (await res.json()) as { content: { type: string; text?: string }[] };
	const txt = j.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('');
	let out: any;
	try {
		out = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
	} catch {
		return null;
	}
	const one = (x: any): WalkLang => ({
		intro: String(x?.intro ?? '').slice(0, 400),
		moments: (Array.isArray(x?.moments) ? x.moments : [])
			.map((m: any) => ({ i: Number(m?.i), title: String(m?.title ?? '').slice(0, 90), text: String(m?.text ?? '').slice(0, 360), verdict: m?.verdict === 'avoid' ? 'avoid' : 'copy' }) as Moment)
			.filter((m: Moment) => Number.isInteger(m.i) && m.i >= 0 && m.i < shots.length && m.title)
			.slice(0, 8)
	});
	const en = one(out?.en);
	if (en.moments.length < 3) return null;
	return { at: new Date().toISOString(), v: WALK_VERSION, screens: shots, l: { en, fr: out?.fr ? one(out.fr) : en, es: out?.es ? one(out.es) : en } };
}
