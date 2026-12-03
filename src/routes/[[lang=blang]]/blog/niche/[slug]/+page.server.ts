import { error } from '@sveltejs/kit';
import { niche } from '#lib/server/blog.ts';
import type { BLang } from '#lib/blog-i18n.ts';

// One App Store niche: how much its apps make (estimates), who leads, and whether the leader can be beaten. Updated daily.
export const load = async ({ params, locals, setHeaders }) => {
	const lang = (params.lang ?? 'en') as BLang;
	const n = await niche(params.slug, lang);
	if (!n) error(404, 'This niche is not in the Top Grossing charts right now.');
	setHeaders({ 'cache-control': 'public, max-age=3600' });
	return { lang, signedIn: Boolean(locals.user), n };
};
