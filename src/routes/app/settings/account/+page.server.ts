import { fail, redirect } from '@sveltejs/kit';
import { deleteAccount } from '#lib/server/account.ts';
import { endSession } from '#lib/server/auth.ts';
import { dbOn } from '#lib/server/db.ts';
import { getAccount, listMembers, saveAccount, saveMembers } from '#lib/server/store.ts';
import { hashPassword, passwordProblem, startSession, verifyPassword, findUser, failedAttempt, tooManyAttempts } from '#lib/server/auth.ts';
import { cancelChange, finishChange, pendingChange, sendCode, startChange } from '#lib/server/email-change.ts';
import { langOf } from '#lib/app-i18n.ts';

export const load = ({ locals, cookies }) => {
	const u = locals.user!;
	const a = getAccount();
	return { me: u.role === 'owner' ? { name: a.name, email: a.email, language: a.language } : { name: u.name, email: u.email, language: a.language }, hasPassword: Boolean(findUser(u.email)?.passwordHash), locked: locals.locked, role: u.role, pendingEmail: pendingChange(cookies)?.n ?? null };
};

export const actions = {
	profile: async ({ request, locals }) => {
		const f = await request.formData();
		const u = locals.user!;
		const name = String(f.get('name') ?? '').trim().slice(0, 80);
		if (u.role === 'owner') {
			const a = getAccount();
			const language = String(f.get('language') ?? a.language);
			// the email is changed with a code (emailStart / emailConfirm), never here
			saveAccount({ ...a, name: name || a.name, language: (['en', 'fr', 'nl', 'es'].includes(language) ? language : 'en') as 'en' | 'fr' | 'nl' | 'es' });
		} else {
			const all = listMembers();
			const m = all.find((x) => x.email === u.email);
			if (m) m.name = name || m.name;
			saveMembers(all);
		}
		return { saved: true };
	},
	// change the login email: a code goes to the new address first
	emailStart: async ({ request, locals, cookies, url, getClientAddress }) => {
		const f = await request.formData();
		const u = locals.user!;
		const key = `email|${getClientAddress()}|${u.email}`;
		if (tooManyAttempts(key)) return fail(429, { emailError: 'expired' });
		const stored = findUser(u.email)?.passwordHash;
		if (stored && !verifyPassword(String(f.get('current') ?? ''), stored)) {
			failedAttempt(key);
			return fail(400, { emailError: 'password', newEmail: String(f.get('email') ?? '') });
		}
		const err = await startChange(cookies, u.email, String(f.get('email') ?? ''), (locals.ws as string | undefined) ?? null, langOf(cookies), url.protocol === 'https:');
		if (err) return fail(400, { emailError: err, newEmail: String(f.get('email') ?? '') });
		return { emailSent: true };
	},
	emailResend: async ({ cookies }) => {
		const p = pendingChange(cookies);
		if (!p) return fail(400, { emailError: 'expired' });
		await sendCode(p, langOf(cookies));
		return { emailSent: true };
	},
	emailConfirm: async ({ request, locals, cookies, url, getClientAddress }) => {
		const u = locals.user!;
		const key = `emailcode|${getClientAddress()}|${u.email}`;
		if (tooManyAttempts(key)) return fail(429, { emailError: 'expired' });
		const to = pendingChange(cookies)?.n ?? '';
		const err = await finishChange(cookies, String((await request.formData()).get('code') ?? ''), langOf(cookies), u.role, url.protocol === 'https:');
		if (err) {
			failedAttempt(key);
			return fail(400, { emailError: err });
		}
		return { emailChanged: to };
	},
	emailCancel: async ({ cookies }) => {
		cancelChange(cookies);
		return { cancelled: true };
	},
	password: async ({ request, locals, cookies, url }) => {
		const f = await request.formData();
		const u = locals.user!;
		const current = String(f.get('current') ?? '');
		const next = String(f.get('password') ?? '');
		const stored = findUser(u.email)?.passwordHash;
		if (u.role === 'owner' && !getAccount().email) return fail(400, { pwError: 'Add your email first — it is your login.' });
		if (stored && !verifyPassword(current, stored)) return fail(400, { pwError: 'The current password is wrong.' });
		const problem = passwordProblem(next);
		if (problem) return fail(400, { pwError: problem });
		if (u.role === 'owner') saveAccount({ ...getAccount(), passwordHash: hashPassword(next) });
		else {
			const all = listMembers();
			const m = all.find((x) => x.email === u.email);
			if (m) m.passwordHash = hashPassword(next);
			saveMembers(all);
		}
		startSession(cookies, u.email, url.protocol === 'https:');
		return { pwSaved: true };
	},
	delete: async ({ request, locals, cookies }) => {
		if (locals.user?.role !== 'owner') return fail(403, { delError: 'Only the account owner can delete it.' });
		if (String((await request.formData()).get('confirm') ?? '') !== 'DELETE') return fail(400, { delError: 'Type DELETE to confirm.' });
		try {
			await deleteAccount(locals.ws ?? null);
		} catch (e) {
			return fail(400, { delError: (e as Error).message });
		}
		endSession(cookies);
		redirect(303, '/?deleted=1');
	}
};
