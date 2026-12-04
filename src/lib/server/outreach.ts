// Outreach on autopilot: every morning, 20 small indie apps from the App Store (real ones: 15 to 3,000 ratings, with
// a website), their founder's X account or email when the website shows it, and a short message ready to paste.
// They land in Laura's Notion ("Outreach"); she sends them herself (no message is ever sent from here).
// The offer is real: a free launch on Undercut = a case study page with their story and a link to their app.
import { readMeta, writeMeta } from './public.ts';
import { brussels } from './marketing.ts';

type Lead = { app: string; founder: string; contact: string; where: 'X' | 'Email' | 'Web'; message: string; why: string; email?: string | null; sent?: string };
const PER_DAY = 20;

async function search(term: string) {
	const u = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=software&country=us&limit=60`;
	const r = await fetch(u, { signal: AbortSignal.timeout(12_000) }).then((r) => r.json()).catch(() => ({ results: [] }));
	return (r.results ?? []) as { trackId: number; trackName: string; sellerName: string; sellerUrl?: string; userRatingCount?: number; averageUserRating?: number; primaryGenreName?: string; releaseDate?: string; trackViewUrl: string }[];
}

/** The founder's X handle or email, when their website shows one (a few seconds at most). */
async function contactsOf(site: string) {
	try {
		const res = await fetch(site, { signal: AbortSignal.timeout(6_000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; UndercutBot/1.0; +https://getundercut.app)' } });
		const html = (await res.text()).slice(0, 400_000);
		const x = [...html.matchAll(/https?:\/\/(?:www\.)?(?:twitter|x)\.com\/(?!intent|share|home|search|hashtag|i\/)([A-Za-z0-9_]{2,15})\b/g)].map((m) => m[1]).find((h) => !/^(twitter|x|apple|google)$/i.test(h));
		const mail = html.match(/mailto:([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/)?.[1];
		return { x: x ?? null, mail: mail ?? null };
	} catch {
		return { x: null, mail: null };
	}
}

const first = (seller: string) => (/\b(inc|llc|ltd|gmbh|corp|limited|studio|labs|apps?|software|technologies|co)\b/i.test(seller) ? '' : seller.split(/\s+/)[0]);

function message(app: string, name: string, where: Lead['where'], stars: string) {
	const hi = name ? `Hi ${name}` : 'Hi';
	if (where === 'Email')
		return `Subject: A free case study of ${app}\n\n${hi},\n\nI came across ${app} on the App Store${stars ? ` (${stars})` : ''}, nice work.\n\nI run Undercut (getundercut.app), where indie founders get a free case study page for their app: how it started, the first users, what makes it grow, with a link to the app. It's indexed by Google, so people looking for apps like yours find it.\n\nWould you like one for ${app}? It takes 5 minutes here: https://getundercut.app/launch\n\nLaura`;
	return `${hi}! Came across ${app}${stars ? ` (${stars})` : ''}, nice work. I run Undercut: indie founders get a free case study page for their app (your story, first users, a link to the app) that shows up on Google. Want one for ${app}? 5 min: getundercut.app/launch`;
}

/** Every morning (Brussels, from 8:00), once: 20 new founders in Notion. */
export async function runOutreach() {
	const { notionLead } = await import('./notion.ts');
	if (!process.env.NOTION_TOKEN || !process.env.NOTION_OUTREACH_DB) return;
	const b = brussels();
	if (b.hour < 8 || (await readMeta<string>('outreach-day', '').catch(() => '')) === b.day) return;
	await writeMeta('outreach-day', b.day); // first, so two runs never send the list twice

	// search terms: the App Store niches Undercut tracks, a different handful each day
	const { markets } = await import('./markets.ts');
	const m = await markets('na').catch(() => null);
	const terms = (m?.niches ?? []).filter((n) => !n.key.endsWith('-other')).map((n) => n.name.en.toLowerCase());
	const pool = terms.length ? terms : ['habit tracker', 'budget app', 'workout planner', 'meditation', 'recipe app', 'language learning', 'journal app', 'photo editor'];
	const start = Number(b.day.replace(/-/g, '')) % pool.length;
	const today = Array.from({ length: Math.min(6, pool.length) }, (_, i) => pool[(start + i * 7) % pool.length]);

	const seen = new Set(await readMeta<number[]>('outreach-seen', []).catch(() => []));
	const leads: Lead[] = [];
	let tries = 0;
	for (const term of today.concat(pool.slice(0, 6))) {
		if (leads.length >= PER_DAY) break;
		for (const a of await search(term)) {
			if (leads.length >= PER_DAY) break;
			const n = a.userRatingCount ?? 0;
			if (seen.has(a.trackId) || !a.sellerUrl || n < 15 || n > 3000) continue;
			if (++tries > 120) break;
			seen.add(a.trackId);
			const c = await contactsOf(a.sellerUrl);
			if (!c.mail && !c.x) continue; // only founders who can be reached directly
			const where: Lead['where'] = c.mail ? 'Email' : 'X';
			const stars = a.averageUserRating ? `${a.averageUserRating.toFixed(1)}★ from ${n.toLocaleString('en')} ratings` : '';
			const name = first(a.sellerName);
			leads.push({
				app: a.trackName,
				founder: `${a.sellerName}${c.x ? ` · @${c.x}` : ''}${c.mail ? ` · ${c.mail}` : ''}`,
				contact: c.mail ? `mailto:${c.mail}` : c.x ? `https://x.com/${c.x}` : a.sellerUrl,
				email: c.mail,
				where,
				message: message(a.trackName, name, where, stars),
				why: `${a.primaryGenreName ?? ''} · ${stars}${a.releaseDate ? ` · since ${a.releaseDate.slice(0, 4)}` : ''} · ${a.trackViewUrl}`
			});
		}
	}
	await writeMeta('outreach-seen', [...seen].slice(-5000));
	await writeMeta(`outreach-${b.day}`, leads);
	for (const l of leads) await notionLead({ ...l, day: b.day }).catch((e) => console.warn('[outreach]', (e as Error).message));
	return leads.length;
}

// ── One button: today's emails go out (from Laura's address, with an unsubscribe link). X messages stay by hand. ──
export const todaysLeads = async () => readMeta<Lead[]>(`outreach-${brussels().day}`, []).catch(() => [] as Lead[]);
export async function sendOutreachEmails() {
	const { sendEmail } = await import('./email.ts');
	const { unsubscribeLink } = await import('./mails.ts');
	const { emailLeadsToSend, markLead } = await import('./notion.ts');
	const env = process.env;
	// the sender: Laura at Undercut (a verified Resend domain); replies go to hello@getundercut.app (forwarded to her inbox)
	// same address as the other emails (its domain is the one verified in Resend), with Laura's name
	const addr = (env.ALERTS_FROM ?? '').match(/<([^>]+)>/)?.[1] ?? (env.ALERTS_FROM ?? '').trim();
	const from = env.OUTREACH_FROM || (addr ? `Laura from Undercut <${addr}>` : undefined);
	const replyTo = env.OUTREACH_REPLY_TO || 'hello@getundercut.app';
	const optout = new Set(await readMeta<string[]>('outreach-optout', []).catch(() => []));
	const esc = (t: string) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
	let sent = 0;
	for (const l of await emailLeadsToSend()) {
		if (optout.has(l.email.toLowerCase())) {
			await markLead(l.id, 'No').catch(() => null);
			continue;
		}
		const [first, ...rest] = l.message.split('\n');
		const subject = first.replace(/^Subject:\s*/, '');
		const body = rest.join('\n').trim();
		const link = unsubscribeLink(l.email);
		const html = `<div style="font-family:-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.6;color:#111;max-width:560px">${esc(body).replace(/\n/g, '<br>')}<p style="margin-top:28px;font-size:12px;color:#888">Not interested? <a href="${link}" style="color:#888">Don't write to me again</a>.</p></div>`;
		if (await sendEmail(l.email, subject, html, link, { from, replyTo })) {
			await markLead(l.id, 'Enviado').catch(() => null);
			sent++;
			await new Promise((r) => setTimeout(r, 1500)); // gently: one email every 1.5 s
		}
	}
	return { sent };
}

/** For the admin page: how many emails the button will send. */
export async function emailsWaiting() {
	const { emailLeadsToSend } = await import('./notion.ts');
	return (await emailLeadsToSend().catch(() => [])).length;
}
