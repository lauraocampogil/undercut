// Founding offer: lifetime access for a one-time €99, limited to the first 50 people (Stripe Checkout, mode=payment).
// No account is needed to pay: once Stripe confirms the payment, the buyer gets a lifetime seat (tier "free" on the
// waitlist = `beta` on the account, the same lifetime flag the first beta members have) and lands on the sign-up
// page with their code. Someone who already has an account gets the lifetime flag on it directly.
import * as env from '$app/env/private';
import { readMeta, writeMeta } from './public.ts';
import { invite, joinWaitlist, listWaitlist } from './beta.ts';
import { early, forgetEarly, setAnswers } from './waitlist.ts';
import { lookupLogin, getAccount, saveAccount, loadWorkspace } from './store.ts';
import { inWorkspace } from './context.ts';

export const LIFETIME = { amount: 9900, currency: 'eur', label: '€99', seats: 50 };
type Sale = { email: string; session: string; at: string; code?: string };
const KEY = 'lifetime-sales';

export const lifetimeReady = () => Boolean(env.STRIPE_SECRET_KEY);
export const sales = () => readMeta<Sale[]>(KEY, []).catch(() => [] as Sale[]);
export async function seatsLeft() {
	return Math.max(0, LIFETIME.seats - (await sales()).length);
}

async function stripe(method: 'GET' | 'POST', path: string, params: Record<string, string> = {}) {
	const qs = new URLSearchParams(params);
	const res = await fetch(`https://api.stripe.com/v1/${path}`, {
		method,
		headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, ...(method === 'POST' ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
		body: method === 'POST' ? qs : undefined,
		signal: AbortSignal.timeout(10000)
	});
	const j = await res.json();
	if (!res.ok) throw new Error(j.error?.message ?? 'Stripe error');
	return j;
}

/** The Stripe page for the €99 lifetime seat. */
export async function lifetimeCheckout(origin: string, email?: string) {
	const s = await stripe('POST', 'checkout/sessions', {
		mode: 'payment',
		'line_items[0][quantity]': '1',
		'line_items[0][price_data][currency]': LIFETIME.currency,
		'line_items[0][price_data][unit_amount]': String(LIFETIME.amount),
		'line_items[0][price_data][product_data][name]': 'Undercut · Founding member, lifetime access',
		'line_items[0][price_data][product_data][description]': 'Every breakdown, idea and market, forever. One payment, no subscription.',
		customer_creation: 'always',
		allow_promotion_codes: 'true',
		'metadata[offer]': 'lifetime',
		success_url: `${origin}/lifetime/done?session_id={CHECKOUT_SESSION_ID}`,
		cancel_url: `${origin}/#pricing`,
		...(email ? { customer_email: email } : {})
	});
	return s.url as string;
}

/** Back from Stripe: only a really paid lifetime session gives the seat. Safe to call twice (same answer). */
export async function confirmLifetime(sessionId: string): Promise<{ email: string; code: string | null; hasAccount: boolean } | null> {
	const s = await stripe('GET', `checkout/sessions/${encodeURIComponent(sessionId)}`);
	if (s.mode !== 'payment' || s.metadata?.offer !== 'lifetime' || s.status !== 'complete' || s.payment_status !== 'paid') return null;
	const email = String(s.customer_details?.email ?? s.customer_email ?? '').trim().toLowerCase();
	if (!email) return null;
	const all = await sales();
	const done = all.find((x) => x.session === sessionId);
	const hasAccount = Boolean(await lookupLogin(email).catch(() => null));
	if (done) return { email, code: done.code ?? null, hasAccount };

	// an account already exists: give it the lifetime flag
	const ws = await lookupLogin(email).catch(() => null);
	if (ws) {
		await loadWorkspace(ws);
		await inWorkspace(ws, () => saveAccount({ ...getAccount(), beta: true }));
		await writeMeta(KEY, [...all, { email, session: sessionId, at: new Date().toISOString() }]);
		return { email, code: null, hasAccount: true };
	}
	// no account yet: a lifetime seat on the waitlist + an invitation code for the sign-up page
	const old = (await early()).find((x) => x.row.email === email);
	if (old) await setAnswers(email, { ...old.a, tier: 'free', confirmed: old.a.confirmed ?? new Date().toISOString() });
	else {
		forgetEarly();
		await joinWaitlist({ email, name: String(s.customer_details?.name ?? ''), agency: '', kind: 'early', website: '', note: JSON.stringify({ tier: 'free', confirmed: new Date().toISOString(), lifetime: true }) });
	}
	forgetEarly();
	const row = (await listWaitlist()).find((r) => r.email === email);
	const inv = row ? await invite(row.id) : null;
	const code = inv?.code ?? null;
	await writeMeta(KEY, [...all, { email, session: sessionId, at: new Date().toISOString(), code: code ?? undefined }]);
	return { email, code, hasAccount: false };
}
