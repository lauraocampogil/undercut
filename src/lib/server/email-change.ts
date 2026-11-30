// Changing the login email by yourself: a 6-digit code goes to the NEW address, then everything moves to it
// (login index, account, session, Stripe customer) and the OLD address gets a notice.
// Nothing is stored while waiting: the pending change is a signed cookie, the code a signature of (old, new, workspace, 10-minute window).
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { secret, startSession, findUser } from './auth.ts';
import { dbOn, db } from './db.ts';
import { addLogin, getAccount, getBilling, listMembers, lookupLogin, saveAccount, saveMembers } from './store.ts';
import { sendEmail } from './email.ts';
import { layout } from './mails.ts';
import { updateCustomerEmail } from './billing.ts';

const COOKIE = 'uc_email';
const TEN_MIN = 10 * 60_000;
type Pending = { o: string; n: string; w: string | null; x: number };

const sign = (s: string) => createHmac('sha256', secret()).update(s).digest('base64url');
const win = (t = Date.now()) => Math.floor(t / TEN_MIN);
const codeFor = (p: Pending, w: number) => String(parseInt(createHmac('sha256', secret()).update(`email|${p.o}|${p.n}|${p.w ?? ''}|${w}`).digest('hex').slice(0, 10), 16) % 1_000_000).padStart(6, '0');
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const validEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) && e.length <= 120;

const MAIL = {
	en: {
		subject: (c: string) => `${c} is your code to change your Undercut email`,
		body: 'Use this code to confirm your new email on Undercut. It works for 10 minutes.',
		notSubject: 'Your Undercut email was changed',
		notBody: (n: string) => `Your Undercut login email was changed to ${n}. If you didn’t do this, answer this email right away.`
	},
	fr: {
		subject: (c: string) => `${c} est votre code pour changer d’email sur Undercut`,
		body: 'Utilisez ce code pour confirmer votre nouvel email sur Undercut. Il est valable 10 minutes.',
		notSubject: 'Votre email Undercut a été changé',
		notBody: (n: string) => `Votre email de connexion Undercut est maintenant ${n}. Si ce n’était pas vous, répondez tout de suite à cet email.`
	},
	es: {
		subject: (c: string) => `${c} es tu código para cambiar tu email en Undercut`,
		body: 'Usa este código para confirmar tu nuevo email en Undercut. Sirve durante 10 minutos.',
		notSubject: 'Tu email de Undercut ha cambiado',
		notBody: (n: string) => `Tu email para entrar en Undercut ahora es ${n}. Si no fuiste tú, responde a este email enseguida.`
	}
};
const m = (lang: string) => MAIL[(lang as keyof typeof MAIL) in MAIL ? (lang as keyof typeof MAIL) : 'en'];

export function pendingChange(cookies: Cookies): Pending | null {
	const raw = cookies.get(COOKIE);
	if (!raw) return null;
	const [payload, sig] = raw.split('.');
	if (!payload || !sig || !same(sign(payload), sig)) return null;
	try {
		const p = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Pending;
		return p.x > Date.now() ? p : null;
	} catch {
		return null;
	}
}

/** Returns an error message, or null when the code was sent. */
export async function startChange(cookies: Cookies, oldEmail: string, newEmail: string, ws: string | null, lang: string, secure: boolean): Promise<string | null> {
	const n = newEmail.trim().toLowerCase();
	if (!validEmail(n)) return 'invalid';
	if (n === oldEmail.toLowerCase()) return 'same';
	// the new address must not already log in somewhere
	if (dbOn() ? await lookupLogin(n) : findUser(n)) return 'taken';
	const p: Pending = { o: oldEmail.toLowerCase(), n, w: ws, x: Date.now() + TEN_MIN * 2 };
	const payload = Buffer.from(JSON.stringify(p)).toString('base64url');
	cookies.set(COOKIE, `${payload}.${sign(payload)}`, { path: '/', httpOnly: true, sameSite: 'lax', secure, maxAge: 20 * 60 });
	await sendCode(p, lang);
	return null;
}

export async function sendCode(p: Pending, lang: string) {
	const code = codeFor(p, win());
	const t = m(lang);
	await sendEmail(p.n, t.subject(code), layout(`<p style="margin-top:0">${t.body}</p><p style="font-size:32px;font-weight:600;letter-spacing:8px;margin:24px 0">${code}</p>`, { lang }));
}

/** Checks the code and moves the account to the new email. Returns an error code or null. */
export async function finishChange(cookies: Cookies, code: string, lang: string, role: string, secure: boolean): Promise<string | null> {
	const p = pendingChange(cookies);
	if (!p) return 'expired';
	const c = code.replace(/\D/g, '');
	if (!(same(c.padEnd(6, ' '), codeFor(p, win())) || same(c.padEnd(6, ' '), codeFor(p, win() - 1)))) return 'code';
	// the address could have been taken in the meantime
	if (dbOn() ? await lookupLogin(p.n) : findUser(p.n)) return 'taken';
	let customerId: string | undefined;
	if (role === 'owner') {
		const a = getAccount();
		customerId = getBilling().customerId;
		saveAccount({ ...a, email: p.n });
	} else {
		const all = listMembers();
		const me = all.find((x) => x.email === p.o);
		if (!me) return 'expired';
		me.email = p.n;
		saveMembers(all);
	}
	if (dbOn() && p.w) {
		await addLogin(p.n, p.w);
		await db.remove('logins', { email: `eq.${p.o}` }).catch(() => null);
	}
	if (customerId) await updateCustomerEmail(customerId, p.n).catch(() => null);
	cookies.delete(COOKIE, { path: '/' });
	startSession(cookies, p.n, secure);
	const t = m(lang);
	await sendEmail(p.o, t.notSubject, layout(`<p style="margin-top:0">${t.notBody(p.n)}</p>`, { lang })).catch(() => null);
	return null;
}

export const cancelChange = (cookies: Cookies) => cookies.delete(COOKIE, { path: '/' });
