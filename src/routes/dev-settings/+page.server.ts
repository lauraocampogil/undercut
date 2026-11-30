import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
import { PRICE } from '#lib/pricing.ts';
// dev only: the settings pages with sample data, to check the design without signing in
export const load = ({ url }) => {
	if (!dev) error(404);
	const plan = url.searchParams.get('plan') ?? 'free';
	return {
		lang: 'es',
		account: { me: { name: 'Laura Ocampo', email: 'lolasocampo@gmail.com', language: 'es' }, hasPassword: true, role: 'owner', pendingEmail: url.searchParams.has('pending') ? 'laura@unix.studio' : null },
		billing: { usage: { used: 2, limit: plan === 'free' ? 3 : 10, products: 6, database: 312 }, sub: plan === 'paid' ? { status: 'active', renews: '2026-12-28T00:00:00Z', cancelsAt: null, trialEnd: null, amount: 29, card: { brand: 'visa', last4: '4242' } } : null, lifetime: plan === 'life', freeUntil: null, founder: plan === 'paid', notified: false, full: plan === 'paid', hasCustomer: plan === 'paid', stripe: true, status: null, price: PRICE }
	};
};
