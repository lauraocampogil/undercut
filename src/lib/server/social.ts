// Social media on autopilot: Undercut turns its own content into posts and publishes them through Laura's Postiz
// (self-hosted on Coolify) on Instagram, TikTok and X, in English.
//  · each new breakdown (every 3 days): a carousel + an X thread
//  · the idea of the day (12:00 Brussels): a 3-slide carousel
//  · the market (Mondays 10:00 Brussels): a carousel of the App Store's week
// Slides are HTML pages photographed by the server's Chromium (already in the Docker image): no new package, no AI.
// Every figure comes from Undercut's data; revenue figures that are estimates say so.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromePath, CHROME_ARGS, inChromeQueue } from './chrome.ts';
import { readMeta, writeMeta, cardsOf } from './public.ts';
import { brussels } from './marketing.ts';
import { siteUrl } from './mails.ts';

const env = process.env; // read at run time: Coolify's variables, no rebuild needed

// ── Postiz public API ──────────────────────────────────────────────────────────────────────────────────────────
// POSTIZ_API_URL = Postiz's backend URL (the NEXT_PUBLIC_BACKEND_URL of your Postiz, e.g. https://postiz.example.com/api)
// POSTIZ_API_KEY = Postiz › Settings › Developers › Public API
const base = () => {
	const u = (env.POSTIZ_API_URL ?? '').trim().replace(/\/+$/, '');
	return !u ? '' : /\/public\/v1$/.test(u) ? u : `${u}/public/v1`;
};
export const socialReady = () => Boolean(base() && env.POSTIZ_API_KEY && env.SOCIAL !== 'off');

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
	const res = await fetch(`${base()}${path}`, { ...init, headers: { Authorization: env.POSTIZ_API_KEY ?? '', ...(init.body instanceof FormData ? {} : { 'content-type': 'application/json' }), ...(init.headers ?? {}) }, signal: AbortSignal.timeout(60_000) });
	if (!res.ok) throw new Error(`Postiz ${path} ${res.status}: ${(await res.text()).slice(0, 300)}`);
	return (await res.json()) as T;
}

type Channel = { id: string; kind: 'x' | 'instagram' | 'tiktok'; type: string; name: string };
type RawIntegration = { id: string; name?: string; profile?: string; identifier?: string; providerIdentifier?: string; disabled?: boolean };

/** The channels connected in Postiz that Undercut posts to (X, Instagram, TikTok). */
export async function channels(): Promise<Channel[]> {
	const list = await api<RawIntegration[] | { integrations: RawIntegration[] }>('/integrations');
	const rows = Array.isArray(list) ? list : (list.integrations ?? []);
	const out: Channel[] = [];
	// This Postiz also holds Laura's other projects (GoodPush, Unix…): only Undercut's own channels, never the others.
	// POSTIZ_CHANNELS = channel ids (comma-separated) to pin them; otherwise the channels named or handled "undercut".
	const pinned = (env.POSTIZ_CHANNELS ?? '').split(',').map((x) => x.trim()).filter(Boolean);
	const ours = (r: RawIntegration) => (pinned.length ? pinned.includes(r.id) : /undercut/i.test(`${r.name ?? ''} ${r.profile ?? ''}`));
	for (const r of rows) {
		if (r.disabled || !ours(r)) continue;
		const type = r.identifier ?? r.providerIdentifier ?? '';
		const kind = type === 'x' ? 'x' : type.startsWith('instagram') ? 'instagram' : type === 'tiktok' ? 'tiktok' : null;
		if (kind) out.push({ id: r.id, kind, type, name: r.name ?? type });
	}
	return out;
}

// TikTok: until TikTok audits the Postiz app, a direct post is forced private. So by default posts go to the TikTok
// app's inbox (UPLOAD): Laura opens TikTok and taps Post within 24 h. After the audit, TIKTOK_DIRECT=1 publishes directly.
type Img = { id: string; path: string };
async function upload(jpg: Buffer, name: string): Promise<Img> {
	const fd = new FormData();
	fd.append('file', new Blob([new Uint8Array(jpg)], { type: 'image/jpeg' }), name);
	const r = await api<{ id: string; path: string }>('/upload', { method: 'POST', body: fd });
	return { id: r.id, path: r.path };
}

export type Post = { key: string; title: string; caption: string; thread: string[]; slides: string[] };

/** X, by hand in 30 seconds: ONE post (no thread) + exactly 4 images (X's maximum). The text fits 280 characters
 *  (a link counts as 23 on X) and ends with the link; the images are the first 4 slides (never the closing one). */
export function forX(p: Post): { text: string; slides: number[] } {
	const link = siteUrl();
	const body = p.thread[0].replace(/\s*https?:\/\/\S+/g, '').trim();
	const text = `${cut(body, 280 - 23 - 2)}\n\n${link}`;
	const n = Math.max(1, p.slides.length - 1); // the last slide is the dark "follow / link" one
	const slides = Array.from({ length: Math.min(4, n) }, (_, i) => i);
	return { text, slides };
}

/** Photographs the slides, uploads them and publishes the post now on every connected channel (one API call). */
export async function publish(post: Post) {
	const chans = await channels();
	if (!chans.length) throw new Error('No Instagram, TikTok or X channel is connected in Postiz.');
	const jpgs = await render(post.slides);
	const imgs: Img[] = [];
	for (const [i, j] of jpgs.entries()) imgs.push(await upload(j, `${post.key}-${i + 1}.jpg`));
	const posts = chans.map((c) => {
		if (c.kind === 'x')
			return { integration: { id: c.id }, value: post.thread.map((t, i) => ({ content: t, image: i === 0 ? imgs.slice(0, 4) : [] })), settings: { __type: 'x', who_can_reply_post: 'everyone' } };
		if (c.kind === 'instagram') return { integration: { id: c.id }, value: [{ content: post.caption, image: imgs.slice(0, 10) }], settings: { __type: c.type, post_type: 'post', collaborators: [] } };
		return {
			integration: { id: c.id },
			value: [{ content: post.caption, image: imgs.slice(0, 35) }],
			settings: { __type: 'tiktok', title: cut(post.title, 90), privacy_level: 'PUBLIC_TO_EVERYONE', duet: false, stitch: false, comment: true, autoAddMusic: 'yes', brand_content_toggle: false, brand_organic_toggle: false, content_posting_method: env.TIKTOK_DIRECT === '1' ? 'DIRECT_POST' : 'UPLOAD' }
		};
	});
	await api('/posts', { method: 'POST', body: JSON.stringify({ type: 'now', date: new Date().toISOString(), shortLink: false, tags: [], posts }) });
	await toNotion(post, imgs.map((i) => i.path));
	return { channels: chans.map((c) => c.kind), slides: imgs.length };
}


// ── Notion: every post also lands in Laura's "Undercut · Marketing" page, to copy from the phone ─────────────────
const absolute = (path: string) => (/^https?:/.test(path) ? path : `${base().replace(/\/api\/public\/v1$/, '')}${path.startsWith('/') ? '' : '/'}${path}`);
/** The sound suggested for a post (the list is kept in meta "social-sounds": [{kind, sound}]), one a day in turn. */
async function soundFor(key: string) {
	const list = await readMeta<{ kind?: string; sound: string }[]>('social-sounds', []).catch(() => []);
	const kind = key.split('-')[0];
	const pool = list.filter((x) => !x.kind || x.kind === kind);
	if (pool.length) return pool[Number(brussels().day.replace(/-/g, '')) % pool.length].sound;
	// no API can pick a trending sound for a photo post: it is added by hand when the TikTok draft is published
	return 'TikTok: al publicar el borrador, pulsa «Añadir sonido» → «Tendencias» y elige uno de los 3 primeros (volumen bajo, que se lea el texto).';
}
export async function toNotion(post: Post, images: string[], failed?: string) {
	try {
		const { notionPost, notionReady } = await import('./notion.ts');
		if (!notionReady()) return;
		const b = brussels();
		await notionPost({ key: post.key, title: post.title, caption: post.caption, x: forX(post).text, images: images.map(absolute), day: b.day, hour: b.hour, sound: await soundFor(post.key), failed });
	} catch (e) {
		console.warn('[notion]', (e as Error).message);
	}
}

// ── The promo video (one click in /admin/social) ────────────────────────────────────────────────────────────────
// The 30-second promo lives in static/promo/. It goes out once on Instagram (reel), TikTok (inbox draft, like the
// other posts) and YouTube (vertical = a Short). X stays by hand (the X API no longer works with Postiz).
export const PROMO = {
	file: 'undercut-promo-9x16.mp4',
	title: 'Undercut: see what users hate, build what they want',
	caption: [
		'You want to build an app. But what will people actually pay for?',
		'',
		'The answer is in the bad reviews. Undercut reads them for you: real apps taken apart every 3 days, what their users hate, the gap no one fills, and where the money moves on the App Store.',
		'',
		'Stop guessing. Build what they want. Link in bio.',
		'',
		'#buildinpublic #indiehackers #startupideas #appbusiness #solofounder'
	].join('\n'),
	youtube: 'Undercut reads the bad reviews of apps and their competitors. Every 3 days a real app is taken apart: how it makes money, how it grows, what its users hate and the gap no one fills yet. Plus where the money moves on the App Store, every day. Revenue figures are Undercut estimates.\n\nhttps://getundercut.app\n\n#shorts #buildinpublic #indiehackers'
};
function promoFile(): Buffer {
	// dev: static/; the built server (adapter-node): build/client/
	for (const dir of ['static', join('build', 'client'), 'client']) {
		const f = join(process.cwd(), dir, 'promo', PROMO.file);
		if (existsSync(f)) return readFileSync(f);
	}
	throw new Error(`static/promo/${PROMO.file} not found on the server`);
}
export async function publishPromo() {
	const all = await api<RawIntegration[] | { integrations: RawIntegration[] }>('/integrations');
	const rows = Array.isArray(all) ? all : (all.integrations ?? []);
	const yt = rows.find((i) => (i.identifier ?? i.providerIdentifier) === 'youtube' && !i.disabled && (env.POSTIZ_YOUTUBE ? i.id === env.POSTIZ_YOUTUBE : /undercut/i.test(`${i.name ?? ''} ${i.profile ?? ''}`)));
	const chans = (await channels()).filter((c) => c.kind !== 'x');
	if (!chans.length && !yt) throw new Error('No Undercut channel in Postiz.');
	const fd = new FormData();
	fd.append('file', new Blob([new Uint8Array(promoFile())], { type: 'video/mp4' }), PROMO.file);
	const r = await api<{ id: string; path: string }>('/upload', { method: 'POST', body: fd });
	const mp4 = [{ id: r.id, path: r.path }];
	const posts: object[] = chans.map((c) =>
		c.kind === 'instagram'
			? { integration: { id: c.id }, value: [{ content: PROMO.caption, image: mp4 }], settings: { __type: c.type, post_type: 'post', collaborators: [] } }
			: { integration: { id: c.id }, value: [{ content: PROMO.caption, image: mp4 }], settings: { __type: 'tiktok', title: PROMO.title.slice(0, 90), privacy_level: 'PUBLIC_TO_EVERYONE', duet: false, stitch: false, comment: true, autoAddMusic: 'no', brand_content_toggle: false, brand_organic_toggle: false, content_posting_method: env.TIKTOK_DIRECT === '1' ? 'DIRECT_POST' : 'UPLOAD' } }
	);
	if (yt) posts.push({ integration: { id: yt.id }, value: [{ content: PROMO.youtube, image: mp4 }], settings: { __type: 'youtube', title: PROMO.title, type: 'public', selfDeclaredMadeForKids: 'no', tags: ['buildinpublic', 'indiehackers', 'startup', 'appideas'].map((t) => ({ value: t, label: t })) } });
	await api('/posts', { method: 'POST', body: JSON.stringify({ type: 'now', date: new Date().toISOString(), shortLink: false, tags: [], posts }) });
	await writeMeta('social-promo-sent', new Date().toISOString()).catch(() => null);
	await toNotion({ key: 'promo-video', title: PROMO.title, caption: PROMO.caption, thread: ['You want to build an app. But what will people actually pay for?\n\nThe answer is in the bad reviews.\n\nUndercut takes real apps apart, shows what their users hate and the gap no one fills.'], slides: [] }, []);
	return { channels: [...chans.map((c) => c.kind), ...(yt ? ['youtube'] : [])] };
}

// ── Slides ─────────────────────────────────────────────────────────────────────────────────────────────────────
const W = 1080;
const H = 1350; // 4:5, the format Instagram and TikTok both show full screen in the feed

let fontCss: string | null = null;
export function fonts() {
	if (fontCss !== null) return fontCss;
	try {
		const f = readFileSync(join(process.cwd(), 'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2')).toString('base64');
		fontCss = `@font-face{font-family:J;src:url(data:font/woff2;base64,${f}) format('woff2');font-weight:200 800}`;
	} catch {
		fontCss = '';
	}
	return fontCss;
}

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const cut = (s: string, n: number) => {
	const t = (s ?? '').replace(/\s+/g, ' ').trim();
	return t.length <= n ? t : `${t.slice(0, n - 1).replace(/[\s,.;:–-]+\S*$/, '')}…`;
};

/** Whole sentences up to n characters (cut mid-sentence only when the first one alone is too long). */
export const sentences = (s: string, n: number) => {
	const parts = (s ?? '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[A-Z"“(])/); // "$9.99" stays whole
	let out = '';
	for (const p of parts) {
		if ((out + ' ' + p).trim().length > n) break;
		out = `${out} ${p}`;
	}
	return out.trim() || cut(s, n);
};

/** One slide: the page around the content (paper background, wordmark, page count). */
function page(inner: string, n: number, of: number, dark = false) {
	const bg = dark ? '#0d0d0d' : '#ececea';
	const ink = dark ? '#ffffff' : '#0d0d0d';
	const muted = dark ? '#9a9ba0' : '#6b6c70';
	return `<!doctype html><html><head><meta charset="utf-8"><style>${fonts()}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px}
body{background:${bg};color:${ink};font-family:J,'Plus Jakarta Sans',system-ui,sans-serif;padding:88px 84px 72px;display:flex;flex-direction:column;-webkit-font-smoothing:antialiased}
.top{display:flex;justify-content:space-between;align-items:center;font-size:26px;color:${muted};font-weight:600}
.mark{color:${ink};font-weight:800;letter-spacing:-.02em;font-size:30px}
.body{flex:1;display:flex;flex-direction:column;justify-content:center;gap:34px}
.foot{display:flex;justify-content:space-between;font-size:24px;color:${muted};font-weight:500}
.kicker{font-size:30px;font-weight:700;color:${muted}}
h1{font-size:76px;line-height:1.06;letter-spacing:-.035em;font-weight:800}
h2{font-size:58px;line-height:1.1;letter-spacing:-.03em;font-weight:800}
p{font-size:36px;line-height:1.4;font-weight:500}
.card{background:${dark ? '#1b1b1d' : '#ffffff'};border-radius:28px;padding:38px 42px}
.row{display:flex;gap:28px;align-items:flex-start}
.n{flex:none;width:60px;height:60px;border-radius:18px;background:${ink};color:${bg};font-size:30px;font-weight:800;display:flex;align-items:center;justify-content:center}
.pt{font-size:35px;line-height:1.36;font-weight:600}
.chip{display:inline-block;background:#e8f7d4;color:#1e6b2c;border-radius:999px;padding:12px 26px;font-size:30px;font-weight:700}
.chip.amber{background:#fbf1d9;color:#8a5a12}
.muted{color:${muted}}
.icon{width:132px;height:132px;border-radius:30px;border:1px solid rgba(0,0,0,.08)}
.up{color:#2f9e44}.down{color:#d6453d}
.big{font-size:96px;font-weight:800;letter-spacing:-.04em;line-height:1}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.app{display:flex;align-items:center;gap:22px;font-size:34px;font-weight:700}
.app img{width:72px;height:72px;border-radius:18px}
</style></head><body>
<div class="top"><span class="mark">undercut</span><span>${n}/${of}</span></div>
<div class="body">${inner}</div>
<div class="foot"><span>getundercut.app</span><span>${n < of ? 'Swipe' : ''}</span></div>
</body></html>`;
}
const deck = (parts: { html: string; dark?: boolean }[]) => parts.map((p, i) => page(p.html, i + 1, parts.length, p.dark));
const points = (items: string[], max = 170) => items.map((t, i) => `<div class="row"><div class="n">${i + 1}</div><div class="pt">${esc(sentences(t, max))}</div></div>`).join('');

/** Photographs each slide as a JPEG (Instagram and TikTok photo posts take JPEG). */
export async function render(slides: string[]): Promise<Buffer[]> {
	const chrome = chromePath();
	if (!chrome) throw new Error('The slides need Chrome on the server (included in the Docker image).');
	return inChromeQueue(async () => {
		const { default: puppeteer } = await import('puppeteer-core');
		const browser = await puppeteer.launch({ executablePath: chrome, args: CHROME_ARGS });
		try {
			const page = await browser.newPage();
			await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
			const out: Buffer[] = [];
			for (const html of slides) {
				await page.setContent(html, { waitUntil: 'load', timeout: 20_000 }).catch(() => null); // waits for the app icons (from Apple)
				await page.evaluate(() => document.fonts.ready).catch(() => null);
				out.push(Buffer.from(await page.screenshot({ type: 'jpeg', quality: 92 })));
			}
			return out;
		} finally {
			await browser.close().catch(() => null);
		}
	});
}

const TAGS = '#buildinpublic #indiehackers #startupideas #appbusiness #solofounder';
const LINK = () => siteUrl().replace(/^https?:\/\//, '');

// ── 1. The breakdown ───────────────────────────────────────────────────────────────────────────────────────────
export async function breakdownPost(n?: number): Promise<Post | null> {
	const { allEpisodes, episodes } = await import('./episodes.ts');
	const all = await allEpisodes();
	const last = n === undefined ? all.at(-1) : all.find((e) => e.n === n);
	if (!last) return null;
	const c = (await episodes('en')).find((e) => e.n === last.n);
	if (!c) return null;
	const r = (await cardsOf([last.slug]).catch(() => []))[0]?.research?.l?.en ?? null;
	const why = (r?.why ?? []).map((f) => f.text).filter(Boolean).slice(0, 3);
	const money = (r?.money ?? []).map((f) => f.text).filter(Boolean).slice(0, 3);
	const chans = (r?.channels ?? []).slice(0, 3);
	const play = (r?.playbook ?? []).filter(Boolean).slice(0, 3);
	const thesis = cut(c.thesis || c.summary, 150);
	const rev = c.revenue ? `${c.revenue}${c.revenueEst ? ' (Undercut estimate)' : ''}` : '';

	const parts: { html: string; dark?: boolean }[] = [
		{
			html: `${c.icon ? `<img class="icon" src="${esc(c.icon)}">` : ''}<div class="kicker">Breakdown #${c.n} · ${esc(c.name)}</div><h1>${esc(thesis)}</h1>${rev ? `<div><span class="chip${c.revenueEst ? ' amber' : ''}">${esc(cut(rev, 60))}</span></div>` : ''}`
		}
	];
	if (why.length) parts.push({ html: `<h2>Why it works</h2><div class="card" style="display:flex;flex-direction:column;gap:30px">${points(why)}</div>` });
	if (money.length || rev) parts.push({ html: `<h2>How it makes money</h2><div class="card" style="display:flex;flex-direction:column;gap:30px">${points(money.length ? money : [rev])}</div>${money.length && rev ? `<div><span class="chip${c.revenueEst ? ' amber' : ''}">Revenue: ${esc(cut(rev, 54))}</span></div>` : ''}` });
	if (chans.length) parts.push({ html: `<h2>Its marketing</h2>${chans.map((ch) => `<div class="card"><div class="pt" style="font-weight:800;margin-bottom:10px">${esc(ch.channel)}</div><p class="muted" style="font-size:31px">${esc(sentences(ch.what, 150))}</p></div>`).join('')}` });
	if (play.length) parts.push({ html: `<h2>Steal this</h2><div class="card" style="display:flex;flex-direction:column;gap:30px">${points(play)}</div>` });
	parts.push({ dark: true, html: `<h1>The full breakdown is free on Undercut.</h1><p class="muted">Its users’ complaints, the gap no one fills and how to apply it to your app.</p><p>${esc(LINK())} · a new one every 3 days</p>` });

	const caption = [`Breakdown #${c.n}: ${c.name}`, '', thesis, ...(why.length ? ['', 'Why it works:', ...why.map((w, i) => `${i + 1}. ${cut(w, 160)}`)] : []), ...(rev ? ['', `Revenue: ${rev}`] : []), '', `Full breakdown free at ${LINK()} (link in bio). A new one every 3 days.`, '', TAGS].join('\n');
	const thread = [cut(`Breakdown #${c.n}: ${c.name}\n\n${thesis}${rev ? `\n\nRevenue: ${rev}` : ''}`, 275), ...why.map((w, i) => cut(`${i + 1}/ ${w}`, 275)), `Full breakdown (marketing, users’ complaints, the gap no one fills), free: ${siteUrl()}/p/${c.slug}`];
	return { key: `bd-${c.n}`, title: `${c.name}: why it works`, caption, thread, slides: deck(parts) };
}

// ── 2. The idea of the day ─────────────────────────────────────────────────────────────────────────────────────
export async function ideaPost(): Promise<Post | null> {
	const { ideaIfReady } = await import('./idea-of-day.ts');
	const d = await ideaIfReady();
	if (!d) return null;
	const t = d.copy.en;
	const s = d.scores;
	const q = d.quotes.find((x) => x.text.length > 30 && x.text.length < 220) ?? d.quotes[0];
	const apps = d.apps.slice(0, 4);
	const parts = [
		{ html: `<div class="kicker">Startup idea of the day</div><h1>${s.demand.toLocaleString('en')} bad reviews are begging for this app</h1><p class="muted">${esc(cut(t.title, 90))}: ${esc(cut(t.oneLiner, 120))}</p>` },
		{
			html: `<h2>What users write in the reviews</h2><div class="grid"><div class="card"><div class="big">${s.demand.toLocaleString('en')}</div><p class="muted" style="font-size:28px;margin-top:10px">reviews ask for it</p></div><div class="card"><div class="big">${s.failing}/${s.of}</div><p class="muted" style="font-size:28px;margin-top:10px">apps fail at it</p></div></div>${q ? `<div class="card"><p style="font-size:33px">“${esc(cut(q.text, 200))}”</p><p class="muted" style="font-size:26px;margin-top:14px">${'★'.repeat(Math.max(1, Math.min(5, q.stars)))} · ${esc(q.app)}</p></div>` : ''}${apps.length ? `<div style="display:flex;gap:16px">${apps.map((a) => (a.icon ? `<img src="${esc(a.icon)}" style="width:64px;height:64px;border-radius:16px">` : '')).join('')}</div>` : ''}`
		},
		{ html: `<h2>Build this first</h2><div class="card" style="display:flex;flex-direction:column;gap:30px">${points(t.build.slice(0, 3), 110)}</div><p class="muted" style="font-size:30px">${esc(sentences(t.whyNow, 160))}</p>` },
		{ dark: true, html: `<h1>A new idea every day, with the reviews that prove it.</h1><p>${esc(LINK())}</p>` }
	];
	const caption = [`${s.demand.toLocaleString('en')} bad reviews are begging for this app: ${t.title}`, '', t.oneLiner, '', `${s.demand.toLocaleString('en')} reviews ask for it, and ${s.failing} of ${s.of} apps fail at it.`, '', 'Build first:', ...t.build.slice(0, 3).map((b, i) => `${i + 1}. ${b}`), '', `The full idea and the reviews behind it: ${LINK()} (link in bio)`, '', TAGS].join('\n');
	const thread = [cut(`Startup idea of the day: ${t.title}\n\n${t.oneLiner}\n\n${s.demand.toLocaleString('en')} reviews ask for it. ${s.failing} of ${s.of} apps fail at it.`, 275), cut(`Build first:\n${t.build.slice(0, 3).map((b, i) => `${i + 1}. ${b}`).join('\n')}`, 275), `The full idea and the reviews behind it: ${siteUrl()}`];
	return { key: `idea-${d.date}`, title: cut(t.title, 90), caption, thread, slides: deck(parts) };
}

// ── 3. The market (Mondays) ────────────────────────────────────────────────────────────────────────────────────
const usd = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`);
export async function marketPost(): Promise<Post | null> {
	const { markets, GENRES } = await import('./markets.ts');
	const m = await markets('na').catch(() => null);
	if (!m || Date.now() - Date.parse(m.at) > 2 * 864e5) return null; // never old numbers as news
	const g = (id: string) => GENRES[id]?.en ?? id;
	const k = (['7', 'max', '1'] as const).find((x) => m.cats.some((c) => c.changes?.[x] != null)) ?? null;
	const span = k === '7' ? 7 : k === '1' ? 1 : k === 'max' ? (m.spanDays?.max ?? 1) : null;
	const cats = k ? [...m.cats].filter((c) => c.changes?.[k] != null).sort((a, b) => Math.abs(b.changes![k]!) - Math.abs(a.changes![k]!)).slice(0, 4) : m.cats.slice(0, 4);
	const rising = (m.movers?.length ? m.movers.map((x) => ({ id: x.id, tag: x.from ? `#${x.from} → #${x.to}` : `new at #${x.to}` })) : (m.young ?? []).map((id) => ({ id, tag: `#${m.apps[id]?.rank}` }))).filter((x) => m.apps[x.id]).slice(0, 4);
	const niches = m.niches.filter((n) => n.label === 'beatable' && n.count >= 2).slice(0, 3);
	const when = span === null ? 'this month' : span === 1 ? 'since yesterday' : `in ${span} days`;
	const ch = (c: (typeof cats)[number]) => (k ? c.changes![k]! : null);
	const top = cats[0];
	const pct = (v: number) => `${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toLocaleString('en')}%`;
	const parts: { html: string; dark?: boolean }[] = [
		{ html: `<div class="kicker">This week on the App Store · US Top Grossing</div><h1>${top ? `${esc(g(top.genre))}${ch(top) !== null ? ` <span class="${ch(top)! >= 0 ? 'up' : 'down'}">${pct(ch(top)!)}</span>` : ''}` : 'What moved this week'}</h1><p class="muted">${top ? `The biggest move ${when}. ` : ''}Inside: the categories that moved, the apps climbing the charts and the niches with a leader you can beat.</p>` },
		{ html: `<h2>Categories that moved most ${esc(when)}</h2>${cats.map((c) => { const v = ch(c); return `<div class="card" style="display:flex;justify-content:space-between;align-items:center"><span class="pt" style="font-weight:800">${esc(g(c.genre))}</span><span class="pt ${v === null ? 'muted' : v >= 0 ? 'up' : 'down'}" style="font-weight:800">${v === null ? `${usd(c.low)}–${usd(c.high)}/mo` : pct(v)}</span></div>`; }).join('')}` }
	];
	if (rising.length) parts.push({ html: `<h2>Apps climbing the charts</h2>${rising.map((x) => { const a = m.apps[x.id]; return `<div class="card app">${a.icon ? `<img src="${esc(a.icon)}">` : ''}<span style="flex:1">${esc(cut(a.name, 30))}<br><span class="muted" style="font-size:26px;font-weight:600">${esc(g(a.genre))}</span></span><span class="up">${esc(x.tag)}</span></div>`; }).join('')}` });
	if (niches.length) parts.push({ html: `<h2>Niches with a beatable leader</h2>${niches.map((n) => `<div class="card"><div class="pt" style="font-weight:800">${esc(n.name.en)}</div><p class="muted" style="font-size:29px;margin-top:6px">${usd(n.low)}–${usd(n.high)} a month · ${n.count} apps${n.why?.rating ? ` · leader rated ${n.why.rating}★` : ''}</p></div>`).join('')}<p class="muted" style="font-size:26px">Revenue figures are Undercut estimates.</p>` });
	parts.push({ dark: true, html: `<h1>Every continent, every niche, updated daily.</h1><p>${esc(LINK())}</p>` });
	const caption = [`The App Store this week (US Top Grossing)`, '', ...(cats.length ? [`Moved most ${when}:`, ...cats.map((c) => `· ${g(c.genre)}${ch(c) !== null ? ` ${pct(ch(c)!)}` : ''}`)] : []), ...(rising.length ? ['', 'Climbing:', ...rising.map((x) => `· ${m.apps[x.id].name} ${x.tag}`)] : []), ...(niches.length ? ['', 'Beatable niches:', ...niches.map((n) => `· ${n.name.en} (${usd(n.low)}–${usd(n.high)}/mo, Undercut estimate)`)] : []), '', `Every market, every continent: ${LINK()} (link in bio)`, '', TAGS].join('\n');
	const thread = [cut(`The App Store this week (US Top Grossing)\n\n${cats.map((c) => `${g(c.genre)}${ch(c) !== null ? ` ${pct(ch(c)!)}` : ''}`).join('\n')}`, 275), ...(rising.length ? [cut(`Climbing:\n${rising.map((x) => `${m.apps[x.id].name} ${x.tag}`).join('\n')}`, 275)] : []), ...(niches.length ? [cut(`Niches with a beatable leader:\n${niches.map((n) => `${n.name.en}: ${usd(n.low)}–${usd(n.high)}/mo (estimate)`).join('\n')}`, 275)] : []), `Every market and niche, by continent: ${siteUrl()}`];
	return { key: `market-${m.day}`, title: 'The App Store this week', caption, thread, slides: deck(parts) };
}

// ── 4. An app climbing the charts (morning, most days) ───────────────────────────────────────────────────────
async function freshMarket() {
	const { markets, GENRES } = await import('./markets.ts');
	const m = await markets('na').catch(() => null);
	if (!m || Date.now() - Date.parse(m.at) > 2 * 864e5) return null; // never old numbers as news
	return { m, g: (id: string) => GENRES[id]?.en ?? id };
}
/** Facts from the App Store page (free Apple lookup): price model, last update, launch, developer, description. */
async function storeFacts(id: string) {
	try {
		const r = await fetch(`https://itunes.apple.com/lookup?id=${encodeURIComponent(id)}&country=us`, { signal: AbortSignal.timeout(10_000) }).then((r) => r.json());
		const a = r?.results?.[0];
		if (!a) return null;
		return { price: Number(a.price ?? 0), seller: String(a.sellerName ?? ''), released: String(a.releaseDate ?? ''), updated: String(a.currentVersionReleaseDate ?? ''), notes: String(a.releaseNotes ?? '').slice(0, 400), description: String(a.description ?? '').slice(0, 1500), rating: Number(a.averageUserRating ?? 0), ratings: Number(a.userRatingCount ?? 0), age: String(a.contentAdvisoryRating ?? '') };
	} catch {
		return null;
	}
}

/** One short line on what the app does and how it charges, written by the cheap model ONLY from its App Store
 *  description (cached per app, so a few cents a month). Empty when unsure. */
async function whatItDoes(id: string, name: string, description: string): Promise<{ does: string; charges: string }> {
	const cached = await readMeta<{ does: string; charges: string } | null>(`social-what-${id}`, null).catch(() => null);
	if (cached) return cached;
	if (!description) return { does: '', charges: '' };
	try {
		const { messages, textOf } = await import('./claude-api.ts');
		const res = await messages('claude-haiku-4-5', `From this App Store description of "${name}", answer in JSON {"does":"","charges":""}.
"does": what the app does, max 14 words, plain English, no hype. "charges": how it makes money ONLY if the description says it (e.g. "subscription after a free trial", "one-time unlock"), else "".
Never invent. Description:\n${description}`, 300, 30_000);
		const t = textOf(await res.json());
		const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
		const out = { does: String(j.does ?? '').slice(0, 120), charges: String(j.charges ?? '').slice(0, 80) };
		await writeMeta(`social-what-${id}`, out).catch(() => null);
		return out;
	} catch {
		return { does: '', charges: '' };
	}
}

/** One day in three ends with Undercut's link; the other days end with information only (a takeaway, a question). */
export const linkDay = (day: string) => Number(day.slice(-2)) % 3 === 0;
const since = (iso: string) => {
	const d = Math.round((Date.now() - Date.parse(iso)) / 864e5);
	return !Number.isFinite(d) ? '' : d <= 1 ? 'today' : d < 14 ? `${d} days ago` : d < 60 ? `${Math.round(d / 7)} weeks ago` : `${Math.round(d / 30)} months ago`;
};

export async function risingPost(day: string): Promise<Post | null> {
	const x = await freshMarket();
	if (!x) return null;
	const { m, g } = x;
	const list = (m.movers ?? []).filter((v) => m.apps[v.id]?.icon);
	if (!list.length) return null;
	const pick = list[Number(day.replace(/-/g, '')) % Math.min(list.length, 5)]; // one of the 5 biggest climbs, a different one each day
	const a = m.apps[pick.id];
	const move = pick.from ? `#${pick.from} → #${pick.to}` : `new at #${pick.to}`;
	const niche = m.niches.find((n) => n.key === a.niche);
	const rev = `${usd(a.low)}–${usd(a.high)}`;
	const f = await storeFacts(a.id);
	const w = f ? await whatItDoes(a.id, a.name, f.description) : { does: '', charges: '' };
	const model = f ? (f.price > 0 ? `Paid app ($${f.price.toFixed(2)})` : w.charges ? `Free to download · ${w.charges}` : 'Free to download, in-app purchases') : '';
	const year = f?.released ? new Date(f.released).getFullYear() : null;
	const rivals = (niche?.apps ?? []).filter((id) => id !== a.id).map((id) => m.apps[id]).filter(Boolean).slice(0, 3);
	const showLink = linkDay(day);
	const facts = [
		model && `<div class="row"><div class="n">$</div><div class="pt">${esc(model)}</div></div>`,
		f?.seller && `<div class="row"><div class="n">@</div><div class="pt">Made by ${esc(cut(f.seller, 40))}${year ? `, launched ${year}` : ''}</div></div>`,
		(f?.rating || a.rating) && `<div class="row"><div class="n">★</div><div class="pt">${(f?.rating || a.rating || 0).toFixed(1)} from ${(f?.ratings || a.ratings || 0).toLocaleString('en')} ratings</div></div>`,
		f?.updated && `<div class="row"><div class="n">↻</div><div class="pt">Last update ${esc(since(f.updated))}</div></div>`
	].filter(Boolean).join('');
	const parts: { html: string; dark?: boolean }[] = [
		{ html: `<img class="icon" src="${esc(a.icon)}"><div class="kicker">${esc(cut(a.name, 40))} · climbing the App Store</div><h1>This app makes ${rev} a month.</h1>${w.does ? `<p class="muted">${esc(cut(w.does, 110))}</p>` : ''}<div><span class="chip">${esc(move)} in ${esc(g(a.genre))}</span> <span class="chip amber">Undercut estimate</span></div>` },
		{ html: `<h2>What it makes</h2><div class="card"><div class="big">${rev}</div><p class="muted" style="font-size:28px;margin-top:10px">a month in the US · Undercut estimate</p></div>${facts ? `<div class="card" style="display:flex;flex-direction:column;gap:24px">${facts}</div>` : ''}` },
		...(rivals.length ? [{ html: `<h2>Who it competes with</h2>${rivals.map((r) => `<div class="card app">${r.icon ? `<img src="${esc(r.icon)}">` : ''}<span style="flex:1">${esc(cut(r.name, 28))}<br><span class="muted" style="font-size:26px;font-weight:600">${usd(r.low)}–${usd(r.high)}/mo${r.rating ? ` · ${r.rating}★` : ''}</span></span><span class="muted" style="font-size:26px">#${r.rank}</span></div>`).join('')}${niche ? `<p class="muted" style="font-size:28px">${esc(niche.name.en)}: ${niche.count} apps, ${usd(niche.low)}–${usd(niche.high)} a month together.</p>` : ''}` }] : []),
		showLink
			? { dark: true, html: `<h1>Every market, every niche, updated daily.</h1><p>${esc(LINK())}</p>` }
			: { dark: true, html: `<div class="kicker">The takeaway</div><h1>${niche?.label === 'beatable' ? 'A niche where the leader can be beaten.' : niche ? `${niche.count} apps share this money.` : 'Climbing fast in a paying category.'}</h1><p class="muted">${niche?.why?.rating ? `The leader is rated ${niche.why.rating}★: users would switch for better.` : 'Look at its 1–2★ reviews before you build a rival.'}</p>` }
	];
	const caption = [
		`This app makes about ${rev} a month, and it is climbing the App Store: ${a.name}, ${move} in ${g(a.genre)}.`,
		...(w.does ? ['', w.does] : []),
		'',
		`It makes about ${rev} a month in the US (Undercut estimate).${model ? ` ${model}.` : ''}${f?.seller ? ` Made by ${f.seller}${year ? ` (${year})` : ''}.` : ''}`,
		...(rivals.length ? ['', `Competes with ${rivals.map((r) => `${r.name} (${usd(r.low)}–${usd(r.high)}/mo)`).join(', ')}.`] : []),
		'',
		showLink ? `Every market and niche: ${LINK()} (link in bio)` : 'Would you build a rival to it? Tell us below.',
		'',
		TAGS
	].join('\n');
	const thread = [cut(`${a.name} is climbing the App Store: ${move} in ${g(a.genre)}.${w.does ? ` ${w.does}` : ''}\n\nAbout ${rev}/month in the US (Undercut estimate).${model ? ` ${model}.` : ''}`, 275), `Every market and niche: ${siteUrl()}`];
	return { key: `rising-${day}`, title: cut(`${a.name} is climbing`, 90), caption, thread, slides: deck(parts) };
}

// ── 5. A niche with a beatable leader (morning, the other days) ─────────────────────────────────────────────────
export async function nichePost(day: string): Promise<Post | null> {
	const x = await freshMarket();
	if (!x) return null;
	const { m, g } = x;
	const list = m.niches.filter((n) => n.label === 'beatable' && n.count >= 3);
	if (!list.length) return null;
	const n = list[Number(day.replace(/-/g, '')) % Math.min(list.length, 10)];
	const apps = n.apps.map((id) => m.apps[id]).filter(Boolean).slice(0, 4);
	const parts = [
		{ html: `<div class="kicker">${esc(n.name.en)} · ${esc(g(n.genre))}</div><h1>${n.count} apps quietly share ${usd(n.low)}–${usd(n.high)} a month. The leader can be beaten.</h1><p class="muted">Undercut estimate, US App Store</p>` },
		{ html: `<h2>Who is in it</h2>${apps.map((a) => `<div class="card app">${a.icon ? `<img src="${esc(a.icon)}">` : ''}<span style="flex:1">${esc(cut(a.name, 30))}<br><span class="muted" style="font-size:26px;font-weight:600">${usd(a.low)}–${usd(a.high)}/mo${a.rating ? ` · ${a.rating}★` : ''}</span></span></div>`).join('')}` },
		{ html: `<h2>Why it is open</h2><div class="card" style="display:flex;flex-direction:column;gap:26px">${points([n.why?.rating ? `The leader is rated ${n.why.rating}★: users want something better.` : 'The leader does not dominate the money.', n.why?.year ? `The leader launched in ${n.why.year}.` : `${n.count} apps share the market.`, 'Read their bad reviews to see what to build.'])}</div>` },
		linkDay(day) ? { dark: true, html: `<h1>Find the gap in any niche.</h1><p>${esc(LINK())}</p>` } : { dark: true, html: `<div class="kicker">How to enter it</div><h1>Read the leader’s 1–2★ reviews. Build what they ask for.</h1><p class="muted">That is how most small apps take a niche.</p>` }
	];
	const caption = [`${n.count} apps quietly share ${usd(n.low)}–${usd(n.high)} a month in ${n.name.en.toLowerCase()} (${g(n.genre)}). The leader can be beaten.`, '', `${n.count} apps share ${usd(n.low)}–${usd(n.high)} a month in the US (Undercut estimate).${n.why?.rating ? ` The leader is rated ${n.why.rating}★.` : ''}`, '', linkDay(day) ? `See every niche and its gaps: ${LINK()} (link in bio)` : 'Which app in this niche would you beat first?', '', TAGS].join('\n');
	const thread = [cut(`A niche you could enter: ${n.name.en}\n\n${n.count} apps share ${usd(n.low)}–${usd(n.high)}/month (Undercut estimate).${n.why?.rating ? ` Leader rated ${n.why.rating}★.` : ''}`, 275), `Every niche and its gaps: ${siteUrl()}`];
	return { key: `niche-${day}`, title: cut(`Niche: ${n.name.en}`, 90), caption, thread, slides: deck(parts) };
}


// ── 6. Tips (educational: people who don't know Undercut yet learn something, and save it) ─────────────────────
// One theme a day (pricing, first users, marketing…). The cheap model writes 5 tips ONLY from what Undercut's
// breakdowns found (each tip names the real app it comes from, with the source's facts). Written once a day, cached.
const THEMES = [
	{ key: 'pricing', hook: 'pricing tricks', ask: 'how apps price and charge (plans, trials, household plans, one-time vs subscription)' },
	{ key: 'first-users', hook: 'ways apps got their first users', ask: 'how apps got their first users and grew early' },
	{ key: 'marketing', hook: 'marketing moves that work', ask: 'what apps do on social media and in their marketing' },
	{ key: 'retention', hook: 'reasons users keep paying', ask: 'why users keep paying / what keeps them subscribed' },
	{ key: 'mistakes', hook: 'mistakes users hate', ask: "what users complain about in these apps (mistakes to avoid in your own app)" }
];
export async function tipPost(day: string): Promise<Post | null> {
	const cached = await readMeta<{ day: string; t: { hook: string; tips: { tip: string; example: string }[]; takeaway: string } } | null>('social-tip', null).catch(() => null);
	const theme = THEMES[Number(day.replace(/-/g, '')) % THEMES.length];
	let t = cached?.day === day ? cached.t : null;
	if (!t) {
		const { allEpisodes } = await import('./episodes.ts');
		const eps = await allEpisodes();
		const cards = await cardsOf(eps.map((e) => e.slug)).catch(() => []);
		const facts = cards
			.map((c) => ({ app: c.app.name, r: c.research?.l?.en }))
			.filter((x) => x.r)
			.map((x) => ({ app: x.app, why: x.r!.why.map((f) => f.text), money: x.r!.money.map((f) => f.text), growth: x.r!.growth.map((f) => f.text), channels: x.r!.channels.map((c) => `${c.channel}: ${c.what}`), playbook: x.r!.playbook }));
		if (!facts.length) return null;
		try {
			const { messages, textOf } = await import('./claude-api.ts');
			const res = await messages('claude-haiku-4-5', `You write a TikTok/Instagram tips carousel for indie app founders, in plain English, no hype, no emojis.
Theme: ${theme.ask}.
Use ONLY these facts from real app breakdowns. Never invent an app, a number, a price or a quote. Each tip must come from one of the facts and name its app in "example".
FACTS (JSON): ${JSON.stringify(facts).slice(0, 8000)}
Answer JSON only: {"hook":"","tips":[{"tip":"","example":""}],"takeaway":""}
- "hook": max 9 words, curiosity, e.g. "${facts.length >= 3 ? 3 : facts.length} ${theme.hook} from real apps (save this)". The number must equal the number of tips.
- 3 to 5 tips. "tip": an imperative, max 12 words. "example": max 22 words, the real app and what it does.
- "takeaway": one sentence, max 16 words.`, 1200, 60_000);
			const txt = textOf(await res.json());
			const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
			if (!j.tips?.length) return null;
			t = { hook: String(j.hook).slice(0, 80), tips: j.tips.slice(0, 5).map((x: { tip: string; example: string }) => ({ tip: String(x.tip).slice(0, 110), example: String(x.example).slice(0, 200) })), takeaway: String(j.takeaway ?? '').slice(0, 140) };
			await writeMeta('social-tip', { day, t });
		} catch {
			return null;
		}
	}
	const show = linkDay(day);
	const parts: { html: string; dark?: boolean }[] = [
		{ html: `<div class="kicker">Founder tips · from real app breakdowns</div><h1>${esc(t.hook)}</h1><p class="muted">Swipe. Each one comes from a real app.</p>` },
		...t.tips.map((x, i) => ({ html: `<div class="kicker">Tip ${i + 1} of ${t!.tips.length}</div><h1 style="font-size:76px">${esc(x.tip)}</h1><div class="card"><p class="muted" style="font-size:31px">${esc(x.example)}</p></div>` })),
		show ? { dark: true, html: `<h1>A real app taken apart every 3 days.</h1><p>${esc(LINK())}</p>` } : { dark: true, html: `<div class="kicker">The takeaway</div><h1>${esc(t.takeaway || 'Copy what already works, then fix what users hate.')}</h1><p class="muted">Save this for your next app.</p>` }
	];
	const caption = [t.hook, '', ...t.tips.map((x, i) => `${i + 1}. ${x.tip} (${x.example})`), '', t.takeaway, '', show ? `More real breakdowns: ${LINK()} (link in bio)` : 'Save this for your next app. Which one will you try first?', '', TAGS].join('\n');
	const thread = [cut(`${t.hook}\n\n${t.tips.map((x, i) => `${i + 1}. ${x.tip}`).join('\n')}`, 275), `More real breakdowns: ${siteUrl()}`];
	return { key: `tip-${day}`, title: cut(t.hook, 90), caption, thread, slides: deck(parts) };
}

/** Evening: the new breakdown when there is one (every 3 days); on the other days, the idea of the day. */
export async function eveningPost(): Promise<Post | null> {
	const { allEpisodes } = await import('./episodes.ts');
	const last = (await allEpisodes()).at(-1);
	if (last && Date.now() - Date.parse(last.at) <= 3 * 864e5 && (await readMeta<string>('social-breakdown', '').catch(() => '')) !== String(last.n)) {
		await writeMeta('social-breakdown', String(last.n)).catch(() => null);
		return breakdownPost(last.n);
	}
	const p = await ideaPost();
	return p?.key === `idea-${new Date().toISOString().slice(0, 10)}` ? p : null;
}

// ── The schedule (called every 5 minutes on the live server) ───────────────────────────────────────────────────
/** Instagram + TikTok, 3 posts a day (Brussels time), once each:
 *  09:00 the market (Mondays) or an app climbing the charts / a beatable niche (other days, alternating)
 *  12:00 founder tips (educational, from the breakdowns)
 *  18:00 the new breakdown (every 3 days), otherwise the idea of the day */
export async function runSocial() {
	if (!socialReady()) return;
	const b = brussels();
	const once = async (meta: string, id: string, make: () => Promise<Post | null>) => {
		if ((await readMeta<string>(meta, '').catch(() => '')) === id) return;
		const post = await make();
		if (!post) return;
		await writeMeta(meta, id); // first, so two runs never post it twice
		await publish(post).catch(async (e) => {
			console.warn('[social]', meta, (e as Error).message);
			await writeMeta(`${meta}-error`, { at: new Date().toISOString(), error: (e as Error).message }).catch(() => null);
			await toNotion(post, [], (e as Error).message); // in Notion too, with its texts: Laura can post it by hand
		});
	};
	if (b.hour >= 9)
		await once('social-am', b.day, async () => {
			if (b.weekday === 1) return marketPost();
			const odd = Number(b.day.slice(-2)) % 2 === 1;
			return (odd ? await risingPost(b.day) : await nichePost(b.day)) ?? (odd ? await nichePost(b.day) : await risingPost(b.day));
		});
	if (b.hour >= 12) await once('social-idea', b.day, async () => (await tipPost(b.day)) ?? (async () => { const p = await ideaPost(); return p?.key === `idea-${new Date().toISOString().slice(0, 10)}` ? p : null; })());
	if (b.hour >= 18) await once('social-pm', b.day, eveningPost);
}
