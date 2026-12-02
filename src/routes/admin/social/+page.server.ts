import { error, fail } from '@sveltejs/kit';
import { isOwnerAdmin } from '#lib/server/access.ts';
import { breakdownPost, channels, ideaPost, marketPost, publish, socialReady, type Post } from '#lib/server/social.ts';
import { readMeta } from '#lib/server/public.ts';

// Social media: what Undercut publishes on its own through Postiz (Instagram, TikTok, X), a preview of each post,
// and a button to publish one now.
const MAKERS = { breakdown: breakdownPost, idea: ideaPost, market: marketPost } as const;
type Kind = keyof typeof MAKERS;

export const load = async ({ locals }) => {
	if (!isOwnerAdmin(locals)) error(403, 'Only the Undercut team can open this page.');
	const ready = socialReady();
	const chans = ready ? await channels().catch((e: Error) => e.message) : [];
	const posts: Record<string, Post | null> = {};
	for (const k of Object.keys(MAKERS) as Kind[]) posts[k] = await MAKERS[k]().catch(() => null);
	const last: Record<string, { done: string; error: { at: string; error: string } | null }> = {};
	for (const k of Object.keys(MAKERS)) last[k] = { done: await readMeta<string>(`social-${k}`, '').catch(() => ''), error: await readMeta<{ at: string; error: string } | null>(`social-${k}-error`, null).catch(() => null) };
	return { ready, channels: chans, posts, last };
};

export const actions = {
	publish: async ({ request, locals }) => {
		if (!isOwnerAdmin(locals)) error(403);
		if (!socialReady()) return fail(400, { error: 'Postiz no está conectado.' });
		const kind = String((await request.formData()).get('kind')) as Kind;
		const post = await MAKERS[kind]?.().catch(() => null);
		if (!post) return fail(400, { error: 'No hay contenido para este post ahora.' });
		try {
			const r = await publish(post);
			return { ok: kind, sent: r.channels };
		} catch (e) {
			return fail(500, { error: (e as Error).message });
		}
	}
};
