import { error, fail } from '@sveltejs/kit';
import { isOwnerAdmin } from '#lib/server/access.ts';
import { breakdownPost, channels, forX, ideaPost, marketPost, nichePost, publish, publishPromo, risingPost, socialReady, tipPost, type Post } from '#lib/server/social.ts';
import { brussels } from '#lib/server/marketing.ts';
import { readMeta } from '#lib/server/public.ts';

// Social media, day by day: what goes out today at 9:00, 12:00 and 18:00 (Instagram + TikTok drafts), the one post
// Laura publishes by hand on X, and what the next days will bring. Same rules as runSocial() in social.ts.
const today = () => brussels().day;
const MAKERS = { rising: () => risingPost(today()), niche: () => nichePost(today()), tip: () => tipPost(today()), idea: ideaPost, breakdown: () => breakdownPost(), market: marketPost } as const;
type Kind = keyof typeof MAKERS;

const NAME: Record<Kind, string> = { rising: 'App que sube', niche: 'Nicho que puedes atacar', market: 'El mercado de la semana', tip: 'Tips para founders', idea: 'Idea de app del día', breakdown: 'Breakdown nuevo' };
/** The 9:00 post of a day (Mondays: the market; odd days: an app climbing; even days: a niche). */
const morning = (day: string, weekday: number): Kind => (weekday === 1 ? 'market' : Number(day.slice(-2)) % 2 === 1 ? 'rising' : 'niche');
const SLOTS = [
	{ hour: 9, meta: 'social-am' },
	{ hour: 12, meta: 'social-idea' },
	{ hour: 18, meta: 'social-pm' }
] as const;

export const load = async ({ locals }) => {
	if (!isOwnerAdmin(locals)) error(403, 'Only the Undercut team can open this page.');
	const ready = socialReady();
	const chans = ready ? await channels().catch((e: Error) => e.message) : [];
	const b = brussels();

	// today: the 3 posts in order, each with its status and its preview
	const slots = [];
	for (const s of SLOTS) {
		// 18:00: the new breakdown when one came out in the last 3 days, otherwise the idea of the day
		const { allEpisodes } = await import('#lib/server/episodes.ts');
		const lastEp = (await allEpisodes()).at(-1);
		const freshBd = Boolean(lastEp && Date.now() - Date.parse(lastEp.at) <= 3 * 864e5);
		const kind: Kind = s.hour === 9 ? morning(b.day, b.weekday) : s.hour === 12 ? 'tip' : freshBd ? 'breakdown' : 'idea';
		const done = (await readMeta<string>(s.meta, '').catch(() => '')) === b.day;
		const err = await readMeta<{ at: string; error: string } | null>(`${s.meta}-error`, null).catch(() => null);
		const failed = done && err && brussels(new Date(err.at)).day === b.day ? err.error : null;
		const p = await MAKERS[kind]().catch(() => null);
		slots.push({ hour: s.hour, kind, name: NAME[kind], status: failed ? 'error' : done ? 'sent' : b.hour >= s.hour ? (p ? 'late' : 'none') : 'waiting', error: failed, post: p ? { ...p, x: forX(p) } : null });
	}

	// the next 6 days: only what each slot will be (the content is made that morning, from that day's data)
	const next = [];
	for (let i = 1; i <= 6; i++) {
		const d = brussels(new Date(Date.now() + i * 864e5));
		next.push({ day: d.day, weekday: d.weekday, posts: [`9:00 · ${NAME[morning(d.day, d.weekday)]}`, `12:00 · ${NAME.tip}`, `18:00 · breakdown nuevo (cada 3 días) o idea del día`] });
	}
	const promoSent = await readMeta<string>('social-promo-sent', '').catch(() => '');
	const { todaysLeads, emailsWaiting } = await import('#lib/server/outreach.ts');
	const leads = await todaysLeads();
	const outreach = { emails: await emailsWaiting(), sent: 0, byHand: leads.filter((l) => l.where !== 'Email').length };
	return { ready, channels: chans, day: b.day, weekday: b.weekday, hour: b.hour, slots, next, promoSent, outreach };
};

export const actions = {
	// the button of the day: today's outreach emails go out (X messages stay by hand, in Notion)
	today: async ({ locals }) => {
		if (!isOwnerAdmin(locals)) error(403);
		const { sendOutreachEmails } = await import('#lib/server/outreach.ts');
		const r = await sendOutreachEmails();
		return { ok: 'today', sentEmails: r.sent, sent: [] };
	},
	// the promo video, once, on Instagram + TikTok (draft) + YouTube (Short)
	promo: async ({ locals }) => {
		if (!isOwnerAdmin(locals)) error(403);
		if (!socialReady()) return fail(400, { error: 'Postiz no está conectado.' });
		try {
			const r = await publishPromo();
			return { ok: 'promo', sent: r.channels };
		} catch (e) {
			return fail(500, { error: (e as Error).message });
		}
	},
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
