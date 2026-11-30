import { fail, redirect } from '@sveltejs/kit';
import { clearPending, find, findKnown, myVerified, readPending, sendCode, tagFor, verify } from '#lib/server/add-product.ts';
import { getProduct, setStory } from '#lib/server/public.ts';
import { writeStory } from '#lib/server/founder-story.ts';
import { launch, launchOf, today } from '#lib/server/launches.ts';
import { failedAttempt, tooManyAttempts } from '#lib/server/auth.ts';
import { langOf } from '#lib/app-i18n.ts';

const wsOf = (locals: App.Locals) => ((locals as any).ws as string | undefined) ?? 'local';

// "Tell the story of [app]": 2 steps (prove it's yours, tell how you built it), then back to its case study.
export const load = async ({ cookies, locals, url }) => {
	const want = url.searchParams.get('slug') ?? '';
	let p = readPending(cookies);
	const verified = myVerified();
	// from a case study: the app is already known, step 1 is done
	if (want && p?.slug !== want && !verified.some((m) => m.slug === want)) {
		if (await findKnown(cookies, want, url.protocol === 'https:')) p = readPending(cookies);
	}
	const mine = await Promise.all(
		verified.map(async (m) => {
			const row = await getProduct(m.slug).catch(() => null);
			const s = row?.story;
			return { ...m, story: s ? { revenue: s.revenue, started: s.started, firstUsers: s.firstUsers, growth: s.growth, stack: s.stack, advice: s.advice, name: s.name, link: s.link } : null };
		})
	);
	// the app this page is about: the one asked for, else the one being verified, else the first one to tell
	const focus = mine.find((m) => m.slug === want) ?? (p ? null : (mine.find((m) => !m.story) ?? null));
	const launched = focus ? await launchOf(focus.slug, null).catch(() => null) : null;
	return { today: today(), launched, want, focus, pending: p && !focus ? { ...p, tag: tagFor(wsOf(locals), p.slug) } : null, mine, site: url.origin.includes('localhost') ? url.origin : 'https://getundercut.app' };
};

export const actions = {
	find: async ({ request, cookies, locals, url, getClientAddress }) => {
		const key = `add|${getClientAddress()}|${wsOf(locals)}`;
		if (tooManyAttempts(key)) return fail(429, { error: 'notFound' });
		failedAttempt(key); // each new product is read with AI: a few per 15 minutes at most
		const input = String((await request.formData()).get('url') ?? '').trim().slice(0, 300);
		if (!input) return fail(400, { error: 'notFound' });
		const err = await find(cookies, input, url.protocol === 'https:');
		if (err) return fail(400, { error: err, input });
		return { found: true };
	},
	send: async ({ request, cookies, locals, url, getClientAddress }) => {
		const key = `addmail|${getClientAddress()}|${wsOf(locals)}`;
		if (tooManyAttempts(key)) return fail(429, { error: 'code' });
		failedAttempt(key);
		const email = String((await request.formData()).get('email') ?? '');
		const err = await sendCode(cookies, wsOf(locals), email, langOf(cookies), url.protocol === 'https:');
		if (err) return fail(400, { error: err, email });
		return { sent: email.trim().toLowerCase() };
	},
	code: async ({ request, cookies, locals, getClientAddress }) => {
		const key = `addcode|${getClientAddress()}|${wsOf(locals)}`;
		if (tooManyAttempts(key)) return fail(429, { error: 'code' });
		const err = await verify(cookies, wsOf(locals), { code: String((await request.formData()).get('code') ?? '') });
		if (err) {
			if (err === 'code') failedAttempt(key);
			return fail(400, { error: err });
		}
		return { done: true };
	},
	tag: async ({ cookies, locals }) => {
		const err = await verify(cookies, wsOf(locals), {});
		if (err) return fail(400, { error: err });
		return { done: true };
	},
	story: async ({ request, locals }) => {
		const f = await request.formData();
		const v = (k: string, max = 700) => String(f.get(k) ?? '').trim().slice(0, max);
		const slug = v('slug', 120);
		const row = await getProduct(slug).catch(() => null);
		if (!row?.verified || row.verified.ws !== wsOf(locals)) return fail(403, { storyError: 'notYours', slug });
		const answers = { name: v('name', 80), link: v('link', 200), revenue: v('revenue', 120), started: v('started'), firstUsers: v('firstUsers'), growth: v('growth'), stack: v('stack', 300), advice: v('advice', 400) };
		if (!answers.name || (answers.started.length < 20 && answers.firstUsers.length < 20)) return fail(400, { storyError: 'short', slug, answers });
		if (answers.link && !/^https:\/\/[^\s]+$/i.test(answers.link)) answers.link = '';
		const a = row.analysis.main.app;
		const written = await writeStory({ name: a.name, genre: a.genre }, answers).catch(() => null);
		await setStory(slug, { ...answers, at: new Date().toISOString(), ws: wsOf(locals), written });
		await launch(slug, v('day', 10), wsOf(locals)).catch(() => null);
		redirect(303, `/app/launches?launched=${encodeURIComponent(slug)}`);
	},
	reset: async ({ cookies }) => {
		clearPending(cookies);
		redirect(303, '/app/story');
	}
};
