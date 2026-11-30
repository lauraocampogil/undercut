import { redirect } from '@sveltejs/kit';
import * as env from '$app/env/private';
import { pickLang } from '#lib/site-i18n.ts';
import { checkToken, confirm } from '#lib/server/beta-invite.ts';

// The link in the confirmation email: confirm, give the seat, and go straight to account creation.
export const load = async ({ url, cookies, request }) => {
	const lang = pickLang(url, cookies.get('lang'), request.headers.get('accept-language'));
	const email = (url.searchParams.get('e') ?? '').toLowerCase();
	if (!checkToken(email, url.searchParams.get('t') ?? '')) return { ok: false, lang };
	const r = await confirm(email, env.PUBLIC_BASE_URL || url.origin).catch((e) => (console.error('[waitlist] confirm', e), null));
	if (!r) return { ok: true, waiting: true, lang }; // confirmed: the access comes at the next opening
	redirect(303, `${(env.PUBLIC_BASE_URL || url.origin).replace(/\/$/, '')}/signup?code=${r.code}`);
};
