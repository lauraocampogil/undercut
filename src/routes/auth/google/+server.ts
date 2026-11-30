import { redirect } from '@sveltejs/kit';
import { authUrl, googleConfigured } from '#lib/server/google.ts';

// /auth/google?mode=login   → sign in / sign up with Google (also ?invite=TOKEN to accept an invitation)
// ?next=/path brings the user back where they started (same-site paths only).
export const GET = ({ url, cookies, locals }) => {
	// Undercut only uses Google to sign in (connecting Google data was the old agency dashboard)
	const mode = 'login' as const;
	const next = url.searchParams.get('next');
	const back = next && next.startsWith('/') && !next.startsWith('//') ? next : mode === 'login' ? '/app' : '/app/settings/advanced';
	if (!googleConfigured()) redirect(303, `${mode === 'login' ? '/login' : back}${back.includes('?') && mode !== 'login' ? '&' : '?'}error=not_configured`);
	if (mode !== 'login' && !locals.user) redirect(303, `/login?next=${encodeURIComponent(back)}`);
	const state = crypto.randomUUID();
	const opts = { path: '/', httpOnly: true, sameSite: 'lax' as const, maxAge: 600, secure: url.protocol === 'https:' };
	cookies.set('oauth_state', state, opts);
	cookies.set('oauth_next', back, opts);
	cookies.set('oauth_mode', mode === 'login' ? 'login' : 'data', opts);
	const beta = url.searchParams.get('beta');
	if (beta) cookies.set('oauth_beta', beta, opts);
	else cookies.delete('oauth_beta', { path: '/' });
	// a free account to launch an app (allowed even while the waitlist is on), and the yes to Undercut's emails
	if (url.searchParams.get('maker') === '1') cookies.set('oauth_maker', '1', opts);
	else cookies.delete('oauth_maker', { path: '/' });
	if (url.searchParams.get('consent') === '1') cookies.set('oauth_consent', '1', opts);
	else cookies.delete('oauth_consent', { path: '/' });
	const invite = url.searchParams.get('invite');
	if (invite) cookies.set('oauth_invite', invite, opts);
	else cookies.delete('oauth_invite', { path: '/' });
	redirect(303, authUrl(url.origin, state, mode), { external: ['https://accounts.google.com'] });
};
