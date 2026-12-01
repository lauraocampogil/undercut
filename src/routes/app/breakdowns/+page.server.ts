import { episodes } from '#lib/server/episodes.ts';
import { librarySlugs } from '#lib/server/public.ts';
import { langOf } from '#lib/app-i18n.ts';

// The cover of Undercut: this week's breakdown, then the earlier ones.
export const load = async ({ cookies }) => {
	const lang = langOf(cookies);
	const [eps, lib] = await Promise.all([episodes(lang).catch(() => []), librarySlugs().catch(() => new Set<string>())]);
	return { eps, total: lib.size };
};
