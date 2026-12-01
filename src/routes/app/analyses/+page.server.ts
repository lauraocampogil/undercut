import { wants } from '#lib/server/report.ts';
import { readData, writeData } from '#lib/server/store.ts';
import { fail, isRedirect, redirect } from '@sveltejs/kit';
import { analyze, listAnalyses, saveAnalysis, count, resolveProduct, resolveMarketApps, slugify, getAnalysis, removeAnalysis, type Analysis } from '#lib/server/reviewdb.ts';
import { ideaIfReady } from '#lib/server/idea-of-day.ts';
import { getProduct, listProducts, indexAnalysis, productSlug, saveIdeas, unclaimProduct, gapIdeaOf } from '#lib/server/public.ts';
import { makeIdeas } from '#lib/server/opportunities.ts';
import { fullAccess } from '#lib/server/access.ts';
import { PRICE } from '#lib/pricing.ts';
import { baseline } from '#lib/server/watch.ts';
import { appT, langOf } from '#lib/app-i18n.ts';
import { localize } from '#lib/server/translate.ts';
import { within } from '#lib/server/within.ts';
import { ownerOf, startJob } from '#lib/server/scan-jobs.ts';
import { switches } from '#lib/server/impact.ts';
import { moneyOf } from '#lib/server/money.ts';
import { translateLabels } from '#lib/server/translate.ts';
import { redditAsksOf, isSearchingReddit } from '#lib/server/reddit-asks.ts';

const WEEK = 30 * 864e5; // a database copy up to a month old is reused: no AI cost
const today = () => new Date().toISOString().slice(0, 10);
// Free plan: every analysis of the day counts (copies from the database too). Full plan: only new ones (they cost AI).
// Counted from a log, so deleting an analysis does not give the credit back.
type Use = { at: string; cached: boolean };
const usesToday = () => readData<Use[]>('analysis-log.json', []).filter((u) => u.at.slice(0, 10) === today());
const usedToday = (all: Analysis[], full: boolean) => {
	const log = usesToday();
	const fromLog = log.filter((u) => !full || !u.cached).length;
	const fromList = all.filter((a) => a.createdAt.slice(0, 10) === today() && (!full || !a.cached)).length; // analyses made before the log existed
	return Math.max(fromLog, fromList);
};
const logUse = (cached: boolean) => writeData('analysis-log.json', [...usesToday(), { at: new Date().toISOString(), cached: Boolean(cached) }]);

export const load = async ({ url, locals, cookies }) => {
	const all = listAnalyses();
	const full = fullAccess(locals);
	const limit = full ? PRICE.paidAnalyses : PRICE.freeAnalyses;
	const lang = langOf(cookies);
	// "your previous searches": the markets you explored (one product's own page lives in its case study)
	const mine = all.filter((a) => a.intent === 'idea').sort((x, y) => y.createdAt.localeCompare(x.createdAt)).slice(0, 6);
	// the asks in your language; if a translation is slow the page doesn't wait (English this time, translated next time)
	const ws = await Promise.all(mine.map((a) => within(localize(wants(a), a, lang, () => saveAnalysis(a)), 500, wants(a))));
	const cards = mine.map((a, k) => {
		const apps = [a.main, ...a.competitors];
		return {
			id: a.id,
			slug: productSlug(a.main.app),
			name: a.main.app.name,
			icon: a.main.app.icon,
			market: a.market || a.main.app.name,
			gaps: a.themes.filter((t) => t.type === 'complaint').filter((t) => {
				const c = apps.map((x) => count(x, t.id));
				return c.filter((n) => n >= 2).length >= 3 && c.reduce((s, n) => s + n, 0) >= 10;
			}).length,
			rivals: a.competitors.map((c) => ({ name: c.app.name, icon: c.app.icon })),
			top: ws[k].list.filter((i) => i.kind !== 'reliability').slice(0, 1).map((i) => ({ label: i.label }))
		};
	});
	return {
		idea: await within(ideaIfReady(), 800, null),
		cards,
		hello: { name: (locals.user?.name ?? '').split(' ')[0], date: new Date().toLocaleDateString(appT(lang).locale, { weekday: 'long', day: 'numeric', month: 'long' }) },
		prefill: url.searchParams.get('url') ?? '',
		left: Math.max(0, limit - usedToday(all, full)),
		full,
		limit
	};
};

export const actions = {
	remove: async ({ request, locals }) => {
		const id = String((await request.formData()).get('id') ?? '');
		const a = getAnalysis(id);
		if (!a) return fail(404, { error: 'Analysis not found.', input: '' });
		if (a.claimed) await unclaimProduct(a, locals.ws ?? null).catch(() => null);
		removeAnalysis(id);
		return { removed: true };
	},
	analyze: async ({ request, locals, cookies }) => {
		const fd = await request.formData();
		const input = String(fd.get('url') ?? '').trim();
		const follow = fd.get('follow') === '1'; // from a database product: add it and follow it every month
		const idea = fd.get('mode') === 'idea'; // no product yet: a kind of app, to explore its market
		if (!input) return fail(400, { error: 'Paste a URL first.', input });
		let id: string;
		try {
			const market = idea ? await resolveMarketApps(input) : null;
			const app = idea ? (market?.[0] ?? null) : await resolveProduct(input);
			const hint = market && market.length >= 2 ? market.slice(1) : undefined; // the same niche, not the leader's general competitors
			if (!app) return fail(400, { error: idea ? 'We could not find apps for this idea. Try other words, like "habit tracker" or "recipe app".' : 'We could not find this product. Try its website, its App Store link or its Google Play link.', input, mode: idea ? 'idea' : '' });
			const full = fullAccess(locals);
			const mine = listAnalyses();
			// already analysed by this account: open it instead of spending a new one
			const same = mine.find((x) => productSlug(x.main.app) === productSlug(app));
			if (same) {
				if (idea && !same.intent) {
					same.intent = 'idea';
					same.market = input;
					saveAnalysis(same);
				}
				if (follow && !same.watch) {
					same.watch = { since: new Date().toISOString(), counts: baseline(same) };
					saveAnalysis(same);
				}
				redirect(303, `/app/analyses/${same.id}`);
			}
			const limit = full ? PRICE.paidAnalyses : PRICE.freeAnalyses;
			if (usedToday(mine, full) >= limit)
				return fail(429, { error: full ? `You used your ${limit} analyses for today. They come back tomorrow.` : `You used your ${limit} free analyses for today. Unlock the database for ${PRICE.full} to open every product and run ${PRICE.paidAnalyses} analyses a day.`, input, limited: !full });
			// already in the database and less than a week old: copy it (instant, no AI cost)
			const known = await getProduct(productSlug(app)).catch(() => null);
			if (known && !known.analysis.themeNote && known.analysis.themes.some((t) => t.kind) && known.analysis.main.reviews.length >= 400 && Date.now() - Date.parse(known.updatedAt) < WEEK) {
				const now = new Date().toISOString();
				const a: Analysis = { ...structuredClone(known.analysis), id: `${slugify(app.name)}-${Date.now().toString(36)}`, input, createdAt: now, claimed: undefined, published: undefined, cached: true };
				a.main.fixes = undefined;
				a.ideas = known.ideas;
				a.ideasAt = known.ideasAt;
				if (idea) Object.assign(a, { intent: 'idea', market: input });
				if (follow) a.watch = { since: new Date().toISOString(), counts: baseline(a) };
				saveAnalysis(a);
				logUse(true);
				id = a.id;
			} else {
				// a new analysis takes about a minute: it runs in the background and the scan screen shows each step
				const job = startJob(ownerOf(locals), ((locals as any).ws as string | undefined) ?? null, async (emit) => {
					const a = await analyze(input, app, hint, emit); // competitors are chosen again (the old ones in the database could be wrong)
					if (idea) Object.assign(a, { intent: 'idea', market: input });
					await indexAnalysis(a).catch((e) => console.warn('[undercut] database', e));
					// translate the asks now (saved with the analysis), so the result opens in the dashboard language at once
					const w = await localize(wants(a), a, langOf(cookies), () => {}).catch(() => wants(a));
					emit({ stage: 'themes', labels: w.list.filter((i) => i.kind !== 'reliability').slice(0, 6).map((i) => ({ label: i.label, kind: i.kind, n: i.n })) });
					if (follow) a.watch = { since: new Date().toISOString(), counts: baseline(a) };
					saveAnalysis(a);
					logUse(false); // counted only when it worked
					// the rest of the page is made now, during the scan screen: the gap, the money, the translations and the
					// forum asks. So the result opens complete and nobody waits a second time (at most 60 s more).
					const lang = langOf(cookies);
					const apps = [a.main, ...a.competitors].map((x) => x.app);
					const sw = switches(a);
					const quotes = [...sw.lost, ...sw.won].flatMap((x) => x.quotes).map((q) => q.text);
					const forums = idea && input ? (async () => {
						await redditAsksOf(input).catch(() => null);
						for (let i = 0; i < 55 && isSearchingReddit(input); i++) await new Promise((r) => setTimeout(r, 1000));
					})() : Promise.resolve();
					await within(Promise.all([gapIdeaOf(productSlug(a.main.app)), moneyOf(apps), lang !== 'en' && quotes.length ? translateLabels(quotes, lang) : null, forums]).catch(() => null), 60000, null);
					return a.id;
				});
				return { job, input, mode: idea ? 'idea' : '' };
			}
		} catch (e) {
			if (isRedirect(e)) throw e;
			return fail(400, { error: (e as Error).message, input });
		}
		redirect(303, `/app/analyses/${id}`);
	}
};

