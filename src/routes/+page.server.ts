import { librarySlugs, listProducts, lockRows, dbProblem } from '#lib/server/public.ts';
import { seedState } from '#lib/server/seed.ts';
import { getAccount } from '#lib/server/store.ts';
import { fullAccess, isOwnerAdmin } from '#lib/server/access.ts';
import * as env from '$app/env/private';
import { pickLang } from '#lib/site-i18n.ts';
import { seatsLeft } from '#lib/server/beta-invite.ts';
import { board } from '#lib/server/ranking.ts';
import { topOfWeek } from '#lib/server/launches.ts';

// Public home: what Undercut is + the top 100 (first 10 open, the rest blurred unless paid).
export const load = async ({ locals, url, cookies, request }) => {
	const lang = pickLang(url, cookies.get('lang'), request.headers.get('accept-language'));
	if (url.searchParams.get('lang')) cookies.set('lang', lang, { path: '/', maxAge: 365 * 864e2, httpOnly: false, sameSite: 'lax' });
	const lib = await librarySlugs().catch(() => new Set<string>());
	const all = (await listProducts().catch(() => [])).filter((r) => lib.has(r.slug));
	const full = fullAccess(locals);
	// real activity only: products analysed in the last 24 h (hidden when there are none)
	const recent = all
		.filter((r) => r.app.icon && Date.now() - Date.parse(r.updatedAt) < 864e5)
		.sort((x, y) => y.updatedAt.localeCompare(x.updatedAt))
		.slice(0, 10)
		.map((r) => ({ slug: r.slug, name: r.app.name, icon: r.app.icon, at: r.updatedAt }));
	const waitlist = env.WAITLIST === 'on';
	const { doors } = await import('#lib/server/doors.ts');
	const { seatsLeft: lifetimeSeats, lifetimeReady } = await import('#lib/server/lifetime.ts');
	const [d, b, seats, launches, lifetimeLeft] = await Promise.all([doors().catch(() => null), board().catch(() => null), waitlist ? seatsLeft().catch(() => null) : null, topOfWeek(lang).catch(() => []), lifetimeReady() ? lifetimeSeats().catch(() => 0) : 0]);
	return {
		lang,
		launches,
		lifetimeLeft,
		board: b ? { total: all.length, hasMoves: b.hasMoves, loved: b.loved.slice(0, 20), complained: b.complained.slice(0, 20) } : null,
		recent,
		seats,
		waitlist,
		doors: d ? { open: d.open, left: Math.max(0, d.seats - d.given), seats: d.seats, closesAt: d.closesAt, next: d.next } : null,
		hasWorkspace: Boolean(getAccount().email),
		signedIn: Boolean(locals.user),
		full,
		rows: lockRows(all, full).filter((r) => !r.locked).slice(0, full ? 100 : 20),
		count: all.length,
		reviews: all.reduce((s, r) => s + r.stats.reviews, 0),
		admin: isOwnerAdmin(locals) ? { seed: seedState(), dbProblem, key: Boolean(env.ANTHROPIC_API_KEY), seedOff: env.SEED === 'off' } : null
	};
};
