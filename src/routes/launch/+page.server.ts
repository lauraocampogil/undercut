import { fail, redirect } from '@sveltejs/kit';
import { sendEmail } from '#lib/server/email.ts';
import { makerEmail, makerSubject, unsubscribeLink } from '#lib/server/mails.ts';
import { addLogin, createWorkspace, getAgency, lookupLogin, saveAccount, saveAgency, writeData } from '#lib/server/store.ts';
import { googleConfigured } from '#lib/server/google.ts';
import { failedAttempt, hashPassword, passwordProblem, startSession, tooManyAttempts } from '#lib/server/auth.ts';
import { dbOn } from '#lib/server/db.ts';
import { inWorkspace } from '#lib/server/context.ts';
import { pickLang } from '#lib/site-i18n.ts';
import { topOfWeek } from '#lib/server/launches.ts';

// "Launch your app on Undercut": a free account (Google or email), open even while the waitlist is on.
// It opens the Launches tab only; the rest of Undercut is for members.
const nextOf = (u: URL | string | null) => {
	const n = typeof u === 'string' || u === null ? u : u.searchParams.get('next');
	return n && /^\/app\/(story|launches)(\/|\?|$)/.test(n) ? n : '/app/story';
};

export const load = async ({ locals, url, cookies, request }) => {
	if (locals.user) redirect(303, nextOf(url));
	const lang = pickLang(url, cookies.get('lang'), request.headers.get('accept-language'));
	return { next: nextOf(url), lang, google: googleConfigured(), top: await topOfWeek(lang).catch(() => []) };
};

export const actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		const key = `maker|${getClientAddress()}`;
		if (tooManyAttempts(key)) return fail(429, { error: 'tries' });
		const f = await request.formData();
		const name = String(f.get('name') ?? '').trim().slice(0, 80);
		const email = String(f.get('email') ?? '').trim().toLowerCase();
		const password = String(f.get('password') ?? '');
		const consent = f.get('consent') === 'on';
		const lang = pickLang(url, cookies.get('lang'), request.headers.get('accept-language'));
		if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(400, { name, email, consent, error: 'fields' });
		if (passwordProblem(password)) return fail(400, { name, email, consent, error: 'password' });
		if (!dbOn()) return fail(400, { name, email, consent, error: 'db' });
		failedAttempt(key); // a few accounts per 15 minutes per address at most
		if (await lookupLogin(email)) return fail(400, { name, email, consent, error: 'exists' });
		const ws = await createWorkspace(name);
		await addLogin(email, ws);
		await inWorkspace(ws, () => {
			saveAccount({ name, email, language: lang, passwordHash: hashPassword(password), maker: true, marketing: consent || undefined, marketingAt: consent ? new Date().toISOString() : undefined });
			saveAgency({ ...getAgency(), name });
			writeData('clients.json', []);
			startSession(cookies, email, url.protocol === 'https:');
		});
		void sendEmail(email, makerSubject(lang), makerEmail(name, email, lang), unsubscribeLink(email));
		redirect(303, nextOf(String(f.get('next') ?? '')));
	}
};
