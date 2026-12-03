import { error } from '@sveltejs/kit';
import { article } from '#lib/server/blog.ts';
import type { BLang } from '#lib/blog-i18n.ts';

// One breakdown as an article: how the app makes money, grows and markets itself, what its users hate, how to copy it.
export const load = async ({ params, locals, setHeaders }) => {
	const lang = (params.lang ?? 'en') as BLang;
	const a = await article(params.slug, lang);
	if (!a) error(404, 'This article does not exist.');
	setHeaders({ 'cache-control': 'public, max-age=1800' });
	return { lang, signedIn: Boolean(locals.user), a };
};
