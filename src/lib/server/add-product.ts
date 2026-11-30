// "Add your product": only the people who run a product can add it.
// 1. The product is found from its link; its domain is read from its official store page (officialDomain), never typed.
// 2. Proof: a code sent to an email on that domain, or a tag on that website (claim-verify.ts).
// 3. The product is marked verified in the public database, and listed in the account.
// The pending product is a signed cookie: nothing is stored before the proof.
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { secret } from './auth.ts';
import { officialDomain, resolveProduct, analyze } from './reviewdb.ts';
import { getProduct, indexAnalysis, indexBare, productSlug, setVerified } from './public.ts';
import { readData, writeData } from './store.ts';
import { checkEmailCode, checkSite, emailCode, emailMatches, siteToken } from './claim-verify.ts';
import { sendEmail } from './email.ts';
import { layout } from './mails.ts';
import type { Verified } from '#lib/review-types.ts';

const COOKIE = 'uc_add';
export type Pending = { slug: string; name: string; icon: string; genre: string; domain: string | null; input: string; email?: string; x: number };

const sign = (s: string) => createHmac('sha256', secret()).update(`add|${s}`).digest('base64url');
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const FREE_MAIL = /@(gmail|googlemail|outlook|hotmail|live|msn|yahoo|ymail|icloud|me|mac|proton|protonmail|pm|gmx|aol|mail|yandex|zoho|tutanota|hey|fastmail)\./i;

export function readPending(cookies: Cookies): Pending | null {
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
function savePending(cookies: Cookies, p: Pending, secure: boolean) {
	const payload = Buffer.from(JSON.stringify(p)).toString('base64url');
	cookies.set(COOKIE, `${payload}.${sign(payload)}`, { path: '/', httpOnly: true, sameSite: 'lax', secure, maxAge: 2 * 3600 });
}
export const clearPending = (cookies: Cookies) => cookies.delete(COOKIE, { path: '/' });

// products being read for the first time (not in the database yet): one at a time per product
const reading = new Map<string, Promise<unknown>>();

/** Step 1: find the product and its official domain. Starts reading its reviews if it isn't in the database yet. */
export async function find(cookies: Cookies, input: string, secure: boolean): Promise<'notFound' | null> {
	const app = await resolveProduct(input).catch(() => null);
	if (!app) return 'notFound';
	const slug = productSlug(app);
	const domain = await officialDomain(app).catch(() => null);
	savePending(cookies, { slug, name: app.name, icon: app.icon, genre: app.genre, domain, input, x: Date.now() + 2 * 3600_000 }, secure);
	if (domain && !(await getProduct(slug).catch(() => null)) && !reading.has(slug)) {
		// a new app often has no reviews yet: it still gets its page (store page, website and the founder's story)
		const job = analyze(input, app)
			.then((a) => indexAnalysis(a))
			.catch(async (e) => {
				console.warn('[add product]', (e as Error).message);
				await indexBare(app, input).catch((x) => console.warn('[add product] bare', (x as Error).message));
			})
			.finally(() => reading.delete(slug));
		reading.set(slug, job);
	}
	return null;
}

/** From a case study ("is it your app?"): the product is already known, so step 1 is done for the founder. */
export async function findKnown(cookies: Cookies, slug: string, secure: boolean): Promise<boolean> {
	const p = await getProduct(slug).catch(() => null);
	if (!p) return false;
	const app = p.analysis.main.app;
	const domain = (await officialDomain(app).catch(() => null)) ?? null; // only the official store page decides the domain (never a guess)
	savePending(cookies, { slug, name: app.name, icon: app.icon, genre: app.genre, domain, input: app.url || app.name, x: Date.now() + 2 * 3600_000 }, secure);
	return true;
}

/** Step 2a: send a code to an email on the official domain. */
export async function sendCode(cookies: Cookies, ws: string, email: string, lang: string, secure: boolean): Promise<string | null> {
	const p = readPending(cookies);
	if (!p?.domain) return 'notFound';
	const e = email.trim().toLowerCase();
	if (FREE_MAIL.test(e) && !emailMatches(e, p.domain)) return 'free';
	if (!emailMatches(e, p.domain)) return 'domain';
	const code = emailCode(ws, p.slug, e);
	const T = {
		en: [`${code} is your code to verify ${p.name} on Undercut`, `Use this code to prove you run ${p.name} on Undercut. It works for about an hour.`],
		fr: [`${code} est votre code pour vérifier ${p.name} sur Undercut`, `Utilisez ce code pour prouver que vous gérez ${p.name} sur Undercut. Il est valable environ une heure.`],
		es: [`${code} es tu código para verificar ${p.name} en Undercut`, `Usa este código para demostrar que llevas ${p.name} en Undercut. Sirve durante una hora más o menos.`]
	}[lang as 'en' | 'fr' | 'es'] ?? [`${code} is your code to verify ${p.name} on Undercut`, `Use this code to prove you run ${p.name} on Undercut.`];
	await sendEmail(e, T[0], layout(`<p style="margin-top:0">${T[1]}</p><p style="font-size:32px;font-weight:600;letter-spacing:8px;margin:24px 0">${code}</p>`, { lang }));
	savePending(cookies, { ...p, email: e }, secure);
	return null;
}

/** Step 2b: the code, or the tag on the website. Then mark it verified. */
export async function verify(cookies: Cookies, ws: string, how: { code?: string }): Promise<string | null> {
	const p = readPending(cookies);
	if (!p?.domain) return 'notFound';
	let method: Verified['method'];
	if (how.code != null) {
		if (!p.email || !checkEmailCode(ws, p.slug, p.email, how.code.replace(/\D/g, ''))) return 'code';
		method = 'email';
	} else {
		const found = await checkSite(p.domain, siteToken(ws, p.slug));
		if (!found) return 'tag';
		method = found;
	}
	let row = await getProduct(p.slug).catch(() => null);
	if (!row) {
		// still being read: wait a little, and if it isn't ready, give it a starting page so the founder can go on
		const job = reading.get(p.slug);
		if (job) await Promise.race([job, new Promise((r) => setTimeout(r, 40_000))]);
		row = await getProduct(p.slug).catch(() => null);
		if (!row) {
			const app = await resolveProduct(p.input).catch(() => null);
			if (app && productSlug(app) === p.slug) await indexBare(app, p.input).catch(() => null);
			row = await getProduct(p.slug).catch(() => null);
		}
	}
	if (!row) return 'analysing';
	if (row.verified && row.verified.ws !== ws) return 'taken';
	await setVerified(p.slug, { ws, at: new Date().toISOString(), method, domain: p.domain });
	const mine = readData<{ slug: string; name: string; icon: string; at: string }[]>('verified-products.json', []).filter((x) => x.slug !== p.slug);
	writeData('verified-products.json', [{ slug: p.slug, name: p.name, icon: p.icon, at: new Date().toISOString() }, ...mine]);
	clearPending(cookies);
	return null;
}

export const myVerified = () => readData<{ slug: string; name: string; icon: string; at: string }[]>('verified-products.json', []);
export const tagFor = (ws: string, slug: string) => `<meta name="undercut-verify" content="${siteToken(ws, slug)}">`;
