import { fullAccess } from '#lib/server/access.ts';
import { getAccount, saveAccount } from '#lib/server/store.ts';
import { syncSubscription } from '#lib/server/billing.ts';
import { langOf } from '#lib/app-i18n.ts';
import { redirect } from '@sveltejs/kit';

// What every app page needs: who is signed in, the plan, and the language.
// a free account (made to launch an app) opens these pages only; the rest is for members
const FREE = /^\/app\/(launches|story|members|settings|feedback|p\/)/;

export const load = async ({ locals, cookies, url }) => {
	await syncSubscription().catch(() => null);
	const u = locals.user;
	const lang = langOf(cookies);
	const full = fullAccess(locals);
	let maker = false;
	try {
		maker = Boolean(getAccount().maker) && !full;
	} catch {
		/* not in an account */
	}
	if (maker && !FREE.test(url.pathname)) redirect(303, url.pathname === '/app' || url.pathname === '/app/breakdowns' ? '/app/launches' : `/app/members?from=${encodeURIComponent(url.pathname)}`);
	try {
		const acc = getAccount();
		if (u && acc.language !== lang) saveAccount({ ...acc, language: lang });
	} catch {
		/* not in an account */
	}
	return {
		account: { name: u?.name || u?.email?.split('@')[0] || 'Undercut', email: u?.email ?? '', role: u?.role ?? 'owner' },
		full,
		maker,
		lang
	};
};
