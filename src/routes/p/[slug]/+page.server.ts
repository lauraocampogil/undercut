import { error, redirect } from '@sveltejs/kit';
import { walkthroughOf, isWalking, breakdownOf, getProduct, listProducts, lockRows, productSlug, researchOf, isResearching, saveDbProduct, gapIdeaOf } from '#lib/server/public.ts';
import { translateReviews } from '#lib/server/translate.ts';
import { count } from '#lib/server/reviewdb.ts';
import { happyOf, board } from '#lib/server/ranking.ts';
import { pickLang } from '#lib/site-i18n.ts';
import { translateLabels } from '#lib/server/translate.ts';
import * as env from '$app/env/private';
import { dev } from '$app/environment';
import { moneyOf } from '#lib/server/money.ts';
import { cleanFonts } from '#lib/server/breakdown.ts';
import { launchOf, commentsOf, vote, addComment, replyTo, removeComment } from '#lib/server/launches.ts';
import { fullAccess } from '#lib/server/access.ts';
import { failedAttempt, tooManyAttempts } from '#lib/server/auth.ts';
import { sendEmail } from '#lib/server/email.ts';
import { layout, button, appUrl, unsubscribeLink } from '#lib/server/mails.ts';
import { getAccount, loadWorkspace } from '#lib/server/store.ts';
import { inWorkspace } from '#lib/server/context.ts';
import { fail } from '@sveltejs/kit';

const wsOf = (locals: App.Locals) => ((locals as any).ws as string | undefined) ?? 'local';
import { episodeOf } from '#lib/server/episodes.ts';
import { within } from '#lib/server/within.ts';
import { estimate } from '#lib/estimate.ts';

const FREE_READS = 2; // case studies a visitor reads before the "create a free account" pop-up

// One product as a case study: what it is, how big it is, how it markets itself, what it runs on, how it looks,
// what its users love and hate, and the gap in its market.
export const load = async ({ params, locals, url, cookies, request }) => {
	// signed in: the case study opens inside the dashboard (with its tabs)
	const inApp = url.pathname.startsWith('/app/');
	if (locals.user && !inApp) redirect(307, `/app/p/${params.slug}${url.search}`);
	const T: Record<string, number> = {};
	let t0 = Date.now();
	const lap = (k: string) => ((T[k] = Date.now() - t0), (t0 = Date.now()));
	const p = await getProduct(params.slug);
	lap('product');
	if (!p) error(404, 'This product is not on Undercut yet.');
	const a = p.analysis;
	const lang = pickLang(url, cookies.get('lang'), request.headers.get('accept-language'));

	// the breakdown is made once a week; a missing or old one is made in the background (the page never waits)
	const fresh = p.breakdown && Date.now() - Date.parse(p.breakdown.at) < 7 * 864e5;
	if (!fresh) void breakdownOf(p.slug).catch(() => null);
	const bd = p.breakdown ? { ...p.breakdown, brand: p.breakdown.brand ? { ...p.breakdown.brand, fonts: cleanFonts(p.breakdown.brand.fonts) } : p.breakdown.brand } : null;

	const apps = [a.main, ...a.competitors];
	const themes = a.themes.filter((t) => t.kind !== 'reliability');
	const loves = themes
		.filter((t) => t.type === 'praise')
		.map((t) => ({ id: t.id, label: t.label, n: count(a.main, t.id) }))
		.filter((t) => t.n > 0)
		.sort((x, y) => y.n - x.n)
		.slice(0, 4);
	const asks = themes
		.filter((t) => t.type === 'complaint')
		.map((t) => ({ id: t.id, label: t.label, kind: t.kind ?? 'other', n: count(a.main, t.id) }))
		.filter((t) => t.n > 0)
		.sort((x, y) => y.n - x.n)
		.slice(0, 6);
	// the gap: asked for in at least 3 of the 4 apps (nobody does it well)
	const gaps = themes
		.filter((t) => t.type === 'complaint')
		.map((t) => {
			const counts = apps.map((x) => count(x, t.id));
			return { label: t.label, counts, hit: counts.filter((n) => n >= 2).length, total: counts.reduce((s, n) => s + n, 0) };
		})
		.filter((g) => g.hit >= 3 && g.total >= 10)
		.sort((x, y) => y.hit - x.hit || y.total - x.total)
		.slice(0, 3);
	// what users ask for most in each of the 4 apps (for the side-by-side table)
	const complaints = themes.filter((t) => t.type === 'complaint');
	const topAsk = apps.map((x) => {
		const best = complaints.map((t) => ({ label: t.label, n: count(x, t.id) })).sort((u, v) => v.n - u.n)[0];
		return best && best.n > 0 ? best : null;
	});
	const desc = bd?.site?.description?.replace(/&#x27;|&#39;/g, '’').replace(/&amp;/g, '&').replace(/&quot;/g, '"') ?? '';
	const labels = [...loves, ...asks, ...gaps, ...topAsk.filter((x): x is { label: string; n: number } => Boolean(x))].map((x) => x.label).concat(desc ? [desc] : []);
	const tr = lang === 'en' ? {} : await within(translateLabels(labels, lang), 600, {} as Record<string, string>);
	const t = (s: string) => tr[s] ?? s;
	lap('labels');

	const b = await within(board(), 400, null);
	lap('board');
	const happyBy = new Map((b?.loved ?? []).map((r) => [r.slug, r.happy]));
	const signedIn = Boolean(locals.user);

	// free reading, then the pop-up: count the case studies a visitor opened (cookie, no account)
	let gate = false;
	if (!signedIn) {
		const read = (cookies.get('uc_reads') ?? '').split('.').filter(Boolean).slice(-20);
		if (!read.includes(p.slug)) read.push(p.slug);
		cookies.set('uc_reads', read.join('.'), { path: '/', maxAge: 30 * 864e2, httpOnly: true, sameSite: 'lax' });
		gate = read.length > FREE_READS && !(dev && url.searchParams.has('full')); // dev: ?full shows the whole page
	}

	// real quotes under each ask and each love, in the reader's language (translated once, kept in the page)
	const pick = (id: string, low: boolean, n: number) =>
		a.main.reviews
			.filter((r) => r.theme === id && (low ? r.stars <= 3 : r.stars >= 4) && r.text.length >= 40)
			.sort((x, y) => y.date.localeCompare(x.date))
			.slice(0, n);
	const quoteSets = gate ? [] : [...asks.slice(0, 4).map((x) => ({ id: x.id, rs: pick(x.id, true, 2) })), ...loves.map((l) => ({ id: l.id, rs: pick(l.id, false, 1) }))];
	const qids = quoteSets.flatMap((q) => q.rs.map((r) => r.id));
	// translated in the background when slow; the page shows the original words meanwhile
	const quotesReady = !(qids.length && lang !== 'en') || (await within(translateReviews(a, qids, lang, () => saveDbProduct(p)).then(() => true), 600, false));
	lap('quotes');
	const texts = (a.tr?.[lang]?.texts ?? {}) as Record<string, { title: string; text: string }>;
	const quotes: Record<string, { text: string; stars: number; source: string; date: string }[]> = {};
	for (const q of quoteSets) quotes[q.id] = q.rs.map((r) => ({ text: (texts[r.id]?.text ?? r.text).replace(/\s+/g, ' ').slice(0, 260), stars: r.stars, source: r.source ?? 'appstore', date: r.date.slice(0, 10) }));

	// what public sources say (web search, sourced): made once, in the background the first time
	const rs = p.research ?? null;
	if (!gate && (!rs || Date.now() - Date.parse(rs.at) > 30 * 864e5)) void researchOf(p.slug).catch((e) => console.warn('[research]', (e as Error).message));
	if (bd && !bd.brand && !gate) void breakdownOf(p.slug, true).catch(() => null);
	// the gap, always written out (made once in the background)
	const fresh2 = p.gapIdea && (p.gapIdea.v ?? 1) >= 2;
	if (!gate && !fresh2) void gapIdeaOf(p.slug).catch(() => null);
	const gi = fresh2 ? p.gapIdea! : null;
	const gl = gi ? (gi.l[lang as 'en' | 'fr' | 'es'] ?? gi.l.en) : null;
	const rl = rs?.l ? (rs.l[lang as 'en' | 'fr' | 'es'] ?? rs.l.en) : null;
	const money = gate ? null : await within(moneyOf(apps.map((x) => x.app)), 900, null);
	lap('money');
	// a breakdown gets its walkthrough (the app screen by screen, from its store screenshots), made once in the background
	const episode = await episodeOf(p.slug).catch(() => null);
	const walk = p.walkthrough ?? null;
	if (episode && !walk && !gate && p.breakdown?.screens?.length) void walkthroughOf(p.slug).catch((e) => console.warn('[walkthrough]', (e as Error).message));
	const launchInfo = await launchOf(p.slug, locals.user ? wsOf(locals) : null).catch(() => null);
	const comments = launchInfo ? await commentsOf(p.slug) : [];
	const st = p.story;
	const story = st ? { name: st.name, link: st.link, revenue: st.revenue, stack: st.stack, at: st.at, advice: st.advice, written: st.written?.[lang as 'en' | 'fr' | 'es'] ?? st.written?.en ?? null, raw: st.written ? null : { started: st.started, firstUsers: st.firstUsers, growth: st.growth } } : null;
	return {
		lang,
		inApp,
		gate,
		estimate: bd && !bd.revenue ? estimate({ installs: bd.traction.installs, ratings: bd.traction.ratings ?? (a.main.app.count || null), price: bd.pricing.price ?? a.main.app.price, iap: bd.pricing.iap, grossing: bd.traction.grossing, released: bd.traction.released }) : null,
		told: url.searchParams.has('told') && Boolean(p.story),
		money,
		episode,
		walkthrough: gate || !walk ? null : { screens: walk.screens, ...(walk.l[lang as 'en' | 'fr' | 'es'] ?? walk.l.en) },
		walking: !gate && !walk && Boolean(episode) && isWalking(p.slug),
		research: gate ? (rl ? { summary: rl.summary } : null) : rl ? { ...rl, founded: rs!.founded, sources: rs!.sources, at: rs!.at } : null,
		researching: !rs && isResearching(p.slug),
		researched: Boolean(rs),
		gapIdea: gate || !gi || !gl ? null : { kind: gi.kind, ...gl, raw: gi.l.en.title },
		quotes,
		pending: !gate && (!quotesReady || !money || (Boolean(episode) && !walk && isWalking(p.slug))),
		topAsk: topAsk.map((x) => (x ? { label: t(x.label), n: x.n } : null)),
		launch: launchInfo,
		comments: comments.map((c) => ({ id: c.id, at: c.at, name: c.name, text: c.text, reply: c.reply ?? null, mine: Boolean(locals.user && c.by === wsOf(locals)) })),
		member: fullAccess(locals),
		founder: Boolean(locals.user && p.story && p.story.ws === wsOf(locals)),
		story: gate && story ? { ...story, written: story.written ? { ...story.written, story: story.written.story.slice(0, 1) } : null, raw: null } : story,
		signedIn,
		waitlist: env.WAITLIST === 'on' && !signedIn,
		slug: p.slug,
		updatedAt: p.updatedAt,
		app: { name: a.main.app.name, icon: a.main.app.icon, genre: a.main.app.genre, seller: a.main.app.seller, url: a.main.app.url, domain: bd?.domain ?? a.main.app.domain ?? null },
		desc: desc ? t(desc) : null,
		bd: gate ? (bd ? { ...bd, marketing: [], tools: [], screens: bd.screens.slice(0, 1) } : null) : bd, // behind the pop-up: only the top of the page is sent
		happy: happyOf(p),
		reviews: p.stats.reviews,
		loves: gate ? [] : loves.map((x) => ({ ...x, label: t(x.label) })),
		asks: gate ? [] : asks.map((x) => ({ ...x, label: t(x.label) })),
		gaps: gate ? [] : gaps.map((g) => ({ ...g, raw: g.label, label: t(g.label) })),
		apps: apps.map((x) => ({ name: x.app.name, icon: x.app.icon, slug: productSlug(x.app), happy: happyBy.get(productSlug(x.app)) ?? null })),
		_t: dev ? T : undefined
	};
};

// the founder of a launch, to tell them about a new comment
async function founderEmail(ws: string) {
	try {
		await loadWorkspace(ws);
		return await inWorkspace(ws, () => {
			const a = getAccount();
			return a.email && !a.noEmails ? { email: a.email, lang: a.language } : null;
		});
	} catch {
		return null;
	}
}
const NEW = {
	en: { subject: (app: string) => `New comment on ${app}`, body: (who: string, app: string) => `${who} left a comment on the launch of ${app}:`, cta: 'Reply' },
	fr: { subject: (app: string) => `Nouveau commentaire sur ${app}`, body: (who: string, app: string) => `${who} a laissé un commentaire sur le lancement de ${app} :`, cta: 'Répondre' },
	es: { subject: (app: string) => `Nuevo comentario en ${app}`, body: (who: string, app: string) => `${who} ha dejado un comentario en el lanzamiento de ${app}:`, cta: 'Responder' }
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

// votes and comments: members only (one vote per account); the founder answers the comments
export const actions = {
	vote: async ({ params, locals, getClientAddress }) => {
		if (!locals.user) return fail(401, { signIn: true });
		if (!fullAccess(locals)) return fail(403, { members: true });
		const key = `vote|${getClientAddress()}`;
		if (tooManyAttempts(key)) return fail(429, {});
		failedAttempt(key);
		const n = await vote(params.slug, wsOf(locals));
		if (n == null) return fail(404, {});
		return { voted: n };
	},
	comment: async ({ params, locals, request, getClientAddress }) => {
		if (!locals.user) return fail(401, { signIn: true });
		const p = await getProduct(params.slug);
		const founder = Boolean(p?.story && p.story.ws === wsOf(locals));
		if (!fullAccess(locals) && !founder) return fail(403, { members: true });
		const key = `comment|${getClientAddress()}`;
		if (tooManyAttempts(key)) return fail(429, { commentError: 'tries' });
		failedAttempt(key); // 10 comments per 15 minutes at most
		const text = String((await request.formData()).get('text') ?? '').trim().slice(0, 1000);
		if (text.length < 3) return fail(400, { commentError: 'short' });
		if (!(await launchOf(params.slug, null))) return fail(404, {});
		const name = locals.user.name || locals.user.email.split('@')[0];
		await addComment(params.slug, { by: wsOf(locals), name, text });
		// tell the founder (not when they comment on their own launch)
		if (p?.story?.ws && !founder) {
			const to = await founderEmail(p.story.ws);
			if (to) {
				const t = NEW[(to.lang === 'fr' || to.lang === 'es' ? to.lang : 'en') as 'en' | 'fr' | 'es'];
				const app = p.analysis.main.app.name;
				void sendEmail(to.email, t.subject(app), layout(`<p style="margin-top:0">${esc(t.body(name, app))}</p><blockquote style="margin:16px 0;padding:12px 16px;border-left:3px solid #ffd76a;background:#fafaf8;color:#333">${esc(text)}</blockquote>${button(`${appUrl()}/app/p/${params.slug}#comments`, t.cta)}`, { lang: to.lang, to: to.email }), unsubscribeLink(to.email));
			}
		}
		return { commented: true };
	},
	reply: async ({ params, locals, request }) => {
		const p = await getProduct(params.slug);
		if (!locals.user || !p?.story || p.story.ws !== wsOf(locals)) return fail(403, {});
		const f = await request.formData();
		const text = String(f.get('text') ?? '').trim().slice(0, 1000);
		if (text.length < 2) return fail(400, {});
		await replyTo(params.slug, String(f.get('id') ?? ''), text);
		return { replied: true };
	},
	remove: async ({ params, locals, request }) => {
		if (!locals.user) return fail(401, {});
		await removeComment(params.slug, String((await request.formData()).get('id') ?? ''), wsOf(locals));
		return { removed: true };
	}
};
