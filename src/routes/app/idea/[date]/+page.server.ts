import { error, redirect } from '@sveltejs/kit';
import { ideaOf } from '#lib/server/idea-of-day.ts';
import { fullAccess } from '#lib/server/access.ts';
import { langOf } from '#lib/app-i18n.ts';
import { cardsOf, listProducts } from '#lib/server/public.ts';
import { moneyOf } from '#lib/server/money.ts';
import { within } from '#lib/server/within.ts';
import { redditAsksOf, isSearchingReddit } from '#lib/server/reddit-asks.ts';

// A past idea: for the paid plan.
export const load = async ({ params, locals, cookies }) => {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(params.date)) error(404);
	if (params.date === new Date().toISOString().slice(0, 10)) redirect(307, '/app/idea');
	const idea = await ideaOf(params.date);
	if (!idea) error(404, 'No idea that day.');
	const open = fullAccess(locals);
	const lang = langOf(cookies) as 'en' | 'fr' | 'es';
	const c = idea.copy[lang] ?? idea.copy.en;
	const apps = open ? (await cardsOf(idea.apps.map((a) => a.slug)).catch(() => [])).map((r) => r.app) : [];
	const money = apps.length ? await within(moneyOf(apps), 900, null) : null;
	const reddit = open ? await redditAsksOf(idea.copy.en.title).catch(() => null) : null;
	const pages = (await listProducts().catch(() => [])).map((r) => r.slug);
	return { pages, reddit, redditSearching: open && !reddit && isSearchingReddit(idea.copy.en.title), money, open, date: idea.date, idea: open ? idea : null, teaser: { title: c.title, oneLiner: c.oneLiner, apps: idea.apps.map((a) => ({ name: a.name, icon: a.icon })) } };
};
