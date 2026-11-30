import { redirect } from '@sveltejs/kit';
import { launches } from '#lib/server/launches.ts';
import { pickLang } from '#lib/site-i18n.ts';

// The launches of the week, ranked by votes. Public (like Product Hunt): anyone reads; members vote inside the app.
export const load = async ({ locals, url, cookies, request }) => {
	if (locals.user) redirect(307, '/app/launches');
	const lang = pickLang(url, cookies.get('lang'), request.headers.get('accept-language'));
	const { week, upcoming, earlier } = await launches(null, lang);
	return { lang, week, upcoming, earlier: earlier.slice(0, 30), signedIn: false };
};
