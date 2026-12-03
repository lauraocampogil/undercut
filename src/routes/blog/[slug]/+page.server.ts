import { error } from '@sveltejs/kit';
import { article } from '#lib/server/blog.ts';

// One breakdown as an article: how the app makes money, grows and markets itself, what its users hate, how to copy it.
export const load = async ({ params, locals, setHeaders }) => {
	const a = await article(params.slug);
	if (!a) error(404, 'This article does not exist.');
	setHeaders({ 'cache-control': 'public, max-age=1800' });
	return { signedIn: Boolean(locals.user), a };
};
