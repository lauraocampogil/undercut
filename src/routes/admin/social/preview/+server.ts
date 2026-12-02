// Local copy only: one slide as a page (/admin/social/preview?kind=idea&i=0), to check the design while building.
import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
import { breakdownPost, ideaPost, marketPost, nichePost, risingPost } from '#lib/server/social.ts';
import { brussels } from '#lib/server/marketing.ts';

export const GET = async ({ url }: { url: URL }) => {
	if (!dev) error(404);
	const makers: Record<string, typeof ideaPost> = { breakdown: () => breakdownPost(), idea: ideaPost, market: marketPost, rising: () => risingPost(brussels().day), niche: () => nichePost(brussels().day) };
	const make = makers[url.searchParams.get('kind') ?? 'idea'];
	const post = await make?.();
	if (!post) error(404, 'No content now');
	const i = Number(url.searchParams.get('i') ?? 0);
	return new Response(post.slides[i] ?? post.slides[0], { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
