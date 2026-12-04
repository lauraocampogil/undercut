import { confirmLifetime } from '#lib/server/lifetime.ts';
import { appUrl } from '#lib/server/mails.ts';

// Back from Stripe: the seat is given only when the payment is confirmed, then the buyer creates their account
// (or logs in, if they already have one). A Response, not redirect(): the app is on another domain.
export const GET = async ({ url }) => {
	const id = url.searchParams.get('session_id') ?? '';
	const go = (to: string) => new Response(null, { status: 303, headers: { location: to } });
	if (!/^cs_[A-Za-z0-9_]+$/.test(id)) return go('/#pricing');
	try {
		const r = await confirmLifetime(id);
		if (!r) return go('/#pricing');
		const app = appUrl().replace(/\/$/, '');
		return go(r.hasAccount || !r.code ? `${app}/login?next=/app/breakdowns` : `${app}/signup?code=${encodeURIComponent(r.code)}`);
	} catch (e) {
		console.error('[lifetime done]', (e as Error).message);
		return go('/#pricing');
	}
};
