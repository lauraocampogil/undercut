// Undercut's emails to its people: who can receive them, campaigns written by the admin (translated to each person's
// language), and the breakdown email every 3 days (the same breakdown the dashboard shows).
// Who gets what:
//  - members: the breakdown and the campaigns (they are customers; every email has a one-click unsubscribe)
//  - free accounts: accounts without a paid plan (made to launch an app: only if they said yes to Undercut's emails)
//  - the waitlist: the breakdown (a teaser, to read it on the public page) and the campaigns, until they unsubscribe
import * as env from '$app/env/private';
import { allWorkspaces, getAccount, getBilling, loadWorkspace } from './store.ts';
import { isAdmin } from './beta.ts';
import { inWorkspace } from './context.ts';
import { dbOn } from './db.ts';
import { early } from './waitlist.ts';
import { emailReady, sendEmail } from './email.ts';
import { appUrl, button, layout, mailLang, siteUrl, unsubscribeLink, type MailLang } from './mails.ts';
import { readMeta, writeMeta, cardsOf } from './public.ts';

export type Audience = 'member' | 'free' | 'waitlist';
export type Person = { email: string; name: string; lang: MailLang; kind: Audience };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const short = (s: string, n = 70) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, '')}…`);
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Everyone who may receive Undercut's emails, once per address (an account counts before its waitlist row). */
export async function people(): Promise<Person[]> {
	const out = new Map<string, Person>();
	if (dbOn()) {
		for (const ws of await allWorkspaces().catch(() => [])) {
			try {
				await loadWorkspace(ws);
				const { a, paid } = await inWorkspace(ws, () => {
					const a = getAccount();
					// a member really has access: a paid plan, a free seat of the first rounds, or the Undercut team
					const paid = getBilling().plan !== 'trial' || Boolean(a.beta) || Boolean(a.freeUntil && Date.now() < Date.parse(a.freeUntil)) || isAdmin(a.email);
					return { a, paid };
				});
				if (!a.email || a.noEmails) continue;
				if (a.maker && !a.marketing) continue; // a free account made to launch: only with its yes
				out.set(a.email.toLowerCase(), { email: a.email.toLowerCase(), name: a.name, lang: mailLang(a.language), kind: paid ? 'member' : 'free' });
			} catch {
				/* a broken workspace never stops the others */
			}
		}
	}
	for (const { row, a } of await early().catch(() => [])) {
		const email = row.email.toLowerCase();
		if (out.has(email) || a.unsubscribed || row.status === 'joined') continue;
		out.set(email, { email, name: row.name, lang: mailLang(a.lang), kind: 'waitlist' });
	}
	return [...out.values()];
}

// ---------- campaigns ----------
export type Campaign = { id: string; at: string; subject: string; body: string; cta: string; url: string; to: Audience[]; status: 'sending' | 'sent'; sent: number; failed: number; total: number };
const CAMPAIGNS = 'campaigns';
export const campaigns = () => readMeta<Campaign[]>(CAMPAIGNS, []).catch(() => [] as Campaign[]);
async function saveCampaign(c: Campaign) {
	const list = await campaigns();
	await writeMeta(CAMPAIGNS, [c, ...list.filter((x) => x.id !== c.id)].slice(0, 100));
}

/** The admin writes once (in any language): each person gets it in theirs. */
async function translate(c: { subject: string; body: string; cta: string }, lang: MailLang) {
	const { messages, textOf } = await import('./claude-api.ts');
	const prompt = `Translate this email to ${{ en: 'English', fr: 'French', es: 'Spanish' }[lang]} (keep it as it is if it is already in that language). Keep the tone, the line breaks and any link. Answer ONLY JSON: {"subject":"...","body":"...","cta":"..."}
${JSON.stringify(c)}`;
	try {
		const res = await messages(env.IDEAS_MODEL || 'claude-haiku-5-5', prompt, 3000, 60000);
		const t = textOf(await res.json());
		const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
		return { subject: String(j.subject || c.subject).slice(0, 200), body: String(j.body || c.body).slice(0, 8000), cta: String(j.cta ?? c.cta).slice(0, 60) };
	} catch {
		return c;
	}
}

export function campaignHtml(c: { body: string; cta: string; url: string }, p: { name: string; email: string; lang: MailLang }) {
	const first = p.name.split(' ')[0] ?? '';
	const body = esc(c.body.replace(/\{name\}/g, first))
		.split(/\n{2,}/)
		.map((para) => `<p>${para.replace(/\n/g, '<br>')}</p>`)
		.join('');
	return layout(`${body}${c.cta && /^https:\/\//.test(c.url) ? button(c.url, c.cta) : ''}`, { lang: p.lang, to: p.email });
}

const sending = new Set<string>();
/** Send to the chosen audiences, in the background (about 2 emails a second). A test goes to one address only. */
export async function sendCampaign(input: { subject: string; body: string; cta: string; url: string; to: Audience[] }, test?: { email: string; name: string; lang: MailLang }) {
	if (!emailReady()) throw new Error('Email is not set up (RESEND_API_KEY).');
	const src = { subject: input.subject.trim().slice(0, 200), body: input.body.trim().slice(0, 8000), cta: input.cta.trim().slice(0, 60) };
	if (test) {
		const t = await translate(src, test.lang);
		return sendEmail(test.email, `[TEST] ${t.subject}`, campaignHtml({ ...t, url: input.url }, test), unsubscribeLink(test.email));
	}
	const list = (await people()).filter((p) => input.to.includes(p.kind));
	const c: Campaign = { id: crypto.randomUUID().slice(0, 8), at: new Date().toISOString(), ...src, url: input.url, to: input.to, status: 'sending', sent: 0, failed: 0, total: list.length };
	await saveCampaign(c);
	sending.add(c.id);
	void (async () => {
		const tr: Partial<Record<MailLang, Awaited<ReturnType<typeof translate>>>> = {};
		for (const p of list) {
			tr[p.lang] ??= await translate(src, p.lang);
			const t = tr[p.lang]!;
			const ok = await sendEmail(p.email, t.subject, campaignHtml({ ...t, url: input.url }, p), unsubscribeLink(p.email));
			if (ok) c.sent++;
			else c.failed++;
			if ((c.sent + c.failed) % 10 === 0) await saveCampaign(c).catch(() => null);
			await pause(550);
		}
		c.status = 'sent';
		await saveCampaign(c).catch(() => null);
		sending.delete(c.id);
	})();
	return c;
}

// ---------- the breakdown email, every 3 days ----------
const BD = {
	en: { subject: (n: number, app: string, t: string) => `📚 Breakdown #${n} · ${app}: ${t}`, intro: (n: number) => `Breakdown #${n} is out. Why this app works, how it makes money, its exact marketing and what its users hate:`, why: 'Why it works', revenue: 'Revenue', est: 'Undercut estimate', read: 'Read the breakdown', next: 'The next one in 3 days.' },
	fr: { subject: (n: number, app: string, t: string) => `📚 Breakdown n° ${n} · ${app} : ${t}`, intro: (n: number) => `Le breakdown n° ${n} est sorti. Pourquoi cette app marche, comment elle gagne de l’argent, son marketing exact et ce que ses utilisateurs détestent :`, why: 'Pourquoi ça marche', revenue: 'Revenus', est: 'estimation Undercut', read: 'Lire le breakdown', next: 'Le prochain dans 3 jours.' },
	es: { subject: (n: number, app: string, t: string) => `📚 Breakdown #${n} · ${app}: ${t}`, intro: (n: number) => `Ya está aquí el breakdown #${n}. Por qué funciona esta app, cómo gana dinero, su marketing exacto y lo que odian sus usuarios:`, why: 'Por qué funciona', revenue: 'Ingresos', est: 'estimación Undercut', read: 'Leer el breakdown', next: 'El próximo, dentro de 3 días.' }
};

/** Sends the latest breakdown (the one at the top of the Breakdowns tab) to everyone, once. Called every hour. */
export async function sendBreakdownEmail(force = false, only?: Person) {
	if (!emailReady()) return null;
	const { allEpisodes, episodes } = await import('./episodes.ts');
	const eps = await allEpisodes();
	const last = eps[eps.length - 1];
	if (!last) return null;
	const done = await readMeta<number>('breakdown-mail', 0).catch(() => 0);
	if (!force && done >= last.n) return null;
	if (!force && Date.now() - Date.parse(last.at) > 3 * 864e5) return null; // never an old breakdown as news
	if (!only) await writeMeta('breakdown-mail', last.n); // first, so two runs never send it twice
	const cards: Partial<Record<MailLang, Awaited<ReturnType<typeof episodes>>[number]>> = {};
	for (const l of ['en', 'fr', 'es'] as MailLang[]) cards[l] = (await episodes(l)).find((e) => e.n === last.n);
	const why = new Map<MailLang, string[]>();
	const card = (await cardsOf([last.slug]).catch(() => []))[0];
	for (const l of ['en', 'fr', 'es'] as MailLang[]) why.set(l, (card?.research?.l?.[l]?.why ?? card?.research?.l?.en?.why ?? []).slice(0, 3).map((f) => f.text));
	let sent = 0;
	for (const p of only ? [only] : await people()) {
		const c = cards[p.lang] ?? cards.en;
		if (!c) continue;
		const t = BD[p.lang];
		// members read it in the app; the others on the public page (a few free reads)
		const href = p.kind === 'member' ? `${appUrl()}/app/p/${c.slug}` : `${siteUrl()}/p/${c.slug}`;
		const reasons = (why.get(p.lang) ?? []).map((w, i) => `<p style="margin:8px 0;font-size:15px"><b style="color:#b07d00">${i + 1}.</b> ${esc(w)}</p>`).join('');
		const html = layout(
			`<p style="margin-top:0;color:#666">${t.intro(c.n)}</p>
${c.icon ? `<img src="${esc(c.icon)}" alt="" width="64" height="64" style="border-radius:16px;border:1px solid #eee">` : ''}
<p style="font-size:14px;color:#666;margin:14px 0 4px">${esc(c.name)} · ${esc(c.genre)}</p>
<p style="font-size:24px;line-height:1.25;font-weight:600;margin:0 0 14px">${esc(c.thesis || c.summary)}</p>
${reasons ? `<p style="font-size:13px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:#888;margin:20px 0 6px">${t.why}</p>${reasons}` : ''}
${c.revenue ? `<p style="font-size:14px;background:#f4f4f2;border-radius:14px;padding:14px 16px">${t.revenue}: <b>${esc(c.revenue)}</b>${c.revenueEst ? ` <span style="color:#888">(${t.est})</span>` : ''}</p>` : ''}
${button(href, t.read)}<p style="color:#888;font-size:13px">${t.next}</p>`,
			{ lang: p.lang, to: p.email }
		);
		if (await sendEmail(p.email, t.subject(c.n, c.name, short(c.thesis || c.summary)), html, unsubscribeLink(p.email))) sent++;
		await pause(550);
	}
	return { n: last.n, sent };
}

// ── The market email: once a week (Monday 10:00, Brussels time), how the App Store moved in each zone of Markets.
const MK = {
	en: {
		subject: (top: string) => `The market this week: ${top}`,
		intro: 'How the App Store moved this week, from Undercut’s Markets (Top Grossing).',
		where: 'Figures from the US App Store, the biggest market. In Undercut you can see every continent.',
		moved: (n: number | null) => (n === null ? 'Biggest categories this month' : n === 1 ? 'Moved most since yesterday' : `Moved most in ${n} days`),
		rising: 'Rising',
		beatable: 'Niches with a beatable leader',
		est: 'All figures are Undercut estimates (revenue a month).',
		open: 'Open the markets',
		join: 'See the markets in Undercut'
	},
	fr: {
		subject: (top: string) => `Le marché cette semaine : ${top}`,
		intro: 'Comment l’App Store a bougé cette semaine, d’après les Marchés d’Undercut (Top Grossing).',
		where: 'Chiffres de l’App Store américain, le plus grand marché. Dans Undercut, vous pouvez voir chaque continent.',
		moved: (n: number | null) => (n === null ? 'Les plus grosses catégories ce mois-ci' : n === 1 ? 'Ont le plus bougé depuis hier' : `Ont le plus bougé en ${n} jours`),
		rising: 'En hausse',
		beatable: 'Niches au leader battable',
		est: 'Tous les chiffres sont des estimations Undercut (revenus par mois).',
		open: 'Ouvrir les marchés',
		join: 'Voir les marchés dans Undercut'
	},
	es: {
		subject: (top: string) => `El mercado esta semana: ${top}`,
		intro: 'Cómo se movió el App Store esta semana, según los Mercados de Undercut (Top Grossing).',
		where: 'Cifras del App Store de EE. UU., el mayor mercado. En Undercut puedes verlo por continente.',
		moved: (n: number | null) => (n === null ? 'Las categorías que más ganan este mes' : n === 1 ? 'Las que más se movieron desde ayer' : `Las que más se movieron en ${n} días`),
		rising: 'Suben',
		beatable: 'Nichos con líder batible',
		est: 'Todas las cifras son estimaciones de Undercut (ingresos al mes).',
		open: 'Abrir los mercados',
		join: 'Ver los mercados en Undercut'
	}
};

/** Brussels time now: weekday (0 = Sunday) and hour. Emails go out at Laura's local hours, summer or winter. */
export function brussels(d = new Date()) {
	const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', weekday: 'short', hour: 'numeric', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
	const v = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
	return { weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(v('weekday')), hour: Number(v('hour')) % 24, day: `${v('year')}-${v('month')}-${v('day')}` };
}

/** The weekly market email, one block per zone. Sent on Mondays from 10:00 (Brussels), once a week, to the same people as the breakdown. */
export async function sendMarketEmail(force = false, only?: Person) {
	if (!emailReady()) return null;
	const b = brussels();
	if (!force && (b.weekday !== 1 || b.hour < 10)) return null;
	if (!force && (await readMeta<string>('market-mail', '').catch(() => '')) === b.day) return null;
	const { markets, GENRES, REGIONS } = await import('./markets.ts');
	const { money } = await import('#lib/markets-i18n.ts');
	type Z = keyof typeof REGIONS;
	const zones: { z: Z; m: NonNullable<Awaited<ReturnType<typeof markets>>> }[] = [];
	for (const z of ['na'] as Z[]) { // the email shows one market (the US); the dashboard has every continent
		const m = await markets(z).catch(() => null);
		if (m && Date.now() - Date.parse(m.at) <= 2 * 864e5) zones.push({ z, m }); // never old numbers as news
	}
	if (!zones.length) return null;
	if (!only) await writeMeta('market-mail', b.day); // first, so two runs never send it twice

	// per zone: the longest change we have (up to 7 days), the 2 categories that moved most, the 2 rising apps, 1 beatable niche
	const blocks = zones.map(({ z, m }) => {
		const k = (['7', 'max', '1'] as const).find((x) => m.cats.some((c) => c.changes?.[x] !== null && c.changes?.[x] !== undefined)) ?? null;
		const span = k === '7' ? 7 : k === '1' ? 1 : k === 'max' ? (m.spanDays?.max ?? 1) : null;
		const cats = k ? [...m.cats].filter((c) => c.changes?.[k] !== null && c.changes?.[k] !== undefined).sort((a, c) => Math.abs(c.changes![k]!) - Math.abs(a.changes![k]!)).slice(0, 3) : m.cats.slice(0, 3);
		const rising = (m.movers?.length ? m.movers.map((x) => ({ id: x.id, tag: x.from ? `#${x.from} → #${x.to}` : `#${x.to}` })) : (m.young ?? []).map((id) => ({ id, tag: `#${m.apps[id]?.rank}` }))).filter((x) => m.apps[x.id]).slice(0, 5);
		const niches = m.niches.filter((n) => n.label === 'beatable' && n.count >= 2).slice(0, 3);
		return { z, m, k, span, cats, rising, niches };
	});
	const lead = blocks.flatMap((x) => x.cats.map((c) => ({ x, c, v: x.k ? (c.changes?.[x.k] ?? 0) : 0 }))).sort((a, c) => Math.abs(c.v) - Math.abs(a.v))[0];

	let sent = 0;
	for (const p of only ? [only] : await people()) {
		const t = MK[p.lang];
		const g = (id: string) => GENRES[id]?.[p.lang] ?? '';
		const href = p.kind === 'member' ? `${appUrl()}/app/markets` : siteUrl();
		const body = blocks
			.map(({ z, k, span, cats, rising, niches, m }) => {
				const c = cats.map((c) => { const v = k ? c.changes![k]! : null; return `${esc(g(c.genre))} ${v !== null ? `<b style="color:${v >= 0 ? '#1e7a46' : '#c43d3d'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toLocaleString(p.lang)}%</b>` : `<span style="color:#666">${money(c.low, c.high, p.lang)}</span>`}`; }).join(' · ');
				const r = rising.map((x) => { const a = m.apps[x.id]; return `${a.icon ? `<img src="${esc(a.icon)}" alt="" width="18" height="18" style="border-radius:5px;vertical-align:middle;margin-right:4px">` : ''}<b>${esc(a.name)}</b> <span style="color:#1e7a46">${x.tag}</span>`; }).join('<br>');
				void z;
				return `<div style="border:1px solid #eee;border-radius:16px;padding:14px 16px;margin:12px 0">
<p style="margin:4px 0;font-size:13px;color:#888">${t.moved(span)}</p><p style="margin:2px 0 8px;font-size:14px">${c}</p>
${r ? `<p style="margin:4px 0;font-size:13px;color:#888">${t.rising}</p><p style="margin:2px 0 8px;font-size:14px;line-height:1.7">${r}</p>` : ''}
${niches.length ? `<p style="margin:4px 0;font-size:13px;color:#888">${t.beatable}</p>${niches.map((niche) => `<p style="margin:2px 0;font-size:14px"><b>${esc(niche.name[p.lang])}</b> · ${money(niche.low, niche.high, p.lang)}${niche.why?.rating ? ` · ${niche.why.rating}★` : ''}</p>`).join('')}` : ''}
</div>`;
			})
			.join('');
		const html = layout(`<p style="margin-top:0;color:#666">${t.intro}</p>${body}<p style="color:#888;font-size:12px">${t.est} ${t.where}</p>${button(href, p.kind === 'member' ? t.open : t.join)}`, { lang: p.lang, to: p.email });
		const top = lead ? `${g(lead.c.genre)}${lead.x.k ? ` ${lead.v >= 0 ? '▲' : '▼'} ${Math.abs(lead.v).toLocaleString(p.lang)}%` : ''}` : 'App Store';
		if (await sendEmail(p.email, t.subject(top), html, unsubscribeLink(p.email))) sent++;
		await pause(550);
	}
	return { day: b.day, sent };
}
