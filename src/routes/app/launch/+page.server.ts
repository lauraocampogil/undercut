import { fail } from '@sveltejs/kit';
import { cardsOf } from '#lib/server/public.ts';
import { launchOf } from '#lib/server/launches.ts';
import { myApp, myPlan, setMyAppFromSlug, makePlan, clearMyApp, isReading } from '#lib/server/my-app.ts';
import { myVerified } from '#lib/server/add-product.ts';
import { resolveProduct } from '#lib/server/reviewdb.ts';
import { productSlug } from '#lib/server/public.ts';
import { myWeek, makeWeek, updateTask, weekId, pastWeeks } from '#lib/server/my-week.ts';
import { failedAttempt, tooManyAttempts } from '#lib/server/auth.ts';
import { langOf } from '#lib/app-i18n.ts';

const wsOf = (locals: App.Locals) => ((locals as any).ws as string | undefined) ?? 'local';

// "My marketing" is only for an app you really work on: one you verified (a code to an email on its domain, or a tag
// on its website), the same proof as for telling its story. Another app (Gymshark…) is never treated as yours.
export const load = async () => {
	const verified = myVerified();
	const saved = myApp();
	const me = saved && verified.some((v) => v.slug === saved.slug) ? saved : null;
	const plan = myPlan();
	const ready = me ? (await cardsOf([me.slug]).catch(() => [])).length > 0 : false;
	const week = myWeek();
	const launched = me ? await launchOf(me.slug, null).catch(() => null) : null;
	return { launched, week: me ? week : null, weekNow: weekId(), past: me ? pastWeeks().slice(0, 4) : [], me, plan: me ? plan : null, ready, reading: me ? isReading(me.slug) : false, verified, unverified: saved && !me ? { name: saved.name, icon: saved.icon, slug: saved.slug } : null };
};

export const actions = {
	setApp: async ({ request, locals, getClientAddress }) => {
		const key = `myapp|${getClientAddress()}|${wsOf(locals)}`;
		if (tooManyAttempts(key)) return fail(429, { appError: 'notFound' });
		failedAttempt(key);
		const input = String((await request.formData()).get('url') ?? '').trim().slice(0, 300);
		if (!input) return fail(400, { appError: 'notFound' });
		const app = await resolveProduct(input).catch(() => null);
		if (!app) return fail(400, { appError: 'notFound', input });
		const slug = productSlug(app);
		// verified by this account: it's yours. Otherwise: prove it first (the story page does the check)
		if (!myVerified().some((v) => v.slug === slug)) return fail(403, { verify: { slug, name: app.name, icon: app.icon }, input });
		if (!(await setMyAppFromSlug(slug))) return fail(400, { appError: 'notFound', input });
		return { appSet: true };
	},
	pick: async ({ request }) => {
		const slug = String((await request.formData()).get('slug') ?? '');
		if (!myVerified().some((v) => v.slug === slug)) return fail(403, { appError: 'notFound' });
		if (!(await setMyAppFromSlug(slug))) return fail(400, { appError: 'notFound' });
		return { appSet: true };
	},
	plan: async ({ cookies }) => {
		const p = await makePlan(langOf(cookies)).catch(() => null);
		if (!p) return fail(500, { planError: true });
		return { planned: true };
	},
	week: async ({ cookies }) => {
		const w = await makeWeek(langOf(cookies)).catch((e) => (console.warn('[my week]', (e as Error).message), null));
		if (!w) return fail(500, { weekError: true });
		return { weekMade: true };
	},
	task: async ({ request }) => {
		const f = await request.formData();
		updateTask(String(f.get('id') ?? ''), f.get('done') === 'on' || f.get('done') === 'true', String(f.get('result') ?? ''));
		return { taskSaved: true };
	},
	clearApp: async () => {
		clearMyApp();
		return { cleared: true };
	},

};
