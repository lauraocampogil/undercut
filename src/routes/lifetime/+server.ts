import { LIFETIME, lifetimeCheckout, lifetimeReady, seatsLeft } from '#lib/server/lifetime.ts';

// /lifetime → the Stripe page for the founding offer (€99 once, lifetime), while seats are left.
export const GET = async ({ url }) => {
	if (!lifetimeReady() || (await seatsLeft()) <= 0) return new Response(null, { status: 303, headers: { location: '/#pricing' } });
	try {
		const to = await lifetimeCheckout(url.origin, url.searchParams.get('email') ?? undefined);
		return new Response(null, { status: 303, headers: { location: to } });
	} catch (e) {
		console.error('[lifetime]', (e as Error).message, LIFETIME.label);
		return new Response(null, { status: 303, headers: { location: '/#pricing' } });
	}
};
