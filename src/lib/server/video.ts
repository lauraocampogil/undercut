// The daily YouTube video: a real app breakdown, narrated, no faces (like the case-study channels Laura likes).
// Undercut picks the app and writes the script here; a GitHub Action (tools/video/make.mjs) turns it into the video
// (slides + free Kokoro voice + ffmpeg) and schedules it on YouTube through Postiz. One video every 3 days: the new breakdown.
//  · the script: written by the cheap model ONLY from the research and the reviews (one call per video, cached)
import { messages, textOf } from './claude-api.ts';
import { cardsOf, getProduct, readMeta, writeMeta } from './public.ts';
import { count } from './reviewdb.ts';
import { brussels } from './marketing.ts';
import { siteUrl } from './mails.ts';
import { esc, cut } from './social.ts';

export type Scene = { say: string; kind: 'title' | 'points' | 'figure' | 'quote' | 'text' | 'end'; heading: string; points?: string[]; figure?: string; sub?: string };
export type VideoPlan = { day: string; slug: string; app: { name: string; icon: string; genre: string }; title: string; description: string; tags: string[]; scenes: Scene[] };

const MODEL = 'claude-haiku-4-5';

/** The app of a day: a video every 3 days, with each new breakdown (they come out every 3 days).
 *  The day's choice is kept, so every call that day gets the same video; no new breakdown = no video that day. */
async function slugOf(day: string): Promise<string | null> {
	const fixed = await readMeta<string>(`video-day-${day}`, '').catch(() => '');
	if (fixed) return fixed;
	const done = await readMeta<string[]>('video-done', []).catch(() => [] as string[]);
	const { allEpisodes } = await import('./episodes.ts');
	const fresh = (await allEpisodes().catch(() => [])).at(-1);
	if (!fresh || done.includes(fresh.slug) || Date.now() - Date.parse(fresh.at) > 3 * 864e5) return null;
	const r = (await cardsOf([fresh.slug]).catch(() => []))[0]?.research?.l?.en;
	if (!r?.why?.length) return null;
	await writeMeta(`video-day-${day}`, fresh.slug);
	await writeMeta('video-done', [...done, fresh.slug].slice(-500));
	return fresh.slug;
}

/** The facts the script may use: the research (with its sources) and the top complaints from real reviews. */
async function factsOf(slug: string) {
	const card = (await cardsOf([slug]).catch(() => []))[0];
	const p = await getProduct(slug).catch(() => null);
	const r = card?.research?.l?.en;
	if (!card || !r) return null;
	const main = p?.analysis.main;
	const complaints = main
		? p!.analysis.themes.filter((t) => t.type === 'complaint').map((t) => ({ label: t.label, n: count(main, t.id) })).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 4)
		: [];
	const quotes = (main?.reviews ?? []).filter((v) => v.stars <= 2 && v.text.length > 40 && v.text.length < 220).slice(0, 3).map((v) => v.text);
	return {
		app: { name: card.app.name, icon: card.app.icon, genre: card.app.genre },
		traction: card.traction,
		founded: card.research?.founded ?? null,
		thesis: r.thesis, summary: r.summary,
		why: r.why.map((f) => f.text), money: r.money.map((f) => f.text), growth: r.growth.map((f) => f.text),
		channels: r.channels.map((c) => `${c.channel}: ${c.what}`), playbook: r.playbook,
		revenue: r.revenue?.text ?? null, team: r.team?.text ?? null,
		complaints, quotes
	};
}

async function writeScript(f: NonNullable<Awaited<ReturnType<typeof factsOf>>>) {
	const prompt = `You write the narration of a YouTube case study, like the channels "Starter Story" or "App Breakdown": calm, clear, a story, no hype.
The app: ${f.app.name} (${f.app.genre}).
Use ONLY these facts. Never invent a number, a date, a name or a quote. If a fact is an estimate, say it is an estimate.
FACTS (JSON):
${JSON.stringify(f).slice(0, 9000)}

Write 9 to 12 scenes, 450 to 650 words of narration in total (3 to 4 minutes):
1. a hook (why this app is interesting, with its most striking real fact), 2. what it is, 3-4. how it makes money,
5-6. how it grew and its marketing, 7. why it works, 8. what its users hate (from the complaints and quotes), 9. the gap a new app could take,
last: "Undercut breaks down a new app every 3 days. The full breakdown, with the reviews, is free on getundercut.app."
Each scene: "say" (the narration, 1-4 sentences, spoken English, no lists, no emojis), "kind" (title | points | figure | quote | text | end),
"heading" (max 7 words, shown on screen), and when useful "points" (2-3 items, max 9 words each), "figure" (a real number from the facts, e.g. "$40K/month"), "sub" (max 10 words).
Also "title": a YouTube title, max 70 characters, curiosity but true (e.g. "How a tiny app makes $40K a month from …"); "description": 2 short paragraphs; "tags": 8 lowercase tags.
Answer with JSON only: {"title":"","description":"","tags":[],"scenes":[…]}`;
	const res = await messages(MODEL, prompt, 4000, 120_000);
	if (!res.ok) throw new Error(`script ${res.status}`);
	const t = textOf(await res.json());
	const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)) as { title: string; description: string; tags: string[]; scenes: Scene[] };
	if (!j.scenes?.length) throw new Error('empty script');
	return j;
}

/** Today's video plan (script + scenes), cached per app so it is written once. */
export async function videoPlan(day = brussels().day): Promise<VideoPlan | null> {
	const slug = await slugOf(day);
	if (!slug) return null;
	const cached = await readMeta<VideoPlan | null>(`video-plan-${slug}`, null).catch(() => null);
	if (cached) return { ...cached, day };
	const f = await factsOf(slug);
	if (!f) return null;
	const s = await writeScript(f);
	const plan: VideoPlan = {
		day, slug, app: f.app,
		title: cut(s.title, 95),
		description: `${s.description}\n\nFull breakdown (free): ${siteUrl()}/p/${slug}\nUndercut breaks down a new app every 3 days: ${siteUrl()}\n\nRevenue figures marked as estimates are estimates. Sources are listed on the breakdown page.`,
		tags: (s.tags ?? []).slice(0, 12),
		scenes: s.scenes.slice(0, 14)
	};
	await writeMeta(`video-plan-${slug}`, plan);
	return plan;
}

// ── Slides (16:9, 1920×1080), same look as the social posts ─────────────────────────────────────────────────────
export function sceneHtml(s: Scene, plan: VideoPlan, i: number, font: string) {
	const dark = s.kind === 'title' || s.kind === 'end';
	const bg = dark ? '#0d0d0d' : '#ececea';
	const ink = dark ? '#fff' : '#0d0d0d';
	const muted = dark ? '#9a9ba0' : '#6b6c70';
	const body =
		s.kind === 'title'
			? `${plan.app.icon ? `<img src="${esc(plan.app.icon)}" style="width:180px;height:180px;border-radius:40px">` : ''}<h1>${esc(s.heading)}</h1>${s.sub ? `<p class="m">${esc(s.sub)}</p>` : ''}`
			: s.kind === 'figure'
				? `<p class="k">${esc(s.heading)}</p><div class="fig">${esc(s.figure ?? '')}</div>${s.sub ? `<p class="m">${esc(s.sub)}</p>` : ''}`
				: s.kind === 'points'
					? `<h2>${esc(s.heading)}</h2><div class="card">${(s.points ?? []).map((p, n) => `<div class="row"><span class="n">${n + 1}</span><span>${esc(p)}</span></div>`).join('')}</div>`
					: s.kind === 'quote'
						? `<p class="k">${esc(s.heading)}</p><div class="card q">“${esc(s.sub ?? s.points?.[0] ?? '')}”</div>`
						: s.kind === 'end'
							? `<h1>${esc(s.heading)}</h1><p class="m">getundercut.app</p>`
							: `<h2>${esc(s.heading)}</h2>${s.sub ? `<p class="m">${esc(s.sub)}</p>` : ''}`;
	return `<!doctype html><html><head><meta charset="utf-8"><style>${font}
*{box-sizing:border-box;margin:0;padding:0}html,body{width:1920px;height:1080px}
body{background:${bg};color:${ink};font-family:J,system-ui,sans-serif;padding:90px 130px;display:flex;flex-direction:column;-webkit-font-smoothing:antialiased}
.top{display:flex;justify-content:space-between;font-size:30px;font-weight:700;color:${muted}}.top b{color:${ink};font-weight:800;letter-spacing:-.02em}
.b{flex:1;display:flex;flex-direction:column;justify-content:center;gap:40px}
h1{font-size:110px;line-height:1.04;letter-spacing:-.04em;font-weight:800;max-width:1500px}
h2{font-size:84px;line-height:1.08;letter-spacing:-.035em;font-weight:800;max-width:1500px}
.k{font-size:40px;font-weight:700;color:${muted}}.m{font-size:44px;color:${muted};font-weight:500;max-width:1400px}
.fig{font-size:220px;font-weight:800;letter-spacing:-.05em;line-height:1;color:#2f9e44}
.card{background:${dark ? '#1b1b1d' : '#fff'};border-radius:36px;padding:50px 60px;display:flex;flex-direction:column;gap:34px;max-width:1500px}
.row{display:flex;gap:30px;align-items:center;font-size:52px;font-weight:600}.n{flex:none;width:76px;height:76px;border-radius:22px;background:${ink};color:${bg};display:flex;align-items:center;justify-content:center;font-size:38px;font-weight:800}
.q{font-size:58px;line-height:1.35;font-weight:600}
</style></head><body><div class="top"><b>undercut</b><span>${esc(plan.app.name)} · ${i + 1}/${plan.scenes.length}</span></div><div class="b">${body}</div></body></html>`;
}

/** The thumbnail (1280×720): the app icon, a short hook, the brand. */
export function thumbHtml(plan: VideoPlan, font: string) {
	const fig = plan.scenes.find((s) => s.kind === 'figure')?.figure;
	return `<!doctype html><html><head><meta charset="utf-8"><style>${font}*{margin:0;padding:0;box-sizing:border-box}html,body{width:1280px;height:720px}
body{background:#0d0d0d;color:#fff;font-family:J,sans-serif;display:flex;align-items:center;gap:60px;padding:70px}
img{width:300px;height:300px;border-radius:66px;flex:none}h1{font-size:96px;line-height:1;letter-spacing:-.045em;font-weight:800}.g{color:#7ee08f}p{font-size:34px;color:#9a9ba0;margin-top:22px;font-weight:700}</style></head>
<body>${plan.app.icon ? `<img src="${esc(plan.app.icon)}">` : ''}<div><h1>${esc(cut(plan.app.name, 22))}${fig ? `<br><span class="g">${esc(fig)}</span>` : ''}</h1><p>undercut · app breakdown</p></div></body></html>`;
}
