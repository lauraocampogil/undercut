import { episodes } from '#lib/server/episodes.ts';
import { listProducts } from '#lib/server/public.ts';
import { langOf } from '#lib/app-i18n.ts';

// The cover of Undercut: this week's breakdown, then the earlier ones.
export const load = async ({ cookies }) => {
	const lang = langOf(cookies);
	const [eps, rows] = await Promise.all([episodes(lang).catch(() => []), listProducts().catch(() => [])]);
	return { eps, total: rows.length };
};
