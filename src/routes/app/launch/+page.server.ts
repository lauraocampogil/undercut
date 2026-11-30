import { fail } from '@sveltejs/kit';
import { cardsOf } from '#lib/server/public.ts';
import { launchOf } from '#lib/server/launches.ts';
import { myApp, myPlan, setMyApp, makePlan, clearMyApp, isReading } from '#lib/server/my-app.ts';
import { myWeek, makeWeek, updateTask, weekId, pastWeeks } from '#lib/server/my-week.ts';
import { failedAttempt, tooManyAttempts } from '#lib/server/auth.ts';
import { langOf } from '#lib/app-i18n.ts';

const wsOf = (locals: App.Locals) => ((locals as any).ws as string | undefined) ?? 'local';

export const load = async () => {
	const me = myApp();
	const plan = myPlan();
	const ready = me ? (await cardsOf([me.slug]).catch(() => [])).length > 0 : false;
	const week = myWeek();
	const launched = me ? await launchOf(me.slug, null).catch(() => null) : null;
	return { launched, week, weekNow: weekId(), past: pastWeeks().slice(0, 4), me, plan, ready, reading: me ? isReading(me.slug) : false };
};

export const actions = {
	setApp: async ({ request, locals, getClientAddress }) => {
		const key = `myapp|${getClientAddress()}|${wsOf(locals)}`;
		if (tooManyAttempts(key)) return fail(429, { appError: 'notFound' });
		failedAttempt(key);
		const input = String((await request.formData()).get('url') ?? '').trim().slice(0, 300);
		if (!input) return fail(400, { appError: 'notFound' });
		const me = await setMyApp(input);
		if (!me) return fail(400, { appError: 'notFound', input });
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
