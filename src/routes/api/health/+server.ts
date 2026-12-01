import { error, json, redirect } from '@sveltejs/kit';
import { addLogin, createWorkspace, getAccount, loadWorkspace, lookupLogin, saveAccount } from '#lib/server/store.ts';
import { inWorkspace } from '#lib/server/context.ts';
import { startSession } from '#lib/server/auth.ts';
import { dev } from '$app/environment';
import * as env from '$app/env/private';
import { getProduct, listProducts, productsWithIdeas } from '#lib/server/public.ts';
import { lastAiText, refresh, regroup } from '#lib/server/reviewdb.ts';
import { ideasError, makeIdeas } from '#lib/server/opportunities.ts';

// Dev only: is Claude reachable, and how long do the database queries take?
export const GET = async ({ url, cookies, request }) => {
	if (!dev) error(404);
	if (url.searchParams.get('tpraw')) {
		const r = await fetch(`https://www.trustpilot.com/review/${url.searchParams.get('tpraw')}?languages=all`, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36', 'accept-language': 'en' } });
		const t = await r.text();
		const m = t.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
		let keys: unknown = null;
		try { const pp = m ? JSON.parse(m[1])?.props?.pageProps : null; keys = pp ? { keys: Object.keys(pp).slice(0, 30), reviews: Array.isArray(pp.reviews) ? pp.reviews.length : typeof pp.reviews } : null; } catch (e) { keys = String(e); }
		return json({ status: r.status, len: t.length, next: Boolean(m), keys, title: (t.match(/<title>([^<]*)/) || [])[1] });
	}
	if (url.searchParams.get('tp')) {
		const { fromTrustpilot, resolveProduct } = await import('#lib/server/reviewdb.ts');
		const app = await resolveProduct(url.searchParams.get('tp')!);
		const r = app ? await fromTrustpilot(app, true).catch((e) => String(e)) : 'not found';
		return json({ app: app && { name: app.name, domain: app.domain, url: app.url }, n: Array.isArray(r) ? r.length : r, sample: Array.isArray(r) ? r.slice(0, 2).map((x) => `${x.stars}★ ${x.title}`) : null });
	}
	if (url.searchParams.get('stripetest')) {
		// dev only: does the Stripe key have the permissions Undercut needs? Nothing is charged; the test session is expired at once.
		const env = (await import('$app/env/private')) as unknown as Record<string, string | undefined>;
		const key = env.STRIPE_SECRET_KEY ?? '';
		const call = async (method: string, path: string, body?: Record<string, string>) => {
			const r = await fetch(`https://api.stripe.com/v1/${path}`, { method, headers: { authorization: `Bearer ${key}`, 'content-type': 'application/x-www-form-urlencoded' }, body: body ? new URLSearchParams(body) : undefined });
			const j = await r.json().catch(() => ({}));
			return { ok: r.ok, status: r.status, error: j?.error?.message?.slice(0, 160), id: j?.id, amount: j?.unit_amount, currency: j?.currency };
		};
		const out: Record<string, unknown> = { keyType: key.slice(0, 8) };
		out.price49 = await call('GET', `prices/${env.STRIPE_PRICE_DATABASE}`);
		out.price29 = await call('GET', `prices/${env.STRIPE_PRICE_FOUNDER}`);
		const s = await call('POST', 'checkout/sessions', { mode: 'subscription', 'line_items[0][price]': env.STRIPE_PRICE_FOUNDER ?? '', 'line_items[0][quantity]': '1', success_url: 'https://app.getundercut.app/app/settings/billing?session_id={CHECKOUT_SESSION_ID}', cancel_url: 'https://app.getundercut.app/app/settings/billing' });
		out.checkout = { ok: s.ok, status: s.status, error: s.error };
		if (s.id) out.readSession = await call('GET', `checkout/sessions/${s.id}`).then((x) => ({ ok: x.ok, error: x.error }));
		if (s.id) out.expire = await call('POST', `checkout/sessions/${s.id}/expire`).then((x) => ({ ok: x.ok, error: x.error }));
		out.subscriptions = await call('GET', 'subscriptions?limit=1').then((x) => ({ ok: x.ok, error: x.error }));
		out.customers = await call('GET', 'customers?limit=1').then((x) => ({ ok: x.ok, error: x.error }));
		out.portal = await call('GET', 'billing_portal/configurations?limit=1').then((x) => ({ ok: x.ok, error: x.error }));
		return json(out);
	}
	if (url.searchParams.get('launchcheck')) {
		// what the launch needs, without showing any secret
		const env = await import('$app/env/private');
		const set = (k: string) => Boolean((env as unknown as Record<string, string | undefined>)[k]);
		let resend: unknown = null;
		try {
			const r = await fetch('https://api.resend.com/domains', { headers: { authorization: `Bearer ${(env as unknown as Record<string, string>).RESEND_API_KEY}` } });
			const j = await r.json();
			resend = r.ok ? (j.data ?? []).map((d: { name: string; status: string }) => `${d.name}: ${d.status}`) : `error ${r.status}`;
		} catch (e) {
			resend = String(e);
		}
		const from = String((env as unknown as Record<string, string | undefined>).ALERTS_FROM ?? '').replace(/.*</, '').replace('>', '');
		return json({ resend, fromDomain: from.split('@')[1] ?? '', vars: Object.fromEntries(['WAITLIST', 'SESSION_SECRET', 'CRON_SECRET', 'SITE_URL', 'PUBLIC_BASE_URL', 'ORIGIN', 'ANTHROPIC_API_KEY', 'ADMIN_EMAILS', 'RESEND_API_KEY', 'STRIPE_SECRET_KEY', 'STRIPE_PRICE_DATABASE', 'STRIPE_PRICE_FOUNDER', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].map((k) => [k, set(k)])) });
	}
	if (url.searchParams.get('rebuildSlug')) {
		const { rebuildSlug } = await import('#lib/server/rebuild.ts');
		return json(await rebuildSlug(url.searchParams.get('rebuildSlug')!));
	}
	if (url.searchParams.get('rebuild')) {
		const { rebuildSecondHand } = await import('#lib/server/rebuild.ts');
		return json(await rebuildSecondHand(Number(url.searchParams.get('rebuild')) || 3, url.searchParams.get('visible') === '1'));
	}
	if (url.searchParams.get('secondhand')) {
		const { secondHandSlugs } = await import('#lib/server/public.ts');
		const l = await secondHandSlugs();
		return json({ n: l.length, hidden: l.filter((x) => x.hidden).length, names: l.map((x) => x.name) });
	}
	if (url.searchParams.get('analyze')) {
		const { analyze, count, timings } = await import('#lib/server/reviewdb.ts');
		const t = Date.now();
		const ev: { at: number; stage: string; info: string }[] = [];
		const a = await analyze(url.searchParams.get('analyze')!, undefined, undefined, (e) => ev.push({ at: (Date.now() - t) / 1000, stage: e.stage, info: JSON.stringify(e).slice(0, 160) }));
		const top = a.themes.filter((x) => x.type === 'complaint').map((x) => ({ label: x.label, kind: x.kind, n: count(a.main, x.id), rivals: a.competitors.map((c) => count(c, x.id)) })).sort((x, y) => y.n - x.n).slice(0, 14);
		return json({ s: (Date.now() - t) / 1000, product: a.main.app.name, competitors: a.competitors.map((c) => c.app.name), reviews: a.main.reviews.length, bad: a.main.reviews.filter((r) => !r.stars || r.stars <= 3).length, badShare: a.main.badShare, note: a.themeNote ?? null, events: ev, timings, top });
	}
	if (url.searchParams.get('hosttest')) return json({ host: request.headers.get('host'), xf: request.headers.get('x-forwarded-host'), urlHost: url.host });
	if (url.searchParams.get('domaintest')) {
		const { resolveProduct, officialDomain } = await import('#lib/server/reviewdb.ts');
		const out: Record<string, unknown> = {};
		for (const t of url.searchParams.get('domaintest')!.split(',')) {
			const app = await resolveProduct(t);
			out[t] = app ? { name: app.name, typed: app.domain ?? null, official: await officialDomain(app) } : null;
		}
		return json(out);
	}
	if (url.searchParams.get('ideatest')) {
		const { ideaOf } = await import('#lib/server/idea-of-day.ts');
		const t = Date.now();
		const i = await ideaOf();
		return json({ s: (Date.now() - t) / 1000, idea: i });
	}
	if (url.searchParams.get('seedsmall')) {
		const { seedSmall, smallJob } = await import('#lib/server/seed-small.ts');
		const v = url.searchParams.get('seedsmall')!;
		return json(v === 'status' ? smallJob : await seedSmall(Number(v) || 10));
	}
	if (url.searchParams.get('perf')) {
		const pub = await import('#lib/server/public.ts');
		const t = (n: string, a: number) => `${n} ${Date.now() - a}ms`;
		const out: string[] = [];
		let a = Date.now();
		await pub.listProducts();
		out.push(t('listProducts', a));
		a = Date.now();
		await pub.listProducts();
		out.push(t('listProducts again', a));
		a = Date.now();
		await pub.getProduct('dribbleup');
		out.push(t('getProduct', a));
		a = Date.now();
		await pub.readMeta('episodes', []);
		out.push(t('readMeta', a));
		a = Date.now();
		const { syncSubscription } = await import('#lib/server/billing.ts');
		await syncSubscription().catch(() => null);
		out.push(t('syncSubscription', a));
		a = Date.now();
		const { ideaIfReady } = await import('#lib/server/idea-of-day.ts');
		await ideaIfReady();
		out.push(t('ideaIfReady', a));
		return json(out);
	}
	if (url.searchParams.get('resetepisodes')) {
		const { resetEpisodes } = await import('#lib/server/episodes.ts');
		await resetEpisodes(url.searchParams.get('resetepisodes')!);
		return json({ ok: true });
	}
	if (url.searchParams.get('mkplan')) {
		const { setMyApp, makePlan } = await import('#lib/server/my-app.ts');
		const t = Date.now();
		try {
			const { allWorkspaces, loadWorkspace } = await import('#lib/server/store.ts');
			const { inWorkspace } = await import('#lib/server/context.ts');
			const { clearMyApp } = await import('#lib/server/my-app.ts');
			const ws = (await allWorkspaces())[0];
			await loadWorkspace(ws, true);
			const out = await inWorkspace(ws, async () => {
				const me = await setMyApp(url.searchParams.get('mkplan')!);
				const plan = me ? await makePlan(url.searchParams.get('lang') ?? 'es') : null;
				clearMyApp(); // a test: leave the account as it was
				return { me, plan };
			});
			return json({ s: (Date.now() - t) / 1000, ...out });
		} catch (e) {
			return json({ error: (e as Error).message, stack: (e as Error).stack?.slice(0, 600) });
		}
	}
	if (url.searchParams.get('people')) {
		const { people } = await import('#lib/server/marketing.ts');
		const t = Date.now();
		const list = await people();
		return json({ list: list.map((p) => `${p.kind}: ${p.email.replace(/^(.{3}).*(@.*)$/, '$1…$2')}`), s: (Date.now() - t) / 1000, member: list.filter((p) => p.kind === 'member').length, free: list.filter((p) => p.kind === 'free').length, waitlist: list.filter((p) => p.kind === 'waitlist').length });
	}
	if (url.searchParams.get('reddittest')) {
		const { search } = await import('#lib/server/reddit-asks.ts');
		const t = Date.now();
		try {
			const r = await search(url.searchParams.get('reddittest')!);
			return json({ s: (Date.now() - t) / 1000, r });
		} catch (e) {
			return json({ s: (Date.now() - t) / 1000, error: (e as Error).message });
		}
	}
	if (url.searchParams.get('researchtest')) {
		const { research } = await import('#lib/server/research.ts');
		const t = Date.now();
		try {
			const r = await research({ name: url.searchParams.get('researchtest')!, genre: url.searchParams.get('genre') ?? 'App', domain: url.searchParams.get('domain') });
			return json({ s: (Date.now() - t) / 1000, r });
		} catch (e) {
			return json({ s: (Date.now() - t) / 1000, error: (e as Error).message });
		}
	}
	if (url.searchParams.get('storytest')) {
		const { writeStory } = await import('#lib/server/founder-story.ts');
		const t = Date.now();
		const w = await writeStory({ name: 'Test Run', genre: 'Health & Fitness' }, { name: 'Ana', link: '', revenue: '$300/month', started: 'I run every day and no app planned my long runs around my football training, so I built one in SvelteKit over 3 weekends.', firstUsers: 'I posted the beta in r/running and my club WhatsApp group, about 40 people tried it in the first week.', growth: 'TikTok videos of my own training plans, one per day.', stack: 'SvelteKit, Supabase, RevenueCat', advice: 'Ship in two weeks and talk to users every day.' });
		return json({ s: (Date.now() - t) / 1000, w });
	}
	if (url.searchParams.get('plantest')) {
		const { startPlan } = await import('#lib/server/start-plan.ts');
		const t = Date.now();
		const p = await startPlan({ idea: url.searchParams.get('plantest')! }, url.searchParams.get('lang') ?? 'es');
		return json({ s: (Date.now() - t) / 1000, p });
	}
	if (url.searchParams.get('bdall')) {
		const { breakdownAll, breakdownJob } = await import('#lib/server/public.ts');
		return json(url.searchParams.get('bdall') === 'status' ? breakdownJob : await breakdownAll());
	}
	if (url.searchParams.get('bdtest')) {
		const { breakdownOf } = await import('#lib/server/public.ts');
		const out: Record<string, unknown> = {};
		for (const slug of url.searchParams.get('bdtest')!.split(',')) out[slug] = await breakdownOf(slug, true).catch((e) => String(e));
		return json(out);
	}
	if (url.searchParams.get('board')) {
		const { board } = await import('#lib/server/ranking.ts');
		const b = await board();
		return json({ total: b.total, hasMoves: b.hasMoves, loved: b.loved.slice(0, 12).map((r) => `${r.rank}. ${r.name} ${r.happy}% (${r.reviews}) ${r.rating ?? ''}`), complained: b.complained.slice(0, 12).map((r) => `${r.rank}. ${r.name} ${r.happy}% · ${r.top ?? ''}`) });
	}
	if (url.searchParams.get('resolve')) {
		const { resolveProduct } = await import('#lib/server/reviewdb.ts');
		const out: Record<string, unknown> = {};
		for (const t of url.searchParams.get('resolve')!.split(',')) out[t] = (await resolveProduct(t))?.name ?? null;
		return json(out);
	}
	if (url.searchParams.get('market')) {
		const { resolveMarket, resolveMarketApps } = await import('#lib/server/reviewdb.ts');
		const { searchMarket } = await import('#lib/server/appstore.ts');
		const terms = url.searchParams.get('market')!.split(',');
		const out: Record<string, unknown> = {};
		for (const t of terms) out[t] = { hits: (await searchMarket(t, 'us')).slice(0, 5).map((h: { name: string; count: number }) => `${h.name} (${h.count})`), leader: (await resolveMarket(t))?.name ?? null, niche: (await resolveMarketApps(t)).map((a) => a.name) };
		return json(out);
	}
	if (url.searchParams.get('fomo')) {
		const { seatsLeft } = await import('#lib/server/beta-invite.ts');
		const { listProducts } = await import('#lib/server/public.ts');
		const all = await listProducts();
		return json({ seats: await seatsLeft(), recent24h: all.filter((r) => Date.now() - Date.parse(r.updatedAt) < 864e5).map((r) => `${r.app.name} ${r.updatedAt}`).slice(0, 10) });
	}
	if (url.searchParams.get('impact')) {
		const { getProduct } = await import('#lib/server/public.ts');
		const { wants } = await import('#lib/server/report.ts');
		const { switches } = await import('#lib/server/impact.ts');
		const p = await getProduct(url.searchParams.get('impact')!);
		if (!p) return json({ error: 'no product' });
		const w = wants(p.analysis);
		const sw = switches(p.analysis);
		if (url.searchParams.get('gaps')) {
			const apps = [p.analysis.main, ...p.analysis.competitors];
			const rows = w.list.filter((x) => x.kind !== 'reliability').map((x) => {
				const counts = [x.n, ...x.others];
				const shares = counts.map((n, i) => n / Math.max(1, apps[i].reviews.length));
				return { label: x.label, counts, hit: counts.filter((n) => n >= 2).length, total: counts.reduce((s, n) => s + n, 0) };
			});
			return json({ apps: apps.map((x) => x.app.name), gaps: rows.filter((g) => g.hit >= 3 && g.total >= 10).map((g) => `${g.label} ${g.counts.join('/')}`), all: rows.slice(0, 12).map((g) => `${g.hit} ${g.counts.join('/')} ${g.label.slice(0, 50)}`), sizes: apps.map((x) => x.reviews.length) });
		}
		if (url.searchParams.get('doneAt')) {
			const { fixResult } = await import('#lib/server/impact.ts');
			const m = p.analysis.main;
			return json(w.list.slice(0, 4).map((x) => {
				m.fixes = { [x.id]: { status: 'fixed', at: url.searchParams.get('doneAt')! } };
				return { label: x.label, r: fixResult(m, x.id) };
			}));
		}
		return json({ name: p.analysis.main.app.name, comps: p.analysis.competitors.map((c) => c.app.name), top: w.list.slice(0, 8).map((x) => ({ label: x.label, n: x.n, low: x.low, jump: x.jump })), lost: sw.lost.map((x) => ({ name: x.name, n: x.n, q: x.quotes.map((q) => q.from + ': ' + q.text.slice(0, 110)) })), won: sw.won.map((x) => ({ name: x.name, n: x.n, q: x.quotes.map((q) => q.from + ': ' + q.text.slice(0, 110)) })) });
	}
	if (url.searchParams.get('peek')) {
		const { getAnalysis } = await import('#lib/server/reviewdb.ts');
		const a = getAnalysis(url.searchParams.get('peek')!);
		const p = a?.competitors.find((c) => c.app.name === url.searchParams.get('app'));
		return json(p?.reviews.filter((r) => r.theme === url.searchParams.get('theme')).slice(0, 8).map((r) => `${r.stars}★ ${r.text.slice(0, 140)}`) ?? []);
	}
	if (url.searchParams.get('testemails')) {
		// dev only: the waitlist emails, the welcome email and the monthly report, sent to one address
		const to = url.searchParams.get('testemails')!;
		const l = url.searchParams.get('lang') ?? 'es';
		const { sendSamples } = await import('#lib/server/beta-invite.ts');
		const { sendEmail } = await import('#lib/server/email.ts');
		const { welcomeEmail, welcomeSubject } = await import('#lib/server/mails.ts');
		const { weeklyWatch } = await import('#lib/server/watch.ts');
		const out: Record<string, unknown> = url.searchParams.get('only') === 'account' ? {} : await sendSamples(to, l, url.origin);
		out.welcome = await sendEmail(to, welcomeSubject(l), welcomeEmail('Laura', to, l));
		const report = await weeklyWatch(url.origin, true);
		out.monthly = report ? await sendEmail(to, 'Your monthly Undercut report (sample)', report) : 'nothing followed';
		return json(out);
	}
	if (url.searchParams.get('watchtest')) {
		const { weeklyWatch } = await import('#lib/server/watch.ts');
		const html = await weeklyWatch(url.origin, true);
		return new Response(html || 'nothing watched', { headers: { 'content-type': 'text/html; charset=utf-8' } });
	}
	// dev only: sign in as a throwaway test account to check the dashboard
	if (url.searchParams.get('devlogin')) {
		const email = 'dev-test@getundercut.app';
		let ws = await lookupLogin(email);
		if (!ws) {
			ws = await createWorkspace('Dev test');
			await addLogin(email, ws);
		}
		await loadWorkspace(ws, true);
		await inWorkspace(ws, () => {
			if (!getAccount().email) saveAccount({ name: 'Dev test', email, language: 'en' });
			startSession(cookies, email, false);
		});
		redirect(303, '/app/analyses');
	}
	const rs = url.searchParams.get('refresh');
	if (rs) {
		const p = await getProduct(rs);
		if (!p) return json({ error: 'no product' });
		const a = structuredClone(p.analysis);
		a.themeNote = 'x'; // force the full regroup, the slowest case
		const t = Date.now();
		const b = await refresh(a);
		return json({ ms: Date.now() - t, note: b.themeNote ?? null, themes: b.themes.length, reviews: [b.main, ...b.competitors].reduce((s, x) => s + x.reviews.length, 0) });
	}
	const slug = url.searchParams.get('regroup');
	if (slug) {
		const p = await getProduct(slug);
		if (!p) return json({ error: 'no product' });
		const t = Date.now();
		const a = await regroup(structuredClone(p.analysis));
		if (url.searchParams.get('ideas')) {
			const t2 = Date.now();
			const ideas = await makeIdeas(a);
			return json({ groupMs: t2 - t, ideasMs: Date.now() - t2, error: ideas ? null : ideasError(), ideas });
		}
		return json({ ms: Date.now() - t, note: a.themeNote ?? null, themes: a.themes.map((x) => x.label), assigned: a.main.reviews.filter((r) => r.theme).length, total: a.main.reviews.length, raw: lastAiText().slice(0, 1500) });
	}
	const out: Record<string, unknown> = { model: env.ANTHROPIC_MODEL, reviewsModel: env.REVIEWS_MODEL ?? '(default claude-haiku-5-5)' };
	for (const model of [env.REVIEWS_MODEL || 'claude-haiku-5-5', env.ANTHROPIC_MODEL || 'claude-sonnet-5-5']) {
		const t = Date.now();
		try {
			const res = await fetch('https://api.anthropic.com/v1/messages', {
				method: 'POST',
				headers: { 'x-api-key': env.ANTHROPIC_API_KEY ?? '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
				body: JSON.stringify({ model, max_tokens: 10, messages: [{ role: 'user', content: 'Say ok' }] })
			});
			out[model] = { status: res.status, ms: Date.now() - t, body: (await res.text()).slice(0, 200) };
		} catch (e) {
			out[model] = { error: (e as Error).message };
		}
	}
	let t = Date.now();
	try {
		out.listProducts = { n: (await listProducts()).length, ms: Date.now() - t };
	} catch (e) {
		out.listProducts = { error: (e as Error).message, ms: Date.now() - t };
	}
	t = Date.now();
	try {
		out.productsWithIdeas = { n: (await productsWithIdeas()).length, ms: Date.now() - t };
	} catch (e) {
		out.productsWithIdeas = { error: (e as Error).message, ms: Date.now() - t };
	}
	return json(out);
};
