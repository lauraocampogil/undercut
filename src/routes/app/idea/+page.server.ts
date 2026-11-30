import { ideaIfReady, pastIdeas } from '#lib/server/idea-of-day.ts';
import { fullAccess } from '#lib/server/access.ts';
import { cardsOf, listProducts } from '#lib/server/public.ts';
import { within } from '#lib/server/within.ts';
import { redditAsksOf, isSearchingReddit } from '#lib/server/reddit-asks.ts';
import { moneyOf } from '#lib/server/money.ts';

// The idea of the day, inside the app (every account). The past ones: the paid plan.
export const load = async ({ locals }) => {
	const [idea, pastAll] = await Promise.all([ideaIfReady(), pastIdeas().catch(() => [])]);
	const past = pastAll.filter((x) => x.date !== idea?.date).slice(0, 60);
	// is there money in this market: how the apps the idea comes from charge (store facts only)
	const apps = idea ? (await cardsOf(idea.apps.map((a) => a.slug)).catch(() => [])).map((r) => r.app) : [];
	const money = apps.length ? await within(moneyOf(apps), 900, null) : null;
	// what people ask for on Reddit about this idea (searched once, in the background)
	const topic = idea?.copy.en.title ?? '';
	const reddit = topic ? await redditAsksOf(topic).catch(() => null) : null;
	const pages = (await listProducts().catch(() => [])).map((r) => r.slug);
	return { pages, idea, past, money, reddit, redditSearching: Boolean(topic) && !reddit && isSearchingReddit(topic), full: fullAccess(locals) };
};
