import { dev } from '$app/environment';
import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { COOKIE, allowedPath, authEnabled, findUser, sessionPayload, userFromCookie, type User } from '#lib/server/auth.ts';
import { getAccount, loadWorkspace } from '#lib/server/store.ts';
import { startScheduler } from '#lib/server/scheduler.ts';
import { autoSeed } from '#lib/server/seed.ts';
import { inWorkspace } from '#lib/server/context.ts';
import { dbOn } from '#lib/server/db.ts';
import * as env from '$app/env/private';
import { listProducts } from '#lib/server/public.ts';

// read the case-study list once when the server starts, so the first visitor doesn't wait for it
void listProducts().catch(() => null);

// Two domains, one app: the marketing site (SITE_URL, e.g. getundercut.app) and the app (PUBLIC_BASE_URL, e.g. app.getundercut.app).
const MARKETING = /^\/($|p|blog|(fr|es)\/blog|lifetime|launches|waitlist|sitemap\.xml|llms\.txt|pricing|privacy|terms|dpa|unsubscribe)(\/|$)/;
const hostOf = (u?: string) => {
	try {
		return u ? new URL(u).host : '';
	} catch {
		return '';
	}
};
function domainRedirect(url: URL, reqHost: string): string | null {
	const site = hostOf(env.SITE_URL);
	const app = hostOf(env.PUBLIC_BASE_URL);
	if (!site || !app || site === app) return null;
	// behind a proxy with ORIGIN set, url.host is always the app host: trust the forwarded host instead
	const host = reqHost || url.host;
	if (dev && /^(localhost|127\.0\.0\.1)(:|$)/.test(host)) return null; // local preview: the site and the app on one host
	const path = url.pathname + url.search;
	if (host === `www.${site}`) return `${env.SITE_URL!.replace(/\/$/, '')}${path}`;
	if (host === site && !MARKETING.test(url.pathname) && !url.pathname.startsWith('/_app/') && !/\.[a-z0-9]+$/i.test(url.pathname)) return `${env.PUBLIC_BASE_URL!.replace(/\/$/, '')}${path}`;
	if (host === app && url.pathname === '/') return '/app';
	if (host === app && /^\/(p|blog|(fr|es)\/blog|launches|waitlist|pricing|privacy|terms|dpa)(\/|$)/.test(url.pathname)) return `${env.SITE_URL!.replace(/\/$/, '')}${path}`;
	return null;
}

// Left over from earlier versions: not part of Undercut anymore (old links go to the closest page).
const RETIRED = /^\/app\/(clients|crm|invoices|pipeline|prospects|tasks|alerts|analytics|connections|account|add|following|ideas|products|settings\/(advanced|alerts|team))(\/|$)|^\/(onboarding|beta|prospects|invite|r|founders|how-it-works|idea)(\/|$)/;
const DPA = /^\/dpa\/?$/;

// Pages and APIs that need a signed-in user once the workspace has a password (always in multi-agency mode).
const PRIVATE = /^\/(app|onboarding|admin)(\/|$)|^\/api\/(assistant|fix|why)(\/|$)/;

function guard(event: Parameters<Handle>[0]['event'], user: User | null) {
	const path = event.url.pathname;
	if (!PRIVATE.test(path)) return null;
	if (!user) {
		if (path.startsWith('/api/')) return new Response(JSON.stringify({ error: 'Sign in first' }), { status: 401, headers: { 'content-type': 'application/json' } });
		// launching an app needs only a free account: those pages lead to its sign-up
		if (/^\/app\/(story|launches)(\/|$)/.test(path)) redirect(303, `/launch?next=${encodeURIComponent(path + event.url.search)}`);
		redirect(303, `/${env.WAITLIST === 'on' ? 'login' : 'signup'}?next=${encodeURIComponent(path + event.url.search)}`); // new visitors create an account first; the page links to log in
	}
	if (!allowedPath(user, path)) {
		if (path.startsWith('/api/')) return new Response(JSON.stringify({ error: 'Not allowed' }), { status: 403, headers: { 'content-type': 'application/json' } });
		redirect(303, user.role === 'client' && user.clientId ? `/app/clients/${user.clientId}` : '/app');
	}
	return null;
}

export const handle: Handle = async ({ event, resolve }) => {
	// the old in-app product page is the public case study now
	const oldDb = event.url.pathname.match(/^\/app\/database\/([^/]+)/);
	if (oldDb) return new Response(null, { status: 308, headers: { location: `/p/${oldDb[1]}` } });
	if (RETIRED.test(event.url.pathname)) return new Response(null, { status: 308, headers: { location: event.url.pathname.startsWith('/app/add') ? '/app/launch' : event.url.pathname.startsWith('/app/idea') ? '/app/idea' : event.url.pathname.startsWith('/app') ? '/app/breakdowns' : '/' } });
	if (DPA.test(event.url.pathname)) return new Response(null, { status: 308, headers: { location: '/privacy' } });
	startScheduler(event.url.origin);
	autoSeed();
	const to = event.request.method === 'GET' ? domainRedirect(event.url, (event.request.headers.get('x-forwarded-host') ?? event.request.headers.get('host') ?? '').split(',')[0].trim()) : null;
	// a Response, not redirect(): SvelteKit refuses redirect() to another domain
	if (to) return new Response(null, { status: 308, headers: { location: to } });

	// ---- multi-agency mode (Supabase): the session says which workspace this request runs in ----
	if (dbOn()) {
		const s = sessionPayload(event.cookies.get(COOKIE));
		event.locals.locked = true;
		if (s?.w) {
			await loadWorkspace(s.w);
			return inWorkspace(s.w, async () => {
				const u = findUser(s.e);
				event.locals.user = u ? { email: u.email, name: u.name, role: u.role, clientId: u.clientId } : null;
				event.locals.ws = s.w!;
				return guard(event, event.locals.user) ?? resolve(event);
			});
		}
		event.locals.user = null;
		return guard(event, null) ?? resolve(event);
	}

	// ---- local mode: one workspace in ./.data ----
	const locked = authEnabled();
	let user = userFromCookie(event.cookies.get(COOKIE));
	if (!locked && !user) {
		// Open workspace (no password yet): act as the owner.
		const a = getAccount();
		user = { email: a.email, name: a.name, role: 'owner' };
	}
	event.locals.user = user;
	event.locals.locked = locked;
	return guard(event, user) ?? resolve(event);
};

// In development, keep the last server error in .data/last-error.txt (the terminal is not always visible).
export const handleError = async ({ error, event }: { error: unknown; event: { url: URL } }) => {
	if (process.env.NODE_ENV !== 'production') {
		const fs = await import('node:fs');
		fs.mkdirSync('.data', { recursive: true });
		fs.writeFileSync('.data/last-error.txt', `${new Date().toISOString()} ${event.url.pathname}\n${(error as Error)?.stack ?? String(error)}\n`);
	}
	return { message: 'Internal Error' };
};
