import { error, fail } from '@sveltejs/kit';
import { isOwnerAdmin } from '#lib/server/access.ts';
import { campaigns, people, sendBreakdownEmail, sendMarketEmail, sendCampaign, type Audience } from '#lib/server/marketing.ts';
import { emailReady, sendEmail } from '#lib/server/email.ts';
import { mailLang, makerEmail, makerSubject, unsubscribeLink, welcomeEmail, welcomeSubject } from '#lib/server/mails.ts';
import { getAccount } from '#lib/server/store.ts';
import { doors } from '#lib/server/doors.ts';

// Email marketing: who can receive Undercut's emails, campaigns (written once, sent in each person's language),
// and a test of every automatic email.
export const load = async ({ locals }) => {
	if (!isOwnerAdmin(locals)) error(403, 'Only the Undercut team can open this page.');
	const list = await people();
	const count = (k: Audience) => list.filter((p) => p.kind === k).length;
	const d = await doors().catch(() => null);
	return { ready: emailReady(), counts: { member: count('member'), free: count('free'), waitlist: count('waitlist') }, campaigns: (await campaigns()).slice(0, 30), me: locals.user?.email ?? '', doors: d ? { open: d.open, left: Math.max(0, d.seats - d.given), round: d.round, next: d.next, closesAt: d.closesAt } : null };
};

const me = (locals: App.Locals) => {
	let lang = 'es';
	try {
		lang = getAccount().language;
	} catch {
		/* keep es */
	}
	return { email: locals.user?.email ?? '', name: locals.user?.name ?? '', lang: mailLang(lang) };
};
const AUD: Audience[] = ['member', 'free', 'waitlist'];

export const actions = {
	// a campaign: test to myself, or send to the chosen audiences
	campaign: async ({ request, locals }) => {
		if (!isOwnerAdmin(locals)) error(403);
		const f = await request.formData();
		const input = { subject: String(f.get('subject') ?? ''), body: String(f.get('body') ?? ''), cta: String(f.get('cta') ?? ''), url: String(f.get('url') ?? '').trim(), to: f.getAll('to').map(String).filter((x): x is Audience => AUD.includes(x as Audience)) };
		const back = { ...input, to: input.to };
		if (input.subject.trim().length < 3 || input.body.trim().length < 10) return fail(400, { ...back, error: 'short' });
		if (input.cta && !/^https:\/\//.test(input.url)) return fail(400, { ...back, error: 'url' });
		try {
			if (f.get('test')) {
				const ok = await sendCampaign(input, me(locals));
				return { ...back, tested: Boolean(ok) };
			}
			if (!input.to.length) return fail(400, { ...back, error: 'to' });
			if (f.get('confirm') !== 'yes') return fail(400, { ...back, error: 'confirm' });
			const c = await sendCampaign(input);
			return { sentTo: (c as { total: number }).total };
		} catch (e) {
			return fail(500, { ...back, error: (e as Error).message });
		}
	},
	// the automatic emails, sent to myself to see them
	auto: async ({ request, locals }) => {
		if (!isOwnerAdmin(locals)) error(403);
		const which = String((await request.formData()).get('which') ?? '');
		const m = me(locals);
		if (!m.email) return fail(400, { autoError: 'no email' });
		let ok: unknown = false;
		if (which === 'breakdown') ok = await sendBreakdownEmail(true, { ...m, kind: 'member' });
		else if (which === 'market') ok = await sendMarketEmail(true, { ...m, kind: 'member' });
		else if (which === 'idea') {
			const { ideaIfReady } = await import('#lib/server/idea-of-day.ts');
			const { ideaEmail } = await import('#lib/server/idea-email.ts');
			const idea = await ideaIfReady();
			if (idea) {
				const x = await ideaEmail(idea, m.lang, m.email);
				ok = await sendEmail(m.email, `[TEST] ${x.subject}`, x.html, unsubscribeLink(m.email));
			}
		} else if (which === 'welcome') ok = await sendEmail(m.email, `[TEST] ${welcomeSubject(m.lang)}`, welcomeEmail(m.name, m.email, m.lang), unsubscribeLink(m.email));
		else if (which === 'maker') ok = await sendEmail(m.email, `[TEST] ${makerSubject(m.lang)}`, makerEmail(m.name, m.email, m.lang), unsubscribeLink(m.email));
		return { autoSent: which, autoOk: Boolean(ok) };
	}
};
