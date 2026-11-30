import { getAccount } from '#lib/server/store.ts';
import { early, join, placeOf } from '#lib/server/waitlist.ts';
import { doors } from '#lib/server/doors.ts';
import { langOf } from '#lib/app-i18n.ts';

// What members get, and the next round of doors. A free account joins the line in one click.
export const load = async ({ locals }) => {
	const email = locals.user?.email ?? '';
	const [d, place] = await Promise.all([doors().catch(() => null), email ? placeOf(email).catch(() => null) : null]);
	return { doors: d ? { open: d.open, left: Math.max(0, d.seats - d.given), closesAt: d.closesAt, next: d.next } : null, place, total: (await early().catch(() => [])).length };
};

export const actions = {
	join: async ({ locals, cookies }) => {
		const acc = getAccount();
		const email = locals.user?.email ?? acc.email;
		if (!email) return { joined: false };
		const blank = { role: 'founder', building: '', stage: '', type: '', today: [], todayOther: '', paid: '', pain: '', jobs: [], sources: ['launch'], feature: '', pay: '', price: '', other: '', ref: '' };
		const place = await join(email, acc.name || email.split('@')[0], { ...blank, lang: langOf(cookies) });
		return { joined: Boolean(place) };
	}
};
