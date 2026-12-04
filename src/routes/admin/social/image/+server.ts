// One slide as a JPEG (/admin/social/image?kind=idea&i=0): to post on X by hand (the X API no longer works with Postiz for new apps).
import { error } from '@sveltejs/kit';
import { isOwnerAdmin } from '#lib/server/access.ts';
import { breakdownPost, ideaPost, marketPost, nichePost, risingPost, render, tipPost } from '#lib/server/social.ts';
import { brussels } from '#lib/server/marketing.ts';

const MAKERS: Record<string, typeof ideaPost> = { breakdown: () => breakdownPost(), idea: ideaPost, market: marketPost, rising: () => risingPost(brussels().day), niche: () => nichePost(brussels().day), tip: () => tipPost(brussels().day) };

export const GET = async ({ url, locals }: { url: URL; locals: App.Locals }) => {
	if (!isOwnerAdmin(locals)) error(403);
	const kind = url.searchParams.get('kind') ?? 'idea';
	const post = await MAKERS[kind]?.();
	if (!post) error(404, 'No content now');
	const i = Math.max(0, Math.min(post.slides.length - 1, Number(url.searchParams.get('i') ?? 0)));
	const [jpg] = await render([post.slides[i]]);
	return new Response(new Uint8Array(jpg), { headers: { 'content-type': 'image/jpeg', 'content-disposition': `attachment; filename="undercut-${post.key}-${i + 1}.jpg"`, 'cache-control': 'private, max-age=600' } });
};
