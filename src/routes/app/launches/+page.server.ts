import { fail } from '@sveltejs/kit';
import { launches, vote, commentsOf } from '#lib/server/launches.ts';
import { cardsOf } from '#lib/server/public.ts';
import { myVerified } from '#lib/server/add-product.ts';
import { fullAccess } from '#lib/server/access.ts';
import { failedAttempt, tooManyAttempts } from '#lib/server/auth.ts';
import { langOf } from '#lib/app-i18n.ts';

const wsOf = (locals: App.Locals) => ((locals as any).ws as string | undefined) ?? 'local';

// Launches inside the app: this week's ranking, the next launches, your own launch with its kit.
// Everyone with an account sees it and can launch; members vote and comment.
export const load = async ({ locals, cookies, url }) => {
	const lang = langOf(cookies);
	const ws = wsOf(locals);
	const { week, upcoming, earlier } = await launches(ws, lang);
	const mine = myVerified().map((m) => m.slug);
	const own = [...week, ...upcoming, ...earlier].filter((r) => mine.includes(r.slug) || r.ws === ws);
	const latest = await Promise.all(own.map(async (r) => ({ slug: r.slug, comments: (await commentsOf(r.slug)).slice(-3).reverse().map((c) => ({ name: c.name, text: c.text.slice(0, 200), at: c.at })) })));
	// a free account's launch: its case study is live, without a place in the ranking (that's for members)
	const told = new Map((await cardsOf(mine).catch(() => [])).filter((c) => c.story).map((c) => [c.slug, c]));
	const ownFree = myVerified()
		.filter((m) => told.has(m.slug) && !own.some((o) => o.slug === m.slug))
		.map((m) => ({ slug: m.slug, name: m.name, icon: m.icon }));
	return { week, upcoming, earlier: earlier.slice(0, 30), own, ownFree, latest, member: fullAccess(locals), launched: url.searchParams.get('launched'), site: url.origin.includes('localhost') ? url.origin : 'https://getundercut.app', verifiedNoStory: myVerified().filter((m) => !told.has(m.slug)) };
};

export const actions = {
	vote: async ({ request, locals, getClientAddress }) => {
		if (!fullAccess(locals)) return fail(403, { members: true });
		const key = `vote|${getClientAddress()}`;
		if (tooManyAttempts(key)) return fail(429, {});
		failedAttempt(key); // a few dozen votes per 15 minutes at most
		const slug = String((await request.formData()).get('slug') ?? '').slice(0, 120);
		const n = await vote(slug, wsOf(locals));
		if (n == null) return fail(404, {});
		return { slug, votes: n };
	}
};
