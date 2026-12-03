import { error, fail } from '@sveltejs/kit';
import { isOwnerAdmin } from '#lib/server/access.ts';
import { breakdownPost, channels, forX, ideaPost, marketPost, nichePost, publish, risingPost, socialReady, type Post } from '#lib/server/social.ts';
import { brussels } from '#lib/server/marketing.ts';
import { readMeta } from '#lib/server/public.ts';

// Social media: what Undercut publishes on its own through Postiz (Instagram, TikTok, X), a preview of each post,
// and a button to publish one now.
const today = () => brussels().day;
const MAKERS = { rising: () => risingPost(today()), niche: () => nichePost(today()), idea: ideaPost, breakdown: () => breakdownPost(), market: marketPost } as const;
type Kind = keyof typeof MAKERS;

export const load = async ({ locals }) => {
	if (!isOwnerAdmin(locals)) error(403, 'Only the Undercut team can open this page.');
	const ready = socialReady();
	const chans = ready ? await channels().catch((e: Error) => e.message) : [];
	const posts: Record<string, (Post & { x: ReturnType<typeof forX> }) | null> = {};
	for (const k of Object.keys(MAKERS) as Kind[]) {
		const p = await MAKERS[k]().catch(() => null);
		posts[k] = p ? { ...p, x: forX(p) } : null;
	}
	const last: Record<string, { done: string; error: { at: string; error: string } | null }> = {};
	const META: Record<string, string> = { rising: 'social-am', niche: 'social-am', market: 'social-am', idea: 'social-idea', breakdown: 'social-pm' };
	for (const k of Object.keys(MAKERS)) last[k] = { done: await readMeta<string>(META[k], '').catch(() => ''), error: await readMeta<{ at: string; error: string } | null>(`${META[k]}-error`, null).catch(() => null) };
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
