import { error } from '@sveltejs/kit';
import { week } from '#lib/server/blog.ts';
import type { BLang } from '#lib/blog-i18n.ts';

// One week of the US App Store (Top Grossing), saved that Monday: it never changes afterwards.
export const load = async ({ params, locals, setHeaders }) => {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(params.day)) error(404, 'Not found');
	const w = await week(params.day);
	if (!w) error(404, 'No report for this week.');
	setHeaders({ 'cache-control': 'public, max-age=86400' });
	return { lang: (params.lang ?? 'en') as BLang, signedIn: Boolean(locals.user), w };
};
