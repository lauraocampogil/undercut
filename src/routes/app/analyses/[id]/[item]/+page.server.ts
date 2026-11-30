import { baseline } from '#lib/server/watch.ts';
import { shareBefore } from '#lib/server/impact.ts';
import { error, fail } from '@sveltejs/kit';
import { getAnalysis, saveAnalysis, type FixStatus } from '#lib/server/reviewdb.ts';
import { makeHow, makeInsight, ideasError } from '#lib/server/opportunities.ts';
import { claimProduct } from '#lib/server/public.ts';
import { howKey, insightKey, itemView, reviewIds } from '#lib/server/item.ts';
import { translateReviews } from '#lib/server/translate.ts';
import { langOf } from '#lib/app-i18n.ts';

// One thing users want: the numbers, what it means, what to do, and the reviews that prove it.
export const load = async ({ params, cookies }) => {
	const a = getAnalysis(params.id);
	if (!a) error(404, 'Report not found');
	const v = await itemView(a, params.item, () => saveAnalysis(a), langOf(cookies));
	if (!v) error(404, 'Not found in this report');
	return { ...v, id: a.id, intent: a.intent ?? null, back: `/app/analyses/${a.id}` };
};

export const actions = {
	how: async ({ params, cookies, locals, request }) => {
		const a = getAnalysis(params.id);
		if (!a) error(404);
		const lang = langOf(cookies);
		const key = howKey(params.item, lang);
		if (a.how?.[key]) return { ok: true };
		const rival = String((await request.formData()).get('rival') ?? '');
		const h = await makeHow(a, params.item, rival, lang);
		if (!h) return fail(400, { howError: ideasError() || 'Could not analyse it right now.' });
		a.how = { ...(a.how ?? {}), [key]: h };
		await translateReviews(a, h.proof, lang, () => {});
		saveAnalysis(a);
		return { ok: true };
	},
	translate: async ({ params, cookies, locals }) => {
		const a = getAnalysis(params.id);
		if (!a) error(404);
		const ok = await translateReviews(a, reviewIds(a, params.item, langOf(cookies)), langOf(cookies), () => saveAnalysis(a));
		return ok ? { ok: true } : fail(400, { translateError: true });
	},
	insight: async ({ params, cookies }) => {
		const a = getAnalysis(params.id);
		if (!a) error(404);
		const lang = langOf(cookies);
		const key = insightKey(params.item, lang);
		if (a.insights?.[key]) return { ok: true };
		const ins = await makeInsight(a, params.item, lang);
		if (!ins) return fail(400, { insightError: ideasError() || 'Could not analyse it right now.' });
		a.insights = { ...(a.insights ?? {}), [key]: ins };
		saveAnalysis(a);
		return { ok: true };
	},
	// "I did it": mark an idea as done (or undo). The product is followed, so new reviews show whether it worked.
	done: async ({ params, request }) => {
		const a = getAnalysis(params.id);
		if (!a) error(404);
		if (!a.themes.some((t) => t.id === params.item)) error(404);
		const f = await request.formData();
		const undo = f.get('undo') === '1';
		const at = String(f.get('at') ?? '');
		const day = /^\d{4}-\d{2}-\d{2}$/.test(at) && at <= new Date().toISOString().slice(0, 10) ? at : new Date().toISOString().slice(0, 10);
		const fixes = { ...(a.main.fixes ?? {}) };
		if (undo) delete fixes[params.item];
		else fixes[params.item] = { status: 'fixed', at: day, base: shareBefore(a.main, params.item, day) };
		a.main.fixes = fixes;
		if (!undo && !a.watch) a.watch = { since: new Date().toISOString(), counts: baseline(a) };
		saveAnalysis(a);
		return { doneSaved: true };
	}
};

